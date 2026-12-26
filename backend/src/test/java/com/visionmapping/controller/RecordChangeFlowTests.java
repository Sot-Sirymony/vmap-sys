package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;

/** V103: one field of one or many records, and undo (tables 6.1 and 6.5, sections 2.4 and 2.5). */
class RecordChangeFlowTests extends ArchivePlanSupport {

    private static Map<String, Object> change(String kind, long id, String field, Object from, Object to) {
        Map<String, Object> change = new HashMap<>(Map.of("kind", kind, "id", id, "field", field));
        change.put("from", from);
        change.put("to", to);
        return change;
    }

    private JsonNode apply(String user, Map<String, Object> extra, List<Map<String, Object>> changes) throws Exception {
        Map<String, Object> body = new HashMap<>(extra);
        body.put("changes", changes);
        return read(send(post("/api/v1/record-changes"), user, body).andExpect(status().isOk())).get("results");
    }

    private JsonNode apply(String user, Map<String, Object> only) throws Exception {
        return apply(user, Map.of(), List.of(only));
    }

    private JsonNode applyBoth(String user, Map<String, Object> first, Map<String, Object> second) throws Exception {
        return apply(user, Map.of(), List.of(first, second));
    }

    private JsonNode undo(String user, JsonNode... results) throws Exception {
        List<String> entries = new ArrayList<>();
        for (JsonNode result : results) {
            entries.add(result.get("undo").asString());
        }
        return read(send(post("/api/v1/record-changes/undo"), user, Map.of("entries", entries)).andExpect(status().isOk()))
                .get("results");
    }

    private JsonNode task(Plan plan, int index) throws Exception {
        return json(plan.user(), plan.task(index));
    }

    @Test
    void changesOnlyTheNamedFieldAndKeepsAnOtherChange() throws Exception {
        Plan plan = plan(register("record-field"));
        jdbc.update("update task_items set title = 'Renamed elsewhere' where id = ?", plan.tasks().get(0));

        JsonNode result = apply(plan.user(), change("TASK", plan.tasks().get(0), "PRIORITY", "HIGH", "LOW")).get(0);

        assertThat(result.get("saved").asBoolean()).isTrue();
        assertThat(result.get("record").get("priority").asString()).isEqualTo("LOW");
        assertThat(result.get("record").get("title").asString()).isEqualTo("Renamed elsewhere");
    }

    @Test
    void refusesAValueThatWasChangedElsewhereAndSavesTheOthers() throws Exception {
        Plan plan = plan(register("record-some"));

        JsonNode results = applyBoth(plan.user(),
                change("TASK", plan.tasks().get(0), "PRIORITY", "HIGH", "CRITICAL"),
                change("TASK", plan.tasks().get(1), "PRIORITY", "LOW", "CRITICAL"));

        assertThat(results.get(0).get("saved").asBoolean()).isTrue();
        assertThat(results.get(1).get("code").asString()).isEqualTo("CHANGED_ELSEWHERE");
        assertThat(results.get(1).get("current").asString()).isEqualTo("HIGH");
        assertThat(task(plan, 1).get("priority").asString()).isEqualTo("HIGH");
    }

    @Test
    void asksForAReasonAndKeepsTheOneATaskHas() throws Exception {
        Plan plan = plan(register("record-block"));
        long first = plan.tasks().get(0);
        long second = plan.tasks().get(1);
        jdbc.update("update task_items set blocker_reason = 'Own reason' where id = ?", second);

        assertThat(apply(plan.user(), change("TASK", first, "STATUS", "IN_PROGRESS", "BLOCKED")).get(0).get("code").asString())
                .isEqualTo("NEEDS_REASON");

        JsonNode results = apply(plan.user(), Map.of("blockerReason", "Waiting for the budget"), List.of(
                change("TASK", first, "STATUS", "IN_PROGRESS", "BLOCKED"),
                change("TASK", second, "STATUS", "IN_PROGRESS", "BLOCKED")));

        assertThat(results.get(0).get("record").get("blockerReason").asString()).isEqualTo("Waiting for the budget");
        assertThat(results.get(1).get("record").get("blockerReason").asString()).isEqualTo("Own reason");

        undo(plan.user(), results.get(0), results.get(1));
        assertThat(task(plan, 0).get("status").asString()).isEqualTo("IN_PROGRESS");
        assertThat(jdbc.queryForObject("select blocked_count from task_items where id = ?", Integer.class, first)).isZero();

        // A reason typed for one task alone replaces the one it has.
        JsonNode typed = apply(plan.user(), Map.of("blockerReason", "A newer reason"),
                List.of(change("TASK", second, "STATUS", "IN_PROGRESS", "BLOCKED"))).get(0);
        assertThat(typed.get("record").get("blockerReason").asString()).isEqualTo("A newer reason");
    }

    @Test
    void undoOpensTheStepAndGoalAgainWithProgressAndCompletionTime() throws Exception {
        Plan plan = plan(register("record-complete"));
        List<Map<String, Object>> changes = new ArrayList<>();
        for (int index = 0; index < 6; index++) {
            changes.add(change("TASK", plan.tasks().get(index), "STATUS", "IN_PROGRESS", "COMPLETED"));
        }
        var before = snapshot(plan);

        JsonNode results = apply(plan.user(), Map.of(), changes);
        assertThat(json(plan.user(), plan.goalPath()).get("status").asString()).isEqualTo("COMPLETED");
        assertThat(results.get(2).get("related").size()).isPositive();

        List<JsonNode> all = new ArrayList<>();
        results.forEach(all::add);
        undo(plan.user(), all.toArray(JsonNode[]::new));

        assertThat(snapshot(plan)).isEqualTo(before);
    }

    @Test
    void undoLeavesARecordThatWasChangedAgain() throws Exception {
        Plan plan = plan(register("record-again"));
        JsonNode results = applyBoth(plan.user(),
                change("TASK", plan.tasks().get(0), "PRIORITY", "HIGH", "LOW"),
                change("TASK", plan.tasks().get(1), "PRIORITY", "HIGH", "LOW"));
        apply(plan.user(), change("TASK", plan.tasks().get(1), "PRIORITY", "LOW", "MEDIUM"));

        JsonNode undone = undo(plan.user(), results.get(0), results.get(1));

        assertThat(undone.get(0).get("saved").asBoolean()).isTrue();
        assertThat(undone.get(1).get("code").asString()).isEqualTo("CHANGED_ELSEWHERE");
        assertThat(task(plan, 0).get("priority").asString()).isEqualTo("HIGH");
        assertThat(task(plan, 1).get("priority").asString()).isEqualTo("MEDIUM");
    }

    @Test
    void refusesADateBeforeWhatHangsOnIt() throws Exception {
        Plan plan = plan(register("record-date"));
        long step = plan.steps().get(0);
        String stored = TODAY.plusMonths(2).toString();

        JsonNode result = apply(plan.user(), change("STEP", step, "DATE", stored, TODAY.toString())).get(0);

        assertThat(result.get("code").asString()).isEqualTo("DATE_BEFORE_CHILD");
        assertThat(result.get("suggestion").asString()).isEqualTo(TODAY.plusMonths(1).toString());
        assertThat(json(plan.user(), plan.step(0)).get("targetDate").asString()).isEqualTo(stored);
        // A priority is never refused because of a date.
        jdbc.update("update vision_steps set target_date = ? where id = ?", java.sql.Date.valueOf(TODAY), step);
        assertThat(apply(plan.user(), change("STEP", step, "PRIORITY", "HIGH", "LOW")).get(0).get("saved").asBoolean()).isTrue();
    }

    @Test
    void notesATaskPastItsStepsDateAndUndoTakesTheSlipBack() throws Exception {
        Plan plan = plan(register("record-late"));
        String later = TODAY.plusMonths(3).toString();
        JsonNode moved = apply(plan.user(),
                change("TASK", plan.tasks().get(0), "DATE", TODAY.plusMonths(1).toString(), later)).get(0);
        assertThat(moved.get("warning").get("code").asString()).isEqualTo("AFTER_STEP_DATE");

        long step = plan.steps().get(1);
        jdbc.update("update vision_steps set target_date = ? where id = ?", java.sql.Date.valueOf(TODAY.minusDays(3)), step);
        JsonNode slipped = apply(plan.user(),
                change("STEP", step, "DATE", TODAY.minusDays(3).toString(), TODAY.plusMonths(2).toString())).get(0);
        String count = "select overdue_reschedules from vision_steps where id = ?";
        assertThat(jdbc.queryForObject(count, Integer.class, step)).isEqualTo(1);
        undo(plan.user(), slipped);
        assertThat(jdbc.queryForObject(count, Integer.class, step)).isZero();
    }

    @Test
    void asksBeforeCompletingAGoalWithOpenSteps() throws Exception {
        Plan plan = plan(register("record-goal"));
        Map<String, Object> complete = change("GOAL", plan.goal(), "STATUS", "IN_PROGRESS", "COMPLETED");

        JsonNode asked = apply(plan.user(), complete).get(0);
        assertThat(asked.get("code").asString()).isEqualTo("OPEN_STEPS");
        assertThat(asked.get("current").asString()).isEqualTo("2");

        JsonNode done = apply(plan.user(), Map.of("confirmed", true), List.of(complete)).get(0);
        assertThat(done.get("record").get("status").asString()).isEqualTo("COMPLETED");
        // Its priority can still be changed (section 2.4).
        assertThat(apply(plan.user(), change("GOAL", plan.goal(), "PRIORITY", "HIGH", "LOW")).get(0).get("saved").asBoolean())
                .isTrue();
    }

    @Test
    void changesNothingOfAnotherPerson() throws Exception {
        Plan mine = plan(register("record-mine"));
        String other = register("record-other");

        JsonNode result = apply(other, change("TASK", mine.tasks().get(0), "PRIORITY", "HIGH", "LOW")).get(0);

        assertThat(result.get("code").asString()).isEqualTo("NOT_FOUND");
        assertThat(result.has("record") && !result.get("record").isNull()).isFalse();
        assertThat(task(mine, 0).get("priority").asString()).isEqualTo("HIGH");

        JsonNode own = apply(mine.user(), change("TASK", mine.tasks().get(0), "PRIORITY", "HIGH", "LOW")).get(0);
        send(post("/api/v1/record-changes/undo"), other, Map.of("entries", List.of(own.get("undo").asString())))
                .andExpect(status().isBadRequest());
        send(post("/api/v1/record-changes/undo"), mine.user(), Map.of("entries", List.of(own.get("undo").asString() + "x")))
                .andExpect(status().isBadRequest());
    }

    @Test
    void takesAtMostAHundredRecords() throws Exception {
        Plan plan = plan(register("record-limit"));
        List<Map<String, Object>> changes = new ArrayList<>();
        for (int index = 0; index < 101; index++) {
            changes.add(change("TASK", plan.tasks().get(0), "PRIORITY", "HIGH", "LOW"));
        }
        send(post("/api/v1/record-changes"), plan.user(), Map.of("changes", changes)).andExpect(status().isBadRequest());
    }

    @Test
    void refusesAnArchivedRecord() throws Exception {
        Plan plan = plan(register("record-archived"));
        archive(plan.user(), plan.task(0));

        assertThat(apply(plan.user(), change("TASK", plan.tasks().get(0), "PRIORITY", "HIGH", "LOW")).get(0).get("code").asString())
                .isEqualTo("ARCHIVED");
    }

    /** NFR-103-03: two changes of tasks in one step at the same moment leave the right progress. */
    @Test
    void keepsTheProgressRightForTwoChangesAtOnce() throws Exception {
        Plan plan = plan(register("record-twice"));
        List<CompletableFuture<Void>> running = new ArrayList<>();
        for (int index = 0; index < 3; index++) {
            long id = plan.tasks().get(index);
            running.add(CompletableFuture.runAsync(() -> {
                try {
                    apply(plan.user(), change("TASK", id, "STATUS", "IN_PROGRESS", "COMPLETED"));
                } catch (Exception failed) {
                    throw new IllegalStateException(failed);
                }
            }));
        }
        running.forEach(CompletableFuture::join);

        assertThat(json(plan.user(), plan.step(0)).get("progressPercent").asDouble()).isEqualTo(100);
        assertThat(json(plan.user(), plan.step(0)).get("status").asString()).isEqualTo("COMPLETED");
    }

    private long created(String user, String path, Map<String, Object> body) throws Exception {
        return read(send(post(path), user, body).andExpect(status().isCreated())).get("id").asLong();
    }

    private String code(String user, Map<String, Object> only) throws Exception {
        return apply(user, only).get(0).get("code").asString();
    }

    @Test
    void changesAnObstacleAsksForItsRootCauseAndUndoBlocksTheTaskAgain() throws Exception {
        Plan plan = plan(register("record-obstacle"));
        long step = plan.steps().get(0);
        long money = created(plan.user(), "/api/obstacles", Map.of("title", "No budget", "obstacleType", "MONEY",
                "severity", "HIGH", "status", "OPEN", "relatedStepId", step));

        JsonNode severity = apply(plan.user(), change("OBSTACLE", money, "SEVERITY", "HIGH", "LOW")).get(0);
        assertThat(severity.get("record").get("severity").asString()).isEqualTo("LOW");
        assertThat(code(plan.user(), change("OBSTACLE", money, "STATUS", "OPEN", "RESOLVED"))).isEqualTo("NEEDS_ROOT_CAUSE");

        JsonNode resolved = apply(plan.user(), Map.of("rootCause", "No plan for the money"),
                List.of(change("OBSTACLE", money, "STATUS", "OPEN", "RESOLVED"))).get(0);
        assertThat(resolved.get("record").get("status").asString()).isEqualTo("RESOLVED");
        undo(plan.user(), resolved);
        undo(plan.user(), severity);
        JsonNode after = json(plan.user(), "/api/obstacles/" + money);
        assertThat(after.get("status").asString()).isEqualTo("OPEN");
        assertThat(after.get("severity").asString()).isEqualTo("HIGH");

        long partner = created(plan.user(), "/api/obstacles", Map.of("title", "We disagree", "obstacleType", "PARTNER",
                "severity", "LOW", "status", "OPEN", "relatedStepId", step));
        assertThat(code(plan.user(), change("OBSTACLE", partner, "STATUS", "OPEN", "RESOLVED"))).isEqualTo("NEEDS_FORM");
        assertThat(code(plan.user(), change("OBSTACLE", partner, "STATUS", "OPEN", "ACCEPTED"))).isEqualTo("NEEDS_FORM");
        assertThat(code(plan.user(), change("OBSTACLE", partner, "PRIORITY", null, "LOW"))).isEqualTo("RULE");
    }

    @Test
    void changesAPersonsStageAndAsksForTheCheckFirst() throws Exception {
        String user = register("record-person");
        long mentor = created(user, "/api/partners", Map.of("name", "A Mentor", "supportType", "MENTOR", "status", "TO_CONTACT"));
        long sponsor = created(user, "/api/partners", Map.of("name", "A Sponsor", "supportType", "FINANCIAL", "status", "TO_CONTACT"));

        JsonNode moved = apply(user, change("PARTNER", mentor, "STATUS", "TO_CONTACT", "ACTIVE")).get(0);
        assertThat(moved.get("record").get("status").asString()).isEqualTo("ACTIVE");
        assertThat(code(user, change("PARTNER", sponsor, "STATUS", "TO_CONTACT", "ACTIVE"))).isEqualTo("NEEDS_FORM");
        assertThat(code(user, change("PARTNER", sponsor, "STATUS", "TO_CONTACT", "NO_SUCH"))).isEqualTo("RULE");

        undo(user, moved);
        assertThat(json(user, "/api/partners/" + mentor).get("status").asString()).isEqualTo("TO_CONTACT");
    }

    @Test
    void changesADreamsStatusPriorityAndDateAndUndoesThem() throws Exception {
        Plan plan = plan(register("record-dream"));
        long dream = plan.dream();
        String path = plan.dreamPath();
        String stored = json(plan.user(), path).path("targetDate").asString(null);

        assertThat(code(plan.user(), change("DREAM", dream, "DATE", stored, TODAY.toString()))).isEqualTo("DATE_BEFORE_CHILD");
        JsonNode dated = apply(plan.user(), change("DREAM", dream, "DATE", stored, TODAY.plusYears(1).toString())).get(0);
        assertThat(dated.get("saved").asBoolean()).isTrue();
        JsonNode lowered = apply(plan.user(), change("DREAM", dream, "PRIORITY", "HIGH", "LOW")).get(0);
        JsonNode paused = apply(plan.user(), change("DREAM", dream, "STATUS", "ACTIVE", "PAUSED")).get(0);
        assertThat(paused.get("record").get("status").asString()).isEqualTo("PAUSED");
        assertThat(code(plan.user(), change("DREAM", dream, "STATUS", "PAUSED", "ARCHIVED"))).isEqualTo("RULE");

        undo(plan.user(), paused);
        undo(plan.user(), lowered);
        undo(plan.user(), dated);
        JsonNode after = json(plan.user(), path);
        assertThat(after.get("status").asString()).isEqualTo("ACTIVE");
        assertThat(after.get("priority").asString()).isEqualTo("HIGH");
        assertThat(after.path("targetDate").asString(null)).isEqualTo(stored);

        jdbc.update("update dreams set status = 'IDEA', why_important = '' where id = ?", dream);
        assertThat(code(plan.user(), change("DREAM", dream, "STATUS", "IDEA", "ACTIVE"))).isEqualTo("NEEDS_WHY");
    }

    @Test
    void checksDatesOfGoalsStepsAndTasks() throws Exception {
        Plan plan = plan(register("record-dates"));
        String goalDate = TODAY.plusMonths(4).toString();
        assertThat(code(plan.user(), change("GOAL", plan.goal(), "DATE", goalDate, TODAY.toString())))
                .isEqualTo("DATE_BEFORE_CHILD");
        jdbc.update("update goals set start_date = ? where id = ?", java.sql.Date.valueOf(TODAY), plan.goal());
        assertThat(code(plan.user(), change("GOAL", plan.goal(), "DATE", goalDate, TODAY.minusDays(1).toString())))
                .isEqualTo("DATE_BEFORE_START");
        JsonNode later = apply(plan.user(), change("GOAL", plan.goal(), "DATE", goalDate, TODAY.plusMonths(5).toString())).get(0);
        assertThat(later.get("saved").asBoolean()).isTrue();
        undo(plan.user(), later);
        assertThat(json(plan.user(), plan.goalPath()).get("targetDate").asString()).isEqualTo(goalDate);

        String due = TODAY.plusMonths(1).toString();
        assertThat(code(plan.user(), change("TASK", plan.tasks().get(0), "DATE", due, null))).isEqualTo("DATE_REQUIRED");
        assertThat(code(plan.user(), change("TASK", plan.tasks().get(0), "DATE", due, "soon"))).isEqualTo("RULE");
        assertThat(code(plan.user(), change("TASK", plan.tasks().get(0), "SEVERITY", null, "LOW"))).isEqualTo("RULE");

        jdbc.update("update vision_steps set is_complex = true where id = ?", plan.steps().get(0));
        jdbc.update("update task_items set archived = true where step_id = ?", plan.steps().get(0));
        assertThat(code(plan.user(), change("STEP", plan.steps().get(0), "STATUS", "IN_PROGRESS", "COMPLETED")))
                .isEqualTo("NEEDS_TASK");
        JsonNode waiting = apply(plan.user(), change("STEP", plan.steps().get(0), "STATUS", "IN_PROGRESS", "WAITING")).get(0);
        assertThat(waiting.get("saved").asBoolean()).isTrue();
    }
}
