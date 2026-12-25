package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.node.ObjectNode;

/** V102.1 (BRD V102.1.0): the eye icon. Hiding changes what is shown, never the work. */
class ShowHideFlowTests extends ArchivePlanSupport {

    /** AC-102.1-05, requirement 4 and the BRD's "how the levels work" table. */
    @Test
    void aChildHiddenOnItsOwnStaysHiddenWhenItsParentIsShownAgain() throws Exception {
        Plan plan = plan(register("hide-own"));

        setHidden(plan, plan.task(1), true);
        JsonNode answer = setHidden(plan, plan.goalPath(), true);
        // Step 1, step 2 and the five tasks that are not hidden on their own follow the goal.
        assertThat(answer.get("steps").asLong()).isEqualTo(2);
        assertThat(answer.get("tasks").asLong()).isEqualTo(5);
        assertThat(outOfView(plan)).isEqualTo("G S1 S2 T0 T1 T2 T3 T4 T5");
        assertThat(hidden(plan)).isEqualTo("G T1");
        assertThat(json(plan.user(), plan.task(1)).get("hiddenBy").get("kind").asString()).isEqualTo("GOAL");

        setHidden(plan, plan.goalPath(), false);
        assertThat(outOfView(plan)).isEqualTo("T1");
        assertThat(hidden(plan)).isEqualTo("T1");
    }

    /** AC-102.1-03, AC-102.1-04, FR-102.1-07. */
    @Test
    void everyLevelHidesWhatIsUnderIt() throws Exception {
        Plan plan = plan(register("hide-levels"));
        Map<String, String> expected = Map.of(
                plan.areaPath(), "A D G S1 S2 T0 T1 T2 T3 T4 T5",
                plan.dreamPath(), "D G S1 S2 T0 T1 T2 T3 T4 T5",
                plan.goalPath(), "G S1 S2 T0 T1 T2 T3 T4 T5",
                plan.step(0), "S1 T0 T1 T2",
                plan.task(0), "T0");
        for (Map.Entry<String, String> level : expected.entrySet()) {
            setHidden(plan, level.getKey(), true);
            assertThat(outOfView(plan)).as(level.getKey()).isEqualTo(level.getValue());
            setHidden(plan, level.getKey(), false);
            assertThat(outOfView(plan)).as(level.getKey()).isEmpty();
        }
    }

    /** AC-102.1-06, AC-102.1-07, BR-102.1-1, BR-102.1-2: not even the time of the last change moves. */
    @Test
    void hidingChangesNothingAboutTheWork() throws Exception {
        Plan plan = plan(register("hide-same"));
        List<JsonNode> before = records(plan);

        setHidden(plan, plan.dreamPath(), true);
        setHidden(plan, plan.dreamPath(), false);

        assertThat(records(plan)).isEqualTo(before);
    }

    /** AC-102.1-10, FR-102.1-05. */
    @Test
    void archiveAndRestoreKeepTheSettingAndAnArchivedRecordCannotBeHidden() throws Exception {
        Plan plan = plan(register("hide-archive"));
        setHidden(plan, plan.task(0), true);
        archive(plan.user(), plan.goalPath());
        send(patch(plan.task(0) + "/visibility"), plan.user(), Map.of("hidden", false)).andExpect(status().isBadRequest());

        restore(plan.user(), plan.goalPath());

        assertThat(hidden(plan)).isEqualTo("T0");
    }

    /** NFR-102.1-03. */
    @Test
    void anotherPersonCannotHideMyRecords() throws Exception {
        Plan plan = plan(register("hide-mine"));
        String other = register("hide-other");

        send(patch(plan.goalPath() + "/visibility"), other, Map.of("hidden", true)).andExpect(status().isNotFound());

        assertThat(hidden(plan)).isEmpty();
    }

    /** FR-102.1-20, FR-102.1-21, AC-102.1-08: paged tasks, Today, Search and the Dashboard. */
    @Test
    void hiddenWorkLeavesTheScreensButStillCounts() throws Exception {
        Plan plan = plan(register("hide-screens"));
        JsonNode before = json(plan.user(), "/api/dashboard");
        String today = "/api/daily-plan?date=" + TODAY.plusMonths(3);
        assertThat(json(plan.user(), today).toString()).contains("Task 0");

        setHidden(plan, plan.step(0), true);

        assertThat(json(plan.user(), "/api/tasks").get("totalElements").asLong()).isEqualTo(6);
        assertThat(json(plan.user(), "/api/tasks?includeHidden=false").get("totalElements").asLong()).isEqualTo(3);
        assertThat(json(plan.user(), today).toString()).doesNotContain("Task 0").contains("Task 3");
        assertThat(json(plan.user(), "/api/search?q=Task").toString()).doesNotContain("Task 0").contains("Task 3");
        assertThat(json(plan.user(), "/api/search?q=Task&includeHidden=true").toString()).contains("Task 0");
        JsonNode after = json(plan.user(), "/api/dashboard");
        assertThat(after.get("activeTasks")).isEqualTo(before.get("activeTasks"));
        assertThat(after.get("nextUpTasks").toString()).doesNotContain("Task 0");
        assertThat(after.get("priorityTasks").toString()).doesNotContain("Task 0");
    }

    /** BRD 6.4: a blocked hidden task is counted, never named. */
    @Test
    void aBlockedHiddenTaskIsNotNamedOnTheDashboard() throws Exception {
        Plan plan = plan(register("hide-blocked"));
        send(patch(plan.task(2) + "/status"), plan.user(), Map.of("status", "BLOCKED", "blockerReason", "Waiting for budget"));
        json(plan.user(), plan.task(2));
        jdbc.update("update task_items set status = 'BLOCKED', blocker_reason = 'Budget' where id = ?", plan.tasks().get(2));

        setHidden(plan, plan.task(2), true);

        JsonNode attention = json(plan.user(), "/api/dashboard").get("attention");
        assertThat(attention.get("blockedTasksWithoutPartner").size()).isZero();
        assertThat(attention.get("hiddenNeedingAttention").asInt()).isEqualTo(1);
    }

    private JsonNode setHidden(Plan plan, String path, boolean hidden) throws Exception {
        return read(send(patch(path + "/visibility"), plan.user(), Map.of("hidden", hidden)).andExpect(status().isOk()));
    }

    private String outOfView(Plan plan) throws Exception {
        return names(plan, node -> !node.get("hiddenBy").isNull());
    }

    private String hidden(Plan plan) throws Exception {
        return names(plan, node -> node.get("hidden").asBoolean());
    }

    private String names(Plan plan, java.util.function.Predicate<JsonNode> matches) throws Exception {
        List<String> names = new ArrayList<>(List.of("A", "D", "G", "S1", "S2"));
        for (int index = 0; index < plan.tasks().size(); index++) {
            names.add("T" + index);
        }
        List<String> found = new ArrayList<>();
        List<String> paths = plan.paths();
        for (int index = 0; index < paths.size(); index++) {
            if (matches.test(json(plan.user(), paths.get(index)))) {
                found.add(names.get(index));
            }
        }
        return String.join(" ", found);
    }

    /** Every record as the app sends it, the time of the last change included. */
    private List<JsonNode> records(Plan plan) throws Exception {
        List<JsonNode> all = new ArrayList<>();
        for (String path : plan.paths()) {
            ObjectNode node = (ObjectNode) json(plan.user(), path);
            all.add(node);
        }
        return all;
    }
}
