package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.ResultActions;
import tools.jackson.databind.JsonNode;

/** V115 (FR-115-04 to FR-115-07): moving a goal, step or task to another parent, and undoing it. */
class PlanMoveFlowTests extends ArchivePlanSupport {

    private ResultActions tryMove(String user, String kind, long id, long parent) throws Exception {
        return send(post("/api/v1/plan-moves"), user, Map.of("kind", kind, "itemId", id, "parentId", parent));
    }

    private JsonNode move(String user, String kind, long id, long parent) throws Exception {
        return read(tryMove(user, kind, id, parent).andExpect(status().isOk()));
    }

    private ResultActions undo(String user, JsonNode moved) throws Exception {
        return send(post("/api/v1/plan-moves/undo"), user, Map.of("undo", moved.get("undo").asString()));
    }

    private Integer place(long task) {
        return jdbc.queryForObject("select sort_order from task_items where id = ?", Integer.class, task);
    }

    private String refusal(ResultActions result) throws Exception {
        return read(result.andExpect(status().is4xxClientError())).toString();
    }

    @Test
    void aTaskGoesToTheEndAndUndoPutsEverythingBack() throws Exception {
        Plan plan = plan(register("move-task"));
        var before = snapshot(plan);
        long first = plan.tasks().get(0);

        JsonNode moved = move(plan.user(), "TASK", first, plan.steps().get(1));

        assertThat(moved.get("position").asInt()).isEqualTo(4);
        assertThat(moved.get("count").asInt()).isEqualTo(4);
        assertThat(moved.get("parentTitle").asString()).isEqualTo("Step 2");
        assertThat(moved.get("later").isNull()).isTrue();
        // Step 1 held 0, 10 and 20%; step 2 held 30, 40 and 50%.
        assertThat(moved.at("/parents/0/progressBefore").asDouble()).isEqualTo(10);
        assertThat(moved.at("/parents/0/progressAfter").asDouble()).isEqualTo(15);
        assertThat(moved.at("/parents/1/progressAfter").asDouble()).isEqualTo(30);
        assertThat(json(plan.user(), plan.task(0)).get("stepId").asLong()).isEqualTo(plan.steps().get(1));

        JsonNode undone = read(undo(plan.user(), moved).andExpect(status().isOk()));
        assertThat(undone.get("position").asInt()).isEqualTo(1);
        assertThat(snapshot(plan)).isEqualTo(before);
        assertThat(refusal(undo(plan.user(), moved))).contains("moved or archived since");
    }

    @Test
    void tasksWithoutAPlaceNumberKeepTheirOrderBeforeTheOneThatArrives() throws Exception {
        Plan plan = plan(register("move-legacy"));
        jdbc.update("update task_items set sort_order = null where step_id = ?", plan.steps().get(1));

        assertThat(move(plan.user(), "TASK", plan.tasks().get(1), plan.steps().get(1)).get("position").asInt()).isEqualTo(4);
        assertThat(List.of(place(plan.tasks().get(3)), place(plan.tasks().get(4)), place(plan.tasks().get(5)))).containsExactly(0, 1, 2);
    }

    @Test
    void theEditFormAlsoPutsATaskAtTheEnd() throws Exception {
        Plan plan = plan(register("move-form"));
        Map<String, Object> body = new HashMap<>(Map.of("stepId", plan.steps().get(1), "title", "Task 0", "owner", "Me",
                "priority", "HIGH", "dueDate", TODAY.plusMonths(1).toString(), "status", "IN_PROGRESS", "progressPercent", 0));
        send(put(plan.task(0)), plan.user(), body).andExpect(status().isOk());
        assertThat(place(plan.tasks().get(0))).isEqualTo(3);
        // Saved again under the same step, it stays where it is.
        jdbc.update("update task_items set sort_order = 1 where id = ?", plan.tasks().get(0));
        send(put(plan.task(0)), plan.user(), body).andExpect(status().isOk());
        assertThat(place(plan.tasks().get(0))).isEqualTo(1);
    }

    @Test
    void aStepLosesItsLinksAndUndoBringsThemBack() throws Exception {
        Plan plan = plan(register("move-step"));
        long third = step(plan.user(), plan.goal(), 3);
        long otherGoal = goal(plan.user(), plan.dream());
        long second = plan.steps().get(1);
        jdbc.update("update vision_steps set starts_after_step_id = ? where id = ?", plan.steps().get(0), second);
        jdbc.update("update vision_steps set starts_after_step_id = ? where id = ?", second, third);
        var before = snapshot(plan);

        JsonNode moved = move(plan.user(), "STEP", second, otherGoal);

        assertThat(moved.get("removedLinks").size()).isEqualTo(2);
        assertThat(moved.at("/removedLinks/0/afterTitle").asString()).isEqualTo("Step 1");
        assertThat(moved.at("/removedLinks/1/title").asString()).isEqualTo("Step 3");
        assertThat(json(plan.user(), "/api/steps/" + third).path("startsAfterStepId").asLong(0)).isZero();
        assertThat(json(plan.user(), "/api/goals/" + otherGoal).get("progressPercent").asDouble()).isEqualTo(40);

        undo(plan.user(), moved).andExpect(status().isOk());
        assertThat(snapshot(plan)).isEqualTo(before);
        assertThat(json(plan.user(), "/api/steps/" + third).get("startsAfterStepId").asLong()).isEqualTo(second);
        // The goal that was empty has its own number again.
        assertThat(json(plan.user(), "/api/goals/" + otherGoal).get("progressPercent").asDouble()).isZero();
    }

    @Test
    void aGoalMovesToAnotherDreamAndSaysThatItEndsLater() throws Exception {
        Plan plan = plan(register("move-goal"));
        long other = dream(plan.user(), plan.area(), "Write a book");
        jdbc.update("update dreams set target_date = ? where id = ?", java.sql.Date.valueOf(TODAY.plusMonths(3)), other);
        goal(plan.user(), other);
        var before = snapshot(plan);

        JsonNode moved = move(plan.user(), "GOAL", plan.goal(), other);

        assertThat(moved.get("position").asInt()).isEqualTo(2);
        assertThat(moved.at("/later/parentDate").asString()).isEqualTo(TODAY.plusMonths(3).toString());
        assertThat(moved.at("/parents/0/kind").asString()).isEqualTo("DREAM");
        assertThat(moved.at("/parents/1/progressAfter").asDouble()).isEqualTo(12.5);
        undo(plan.user(), moved).andExpect(status().isOk());
        assertThat(snapshot(plan)).isEqualTo(before);
    }

    @Test
    void aMoveFinishesNothingAndOpensACompletedStepAgain() throws Exception {
        Plan plan = plan(register("move-status"));
        for (int index = 1; index < 6; index++) {
            send(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch(plan.task(index) + "/status"), plan.user(),
                    Map.of("status", "COMPLETED")).andExpect(status().isOk());
        }
        assertThat(json(plan.user(), plan.step(1)).get("status").asString()).isEqualTo("COMPLETED");
        var before = snapshot(plan);

        JsonNode moved = move(plan.user(), "TASK", plan.tasks().get(0), plan.steps().get(1));

        // Only finished tasks are left in step 1, but nobody finished it.
        assertThat(json(plan.user(), plan.step(0)).get("status").asString()).isEqualTo("IN_PROGRESS");
        assertThat(json(plan.user(), plan.step(1)).get("status").asString()).isEqualTo("IN_PROGRESS");
        assertThat(moved.at("/parents/1/reopened").asBoolean()).isTrue();
        undo(plan.user(), moved).andExpect(status().isOk());
        assertThat(snapshot(plan)).isEqualTo(before);
    }

    @Test
    void refusesWhatCannotTakeItAndUndoNamesAnArchivedParent() throws Exception {
        Plan plan = plan(register("move-refuse"));
        long task = plan.tasks().get(0);
        assertThat(refusal(tryMove(plan.user(), "TASK", task, plan.steps().get(0)))).contains("already under");
        assertThat(refusal(tryMove(plan.user(), "DREAM", plan.dream(), plan.area()))).contains("Only a goal, step or task");

        JsonNode moved = move(plan.user(), "TASK", task, plan.steps().get(1));
        archive(plan.user(), plan.step(0));
        assertThat(refusal(undo(plan.user(), moved))).contains("was archived, so nothing was changed");
        assertThat(json(plan.user(), plan.task(0)).get("stepId").asLong()).isEqualTo(plan.steps().get(1));
        assertThat(refusal(tryMove(plan.user(), "TASK", task, plan.steps().get(0)))).contains("is archived");
        archive(plan.user(), plan.task(0));
        assertThat(refusal(tryMove(plan.user(), "TASK", task, plan.steps().get(1)))).contains("Restore it");
    }

    @Test
    void onePersonCannotMoveIntoOrOutOfAnotherPlan() throws Exception {
        Plan mine = plan(register("move-mine"));
        Plan theirs = plan(register("move-theirs"));
        tryMove(mine.user(), "TASK", mine.tasks().get(0), theirs.steps().get(0)).andExpect(status().isNotFound());
        tryMove(mine.user(), "TASK", theirs.tasks().get(0), mine.steps().get(0)).andExpect(status().isNotFound());
        JsonNode moved = move(mine.user(), "TASK", mine.tasks().get(0), mine.steps().get(1));
        assertThat(refusal(undo(theirs.user(), moved))).contains("no longer be undone");
        String signed = moved.get("undo").asString();
        send(post("/api/v1/plan-moves/undo"), mine.user(), Map.of("undo", "x" + signed)).andExpect(status().is4xxClientError());
    }
}
