package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;

/** V112 (FR-112-08 to FR-112-15, FR-112-24): move a branch, all or nothing, with a preview and one Undo. */
class DateMoveV112FlowTests extends ArchivePlanSupport {

    /** AC-112-05: a preview saves nothing; the move shifts every open date and one Undo brings all back. */
    @Test
    void movesADreamAsAWholeAndUndoesIt() throws Exception {
        Plan plan = plan(register("move"));
        List<JsonNode> before = snapshot(plan);
        Map<String, Object> request = move("DREAM", plan.dream(), 14);

        JsonNode preview = call(plan.user(), "/preview", request);
        assertThat(preview.get("saved").asBoolean()).isFalse();
        assertThat(preview.get("items")).hasSize(9);
        assertThat(preview.get("leftOut")).hasSize(1);
        assertThat(snapshot(plan)).isEqualTo(before);

        JsonNode saved = call(plan.user(), "", request);
        assertThat(saved.get("saved").asBoolean()).isTrue();
        assertThat(end(plan.user(), plan.goalPath())).isEqualTo(TODAY.plusMonths(4).plusDays(14).toString());
        assertThat(due(plan, 5)).isEqualTo(TODAY.plusMonths(1).plusDays(14).toString());
        assertThat(saved.get("lastDay").asString()).isEqualTo(TODAY.plusMonths(4).plusDays(14).toString());

        JsonNode undone = undo(plan.user(), saved);
        assertThat(undone.get("restored").asInt()).isEqualTo(9);
        assertThat(undone.get("kept")).isEmpty();
        assertThat(snapshot(plan)).isEqualTo(before);
    }

    /** AC-112-06: finished items keep their dates, and "Only what is late" leaves the rest. */
    @Test
    void finishedAndNotLateItemsKeepTheirDates() throws Exception {
        Plan plan = plan(register("late"));
        jdbc.update("update task_items set status = 'COMPLETED' where id = ?", plan.tasks().get(0));
        jdbc.update("update task_items set due_date = ? where id = ?", TODAY.minusDays(3), plan.tasks().get(1));
        jdbc.update("update task_items set due_date = ? where id = ?", TODAY.minusDays(1), plan.tasks().get(2));
        Map<String, Object> request = move("GOAL", plan.goal(), null);
        request.put("onlyLate", true);
        request.put("toDate", TODAY.plusDays(1).toString());

        JsonNode saved = call(plan.user(), "", request);

        // The first late date lands on the chosen day and the distances stay.
        assertThat(saved.get("days").asInt()).isEqualTo(4);
        assertThat(saved.get("items")).hasSize(2);
        assertThat(due(plan, 1)).isEqualTo(TODAY.plusDays(1).toString());
        assertThat(due(plan, 2)).isEqualTo(TODAY.plusDays(3).toString());
        assertThat(due(plan, 3)).isEqualTo(TODAY.plusMonths(1).toString());
    }

    /** AC-112-09: a parent may not end before its child; nothing is saved until the child moves too. */
    @Test
    void aDateThatDoesNotFitChangesNothing() throws Exception {
        Plan plan = plan(register("block"));
        List<JsonNode> before = snapshot(plan);
        Map<String, Object> request = move("STEP", plan.steps().get(0), -45);
        request.put("withChildren", false);

        JsonNode refused = call(plan.user(), "", request);

        assertThat(refused.get("saved").asBoolean()).isFalse();
        JsonNode conflict = refused.get("conflicts").get(0);
        assertThat(conflict.get("blocking").asBoolean()).isTrue();
        assertThat(conflict.get("canInclude").asBoolean()).isTrue();
        assertThat(snapshot(plan)).isEqualTo(before);

        request.put("include", plan.tasks().subList(0, 3).stream().map(id -> Map.of("kind", "TASK", "id", id)).toList());
        assertThat(call(plan.user(), "", request).get("saved").asBoolean()).isTrue();
        assertThat(due(plan, 2)).isEqualTo(TODAY.plusMonths(1).minusDays(45).toString());
    }

    /** AC-112-07: going past the parent can extend it; a parent with a fixed schedule is never changed. */
    @Test
    void offersToExtendTheParentUnlessItsScheduleIsFixed() throws Exception {
        Plan plan = plan(register("extend"));
        Map<String, Object> request = move("STEP", plan.steps().get(0), 90);

        JsonNode preview = call(plan.user(), "/preview", request);
        JsonNode conflict = preview.get("conflicts").get(0);
        assertThat(conflict.get("blocking").asBoolean()).isFalse();
        assertThat(conflict.get("canExtend").asBoolean()).isTrue();
        assertThat(conflict.get("parent").get("kind").asString()).isEqualTo("GOAL");

        request.put("extend", List.of(Map.of("kind", "GOAL", "id", plan.goal())));
        JsonNode extended = call(plan.user(), "/preview", request);
        assertThat(extended.get("conflicts")).isEmpty();
        assertThat(extended.get("items")).hasSize(5);

        jdbc.update("update goals set schedule_mode = 'TOP_DOWN_FIXED' where id = ?", plan.goal());
        JsonNode fixed = call(plan.user(), "", request);
        assertThat(fixed.get("conflicts").get(0).get("fixedSchedule").asBoolean()).isTrue();
        assertThat(fixed.get("saved").asBoolean()).isTrue();
        assertThat(end(plan.user(), plan.goalPath())).isEqualTo(TODAY.plusMonths(4).toString());
    }

    /** BR-112-6 and FR-112-15: a late step counts one delay; Undo takes it back and leaves a newer date. */
    @Test
    void countsADelayAndNeverOverwritesANewerDate() throws Exception {
        Plan plan = plan(register("delay"));
        long step = plan.steps().get(0);
        jdbc.update("update vision_steps set target_date = ? where id = ?", TODAY.minusDays(2), step);
        jdbc.update("update task_items set due_date = ? where step_id = ?", TODAY.minusDays(5), step);

        JsonNode saved = call(plan.user(), "", move("GOAL", plan.goal(), 10));
        assertThat(delays(step)).isEqualTo(1);
        jdbc.update("update task_items set due_date = ? where id = ?", TODAY.plusDays(40), plan.tasks().get(0));

        JsonNode undone = undo(plan.user(), saved);

        assertThat(delays(step)).isZero();
        assertThat(undone.get("kept")).hasSize(1);
        assertThat(undone.get("kept").get(0).get("endDate").asString()).isEqualTo(TODAY.plusDays(40).toString());
        assertThat(due(plan, 1)).isEqualTo(TODAY.minusDays(5).toString());
    }

    /** NFR-112-02: another person's item cannot be previewed, moved or given back with an Undo. */
    @Test
    void onlyTheOwnersItemsCanBeMoved() throws Exception {
        Plan plan = plan(register("mine"));
        String other = register("other");
        for (String path : List.of("/preview", "")) {
            send(post("/api/v1/date-moves" + path), other, move("GOAL", plan.goal(), 1)).andExpect(status().isNotFound());
        }
        send(post("/api/v1/date-moves/dates"), other, dates("TASK", plan.tasks().get(0), TODAY.toString()))
                .andExpect(status().isNotFound());
        String token = call(plan.user(), "", move("GOAL", plan.goal(), 1)).get("undoToken").asString();
        send(post("/api/v1/date-moves/undo"), other, Map.of("undoToken", token)).andExpect(status().is4xxClientError());
        send(post("/api/v1/date-moves/undo"), plan.user(), Map.of("undoToken", token + "x")).andExpect(status().is4xxClientError());
    }

    /** FR-112-24: several dates are saved together or not at all. */
    @Test
    void savesSeveralDatesTogetherOrNone() throws Exception {
        Plan plan = plan(register("dates"));
        List<JsonNode> before = snapshot(plan);
        List<Object> items = new ArrayList<>();
        items.add(Map.of("kind", "TASK", "id", plan.tasks().get(0), "endDate", TODAY.plusDays(3).toString()));
        items.add(Map.of("kind", "GOAL", "id", plan.goal(), "endDate", TODAY.plusDays(3).toString()));

        JsonNode refused = call(plan.user(), "/dates", Map.of("items", items));
        assertThat(refused.get("saved").asBoolean()).isFalse();
        assertThat(refused.get("conflicts").get(0).get("parent").get("kind").asString()).isEqualTo("GOAL");
        assertThat(snapshot(plan)).isEqualTo(before);

        JsonNode saved = call(plan.user(), "/dates", dates("TASK", plan.tasks().get(0), TODAY.plusDays(3).toString()));
        assertThat(saved.get("saved").asBoolean()).isTrue();
        assertThat(due(plan, 0)).isEqualTo(TODAY.plusDays(3).toString());
        undo(plan.user(), saved);
        assertThat(snapshot(plan)).isEqualTo(before);
    }

    private static Map<String, Object> move(String kind, long id, Integer days) {
        Map<String, Object> request = new HashMap<>(Map.of("kind", kind, "itemId", id, "withChildren", true,
                "anchorItem", false, "onlyLate", false));
        if (days != null) {
            request.put("days", days);
        }
        return request;
    }

    private static Map<String, Object> dates(String kind, long id, String endDate) {
        return Map.of("items", List.of(Map.of("kind", kind, "id", id, "endDate", endDate)));
    }

    private JsonNode call(String user, String path, Object body) throws Exception {
        return read(send(post("/api/v1/date-moves" + path), user, body).andExpect(status().isOk()));
    }

    private JsonNode undo(String user, JsonNode saved) throws Exception {
        return call(user, "/undo", Map.of("undoToken", saved.get("undoToken").asString()));
    }

    private String end(String user, String path) throws Exception {
        return json(user, path).get("targetDate").asString();
    }

    private String due(Plan plan, int index) throws Exception {
        return json(plan.user(), plan.task(index)).get("dueDate").asString();
    }

    private int delays(long step) {
        return jdbc.queryForObject("select overdue_reschedules from vision_steps where id = ?", Integer.class, step);
    }
}
