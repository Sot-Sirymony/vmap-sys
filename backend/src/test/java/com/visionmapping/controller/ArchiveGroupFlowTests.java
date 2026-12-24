package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.node.ObjectNode;

/** V102 (BRD V102.0.0, WP1): Restore brings back what was archived together, and Undo of both. */
class ArchiveGroupFlowTests extends ArchivePlanSupport {

    // ---------- "How the group works", line by line ----------

    /** AC-102-01, AC-102-03, AC-102-04, BR-102-1, FR-102-03. */
    @Test
    void restoringAGoalBringsBackWhatWentWithItAndNothingElse() throws Exception {
        Plan plan = plan(register("group-goal"));
        archive(plan.user(), plan.task(5), "Last week");
        List<JsonNode> before = snapshot(plan);

        archive(plan.user(), plan.goalPath(), "Not now");
        assertThat(archived(plan)).isEqualTo("G S1 S2 T0 T1 T2 T3 T4 T5");
        restore(plan.user(), plan.goalPath());

        assertThat(archived(plan)).isEqualTo("T5");
        assertThat(snapshot(plan)).isEqualTo(before);
    }

    /** AC-102-02, AC-102-15: all four levels, with an active dream and area active again. */
    @Test
    void restoreWorksOnEveryLevel() throws Exception {
        Plan plan = plan(register("group-levels"));
        List<JsonNode> before = snapshot(plan);
        for (String path : List.of(plan.areaPath(), plan.dreamPath(), plan.goalPath(), plan.step(0), plan.task(0))) {
            archive(plan.user(), path);
            assertThat(json(plan.user(), path).get("archived").asBoolean()).isTrue();
            restore(plan.user(), path);
            assertThat(snapshot(plan)).as(path).isEqualTo(before);
        }
        assertThat(json(plan.user(), plan.dreamPath()).get("status").asString()).isEqualTo("ACTIVE");
        assertThat(json(plan.user(), plan.areaPath()).get("status").asString()).isEqualTo("ACTIVE");
    }

    /** FR-102-04 and the last three lines of the table. */
    @Test
    void restoringOneTaskLeavesTheRestAndRestoreAllBringsItBack() throws Exception {
        Plan plan = plan(register("group-part"));
        archive(plan.user(), plan.goalPath());

        JsonNode part = restoreCall(plan.user(), items("TASK", plan.tasks().get(0)));
        assertThat(archived(plan)).isEqualTo("S2 T1 T2 T3 T4 T5");
        assertThat(counts(part.get("restored"))).isEqualTo("0 0 1 1 1 0");
        assertThat(counts(part.get("stillArchived"))).isEqualTo("0 0 0 1 5 0");

        // Archive G again: a new mark for what is open; the others keep the older one.
        String older = group("vision_steps", plan.steps().get(1));
        archive(plan.user(), plan.goalPath());
        assertThat(group("vision_steps", plan.steps().get(1))).isEqualTo(older);
        assertThat(group("goals", plan.goal())).isNotEqualTo(older).isEqualTo(group("task_items", plan.tasks().get(0)));

        JsonNode asked = impact(plan.user(), plan.goalPath());
        assertThat(counts(asked.get("comesBack"))).isEqualTo("0 0 1 1 1 0");
        assertThat(counts(asked.get("staysBelow"))).isEqualTo("0 0 0 1 5 0");
        assertThat(asked.get("ask").asBoolean()).isTrue();
        restore(plan.user(), plan.goalPath());
        assertThat(archived(plan)).isEqualTo("S2 T1 T2 T3 T4 T5");

        JsonNode all = restoreCall(plan.user(), Map.of("groups", part.get("openGroups")));
        assertThat(archived(plan)).isEmpty();
        assertThat(counts(all.get("restored"))).isEqualTo("0 0 0 1 5 0");
        assertThat(all.get("openGroups").size()).isZero();
    }

    /** FR-102-04: a step of a group brings its own tasks, not those of the other step. */
    @Test
    void restoringOneStepBringsItsTasks() throws Exception {
        Plan plan = plan(register("group-step"));
        archive(plan.user(), plan.dreamPath());
        restore(plan.user(), plan.step(0));
        assertThat(archived(plan)).isEqualTo("S2 T3 T4 T5");
    }

    // ---------- status, progress, partner, profile ----------

    /** FR-102-07: a status set by hand, custom progress and the progress above stay as they were. */
    @Test
    void statusAndProgressAreAsBefore() throws Exception {
        String user = register("group-status");
        Plan plan = plan(user);
        long done = task(user, plan.steps().get(0), "Done", 100);
        for (int index = 0; index < 3; index++) {
            archive(user, plan.task(index));
        }
        // Every open task is done, and the person set the step back to In progress.
        send(patch(plan.step(0) + "/status"), user, Map.of("status", "IN_PROGRESS", "manualOverride", false)).andExpect(status().isOk());
        send(patch(plan.goalPath() + "/progress"), user, Map.of("progressPercent", 42)).andExpect(status().isOk());
        List<JsonNode> before = snapshot(plan);

        archive(user, plan.goalPath());
        restore(user, plan.goalPath());
        assertThat(snapshot(plan)).isEqualTo(before);
        archive(user, "/api/tasks/" + done);
        restore(user, "/api/tasks/" + done);
        assertThat(snapshot(plan)).isEqualTo(before);
    }

    /** Undo of archiving the last open task finds the step as it was, not completed by the archive. */
    @Test
    void archivingTheLastOpenTaskDoesNotCompleteTheStep() throws Exception {
        String user = register("group-last");
        Plan plan = plan(user);
        long step = step(user, plan.goal(), 3);
        task(user, step, "Done", 100);
        long open = task(user, step, "Open", 0);
        send(patch("/api/steps/" + step + "/status"), user, Map.of("status", "WAITING", "manualOverride", false)).andExpect(status().isOk());
        archive(user, "/api/tasks/" + open);
        restore(user, "/api/tasks/" + open);
        JsonNode after = json(user, "/api/steps/" + step);
        assertThat(after.get("status").asString()).isEqualTo("WAITING");
        assertThat(after.get("progressPercent").asDouble()).isEqualTo(50.0);
    }

    /** R-2: Paused only when the status before is not known. */
    @Test
    void aDreamArchivedBeforeV102ComesBackPaused() throws Exception {
        Plan plan = plan(register("group-paused"));
        archive(plan.user(), plan.areaPath());
        forgetGroups(plan);
        restore(plan.user(), plan.dreamPath());
        assertThat(json(plan.user(), plan.dreamPath()).get("status").asString()).isEqualTo("PAUSED");
        assertThat(json(plan.user(), plan.areaPath()).get("status").asString()).isEqualTo("PAUSED");
    }

    /** AC-102-16, FR-102-26 (R-3). */
    @Test
    void aPartnerArchivedWithItsStepComesBackWithIt() throws Exception {
        String user = register("group-partner");
        Plan plan = plan(user);
        ObjectNode gap = (ObjectNode) json(user, plan.step(0));
        gap.put("resources", "no statistics skills");
        gap.put("gapKind", "SKILL");
        send(put(plan.step(0)), user, gap).andExpect(status().isOk());
        JsonNode made = read(send(post(plan.step(0) + "/gap-step"), user, gapBody()).andExpect(status().isCreated()));
        long step = made.at("/step/id").asLong();
        String partner = "/api/partners/" + made.at("/partner/id").asLong();
        send(post("/api/steps/" + step + "/archive"), user, Map.of("removePartner", true)).andExpect(status().isNoContent());
        assertThat(json(user, partner).get("archived").asBoolean()).isTrue();
        assertThat(counts(impact(user, "/api/steps/" + step).get("comesBack"))).isEqualTo("0 0 0 1 0 1");
        restore(user, "/api/steps/" + step);
        assertThat(json(user, partner).get("archived").asBoolean()).isFalse();
    }

    // ---------- records without a mark (D-102-3) ----------

    /** AC-102-05, AC-102-06, FR-102-08. */
    @Test
    void anOlderRecordComesBackAloneUnlessThePersonAgrees() throws Exception {
        Plan plan = plan(register("group-old"));
        archive(plan.user(), plan.goalPath());
        forgetGroups(plan);

        JsonNode asked = impact(plan.user(), plan.goalPath());
        assertThat(asked.get("ask").asBoolean()).isTrue();
        assertThat(counts(asked.get("comesBack"))).isEqualTo("0 0 1 0 0 0");
        assertThat(counts(asked.get("staysBelow"))).isEqualTo("0 0 0 2 6 0");
        assertThat(counts(asked.get("everythingBelow"))).isEqualTo("0 0 0 2 6 0");

        restore(plan.user(), plan.goalPath());
        assertThat(archived(plan)).isEqualTo("S1 S2 T0 T1 T2 T3 T4 T5");
        // The active goal can still tell what an earlier restore left behind, and bring it back.
        JsonNode left = impact(plan.user(), plan.goalPath());
        assertThat(counts(left.get("comesBack"))).isEqualTo("0 0 0 0 0 0");
        assertThat(counts(left.get("staysBelow"))).isEqualTo("0 0 0 2 6 0");

        mockMvc.perform(post(plan.goalPath() + "/restore?includeBelow=true").header("Authorization", "Bearer " + plan.user()))
                .andExpect(status().isNoContent());
        assertThat(archived(plan)).isEmpty();
    }

    /** BR-102-2: includeBelow leaves what the person archived on its own, with its tasks. */
    @Test
    void includeBelowLeavesWhatWasArchivedOnItsOwn() throws Exception {
        Plan plan = plan(register("group-own"));
        archive(plan.user(), plan.step(1));
        archive(plan.user(), plan.task(0));
        JsonNode asked = impact(plan.user(), plan.goalPath());
        assertThat(asked.get("ask").asBoolean()).isFalse();
        assertThat(counts(asked.get("staysBelow"))).isEqualTo("0 0 0 0 0 0");
        assertThat(counts(asked.get("archivedAlone"))).isEqualTo("0 0 0 1 4 0");
        Map<String, Object> body = new HashMap<>(items("GOAL", plan.goal()));
        body.put("includeBelow", true);
        assertThat(restoreCall(plan.user(), body).get("records").size()).isZero();
        assertThat(archived(plan)).isEqualTo("S2 T0 T3 T4 T5");
    }

    // ---------- undo of a restore, several at once ----------

    /** AC-102-17, FR-102-27: the same records, groups and reasons, also those above. */
    @Test
    void undoOfARestoreArchivesExactlyTheSameRecords() throws Exception {
        Plan plan = plan(register("group-undo"));
        archive(plan.user(), plan.task(0), "Old idea");
        List<JsonNode> open = snapshot(plan);
        archive(plan.user(), plan.dreamPath(), "Another way");
        List<String> before = reasons(plan);
        List<String> groups = groups(plan);

        for (Map<String, Object> request : List.of(items("DREAM", plan.dream()), items("TASK", plan.tasks().get(4)),
                items("TASK", plan.tasks().get(0)))) {
            JsonNode restored = restoreCall(plan.user(), request);
            assertThat(archived(plan)).isNotEqualTo("D G S1 S2 T0 T1 T2 T3 T4 T5");
            undoRestore(plan.user(), restored).andExpect(status().isNoContent());
            assertThat(reasons(plan)).isEqualTo(before);
            assertThat(groups(plan)).isEqualTo(groups);
        }
        restore(plan.user(), plan.dreamPath());
        assertThat(archived(plan)).isEqualTo("T0");
        assertThat(snapshot(plan)).isEqualTo(open);
    }

    @Test
    void undoOfARestoreIsRefusedWhenSomethingNewStandsUnderIt() throws Exception {
        Plan plan = plan(register("group-new"));
        archive(plan.user(), plan.goalPath());
        JsonNode restored = restoreCall(plan.user(), items("GOAL", plan.goal()));
        task(plan.user(), plan.steps().get(0), "New since", 0);
        undoRestore(plan.user(), restored).andExpect(status().is4xxClientError());
        assertThat(archived(plan)).isEmpty();
    }

    /** What was archived again in the meantime keeps its newer mark and reason. */
    @Test
    void undoOfARestoreLeavesWhatWasArchivedAgain() throws Exception {
        Plan plan = plan(register("group-again"));
        archive(plan.user(), plan.step(0), "First");
        JsonNode restored = restoreCall(plan.user(), items("STEP", plan.steps().get(0)));
        archive(plan.user(), plan.task(0), "Second");
        undoRestore(plan.user(), restored).andExpect(status().isNoContent());
        assertThat(json(plan.user(), plan.task(0)).get("archiveReason").asString()).isEqualTo("Second");
        assertThat(json(plan.user(), plan.task(1)).get("archiveReason").asString()).isEqualTo("First");
    }

    /** FR-102-29: a task, its step and another step, archived one after the other, come back together. */
    @Test
    void severalArchivedAtOnceComeBackTogether() throws Exception {
        Plan plan = plan(register("group-several"));
        List<JsonNode> before = snapshot(plan);
        archive(plan.user(), plan.task(0));
        archive(plan.user(), plan.step(0));
        archive(plan.user(), plan.goalPath());
        restoreCall(plan.user(), items("TASK", plan.tasks().get(0), "STEP", plan.steps().get(0), "GOAL", plan.goal()));
        assertThat(snapshot(plan)).isEqualTo(before);
    }

    // ---------- later changes (FR-102-30) ----------

    @Test
    void aRecordMovedOrChangedWhileArchivedKeepsTheChange() throws Exception {
        String user = register("group-moved");
        Plan plan = plan(user);
        long otherGoal = goal(user, plan.dream());
        long otherStep = step(user, otherGoal, 1);
        archive(user, plan.goalPath());
        ObjectNode task = (ObjectNode) json(user, plan.task(0));
        task.put("stepId", otherStep);
        task.put("title", "Moved and renamed");
        send(put(plan.task(0)), user, task).andExpect(status().isOk());

        restore(user, plan.goalPath());
        assertThat(archived(plan)).isEmpty();
        JsonNode moved = json(user, plan.task(0));
        assertThat(moved.get("title").asString()).isEqualTo("Moved and renamed");
        assertThat(moved.get("stepId").asLong()).isEqualTo(otherStep);
    }

    /** One current dream (BR-06): the one chosen meanwhile stays, the restored dream gives way. */
    @Test
    void aRestoredDreamDoesNotBecomeASecondCurrentDream() throws Exception {
        String user = register("group-current");
        Plan plan = plan(user);
        assertThat(json(user, plan.dreamPath()).get("current").asBoolean()).isTrue();
        archive(user, plan.dreamPath());
        long next = dream(user, plan.area(), "Another dream");
        assertThat(json(user, "/api/dreams/" + next).get("current").asBoolean()).isTrue();
        restore(user, plan.dreamPath());
        assertThat(json(user, plan.dreamPath()).get("current").asBoolean()).isFalse();
        assertThat(json(user, "/api/dreams/" + next).get("current").asBoolean()).isTrue();
    }

    // ---------- people and requests ----------

    /** NFR-102-03: another person's records, groups and undo lists reach nothing. */
    @Test
    void aPersonRestoresOnlyTheirOwnRecords() throws Exception {
        Plan mine = plan(register("group-mine"));
        Plan theirs = plan(register("group-theirs"));
        archive(mine.user(), mine.goalPath());
        archive(theirs.user(), theirs.goalPath());
        String myGroup = group("goals", mine.goal());

        for (String kind : KINDS) {
            long id = switch (kind) {
                case "vision-areas" -> mine.area();
                case "dreams" -> mine.dream();
                case "goals" -> mine.goal();
                case "steps" -> mine.steps().get(0);
                default -> mine.tasks().get(0);
            };
            String path = "/api/" + kind + "/" + id;
            mockMvc.perform(post(path + "/restore").header("Authorization", "Bearer " + theirs.user())).andExpect(status().isNotFound());
            mockMvc.perform(get(path + "/restore-impact").header("Authorization", "Bearer " + theirs.user())).andExpect(status().isNotFound());
        }
        assertThat(restoreCall(theirs.user(), Map.of("groups", List.of(myGroup))).get("records").size()).isZero();
        // Their goal and mine in one request: nothing at all is restored.
        send(post("/api/v1/archive/restore"), theirs.user(), items("GOAL", theirs.goal(), "GOAL", mine.goal())).andExpect(status().isNotFound());
        assertThat(archived(mine)).isEqualTo("G S1 S2 T0 T1 T2 T3 T4 T5");
        assertThat(archived(theirs)).isEqualTo("G S1 S2 T0 T1 T2 T3 T4 T5");

        JsonNode restored = restoreCall(mine.user(), items("GOAL", mine.goal()));
        undoRestore(theirs.user(), restored).andExpect(status().isNotFound());
        assertThat(archived(mine)).isEmpty();
        // Even with my group written on their records, restoring mine does not touch theirs.
        archive(mine.user(), mine.goalPath());
        jdbc.update("update goals set archive_group = ? where id = ?", group("goals", mine.goal()), theirs.goal());
        restore(mine.user(), mine.goalPath());
        assertThat(archived(theirs)).startsWith("G ");
    }

    @Test
    void badRequestsAreRefused() throws Exception {
        String user = register("group-bad");
        send(post("/api/v1/archive/restore"), user, Map.of()).andExpect(status().is4xxClientError());
        send(post("/api/v1/archive/restore"), user, Map.of("groups", List.of("anything"))).andExpect(status().isBadRequest());
        send(post("/api/v1/archive/undo-restore"), user, Map.of("records", List.of())).andExpect(status().isBadRequest());
        send(post("/api/v1/archive/undo-restore"), user, Map.of("records", List.of(Map.of("kind", "GOAL", "id", 1, "group", "x"))))
                .andExpect(status().isBadRequest());
    }

    /** NFR-102-02: a dream with 200 tasks comes back within 2 seconds. */
    @Test
    void aDreamWith200TasksComesBackInTwoSeconds() throws Exception {
        String user = register("group-large");
        Plan plan = plan(user);
        for (int index = 2; index < 20; index++) {
            step(user, plan.goal(), index + 1);
        }
        JsonNode steps = json(user, "/api/steps");
        for (int index = 0; index < 194; index++) {
            task(user, steps.get(index % steps.size()).get("id").asLong(), "Task " + index, 10);
        }
        archive(user, plan.dreamPath());
        long start = System.nanoTime();
        JsonNode restored = restoreCall(user, items("DREAM", plan.dream()));
        long millis = (System.nanoTime() - start) / 1_000_000;
        System.out.println("V102 restore of a dream with 200 tasks: " + millis + " ms");
        assertThat(restored.at("/restored/tasks").asLong()).isEqualTo(200);
        assertThat(millis).isLessThan(2000);
    }

    // ---------- helpers ----------

    private static String counts(JsonNode node) {
        return String.join(" ", List.of("visionAreas", "dreams", "goals", "steps", "tasks", "partners").stream()
                .map(field -> node.get(field).asString()).toList());
    }

    private String group(String table, long id) {
        return jdbc.queryForObject("select archive_group from " + table + " where id = ?", String.class, id);
    }

    /** Whether and why each record is archived. */
    private List<String> reasons(Plan plan) throws Exception {
        List<String> all = new java.util.ArrayList<>();
        for (JsonNode node : snapshot(plan)) {
            all.add(node.get("archived") + " " + node.get("status") + " " + node.get("archiveReason"));
        }
        return all;
    }

    private List<String> groups(Plan plan) {
        List<String> all = new java.util.ArrayList<>(List.of(group("dreams", plan.dream()), group("goals", plan.goal())));
        plan.steps().forEach(id -> all.add(group("vision_steps", id)));
        plan.tasks().forEach(id -> all.add(group("task_items", id)));
        return all;
    }

    private Map<String, Object> gapBody() {
        return Map.of("title", "Find help", "owner", "Me", "priority", "HIGH", "targetDate", TODAY.plusMonths(1).toString(), "createPartner", true);
    }
}
