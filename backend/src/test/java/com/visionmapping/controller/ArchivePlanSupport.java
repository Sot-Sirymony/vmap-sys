package com.visionmapping.controller;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/** V102: a small plan (area, dream, goal, two steps, six tasks) and the calls the archive tests share. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
abstract class ArchivePlanSupport {

    static final LocalDate TODAY = LocalDate.now();
    static final List<String> KINDS = List.of("vision-areas", "dreams", "goals", "steps", "tasks");

    @Autowired
    MockMvc mockMvc;

    @Autowired
    ObjectMapper objectMapper;

    @Autowired
    JdbcTemplate jdbc;

    record Plan(String user, long area, long dream, long goal, List<Long> steps, List<Long> tasks) {

        String areaPath() {
            return "/api/vision-areas/" + area;
        }

        String dreamPath() {
            return "/api/dreams/" + dream;
        }

        String goalPath() {
            return "/api/goals/" + goal;
        }

        String step(int index) {
            return "/api/steps/" + steps.get(index);
        }

        String task(int index) {
            return "/api/tasks/" + tasks.get(index);
        }

        /** Every record, top first. */
        List<String> paths() {
            List<String> paths = new ArrayList<>(List.of(areaPath(), dreamPath(), goalPath()));
            steps.forEach(id -> paths.add("/api/steps/" + id));
            tasks.forEach(id -> paths.add("/api/tasks/" + id));
            return paths;
        }
    }

    /** Tasks 0 to 2 stand under step 0, tasks 3 to 5 under step 1, at different progress. */
    Plan plan(String user) throws Exception {
        long area = id(send(post("/api/vision-areas"), user, Map.of("name", "Work", "priority", "HIGH", "status", "ACTIVE")));
        long dream = dream(user, area, "Lead a team");
        long goal = goal(user, dream);
        List<Long> steps = List.of(step(user, goal, 1), step(user, goal, 2));
        List<Long> tasks = new ArrayList<>();
        for (int index = 0; index < 6; index++) {
            tasks.add(task(user, steps.get(index / 3), "Task " + index, index * 10));
        }
        return new Plan(user, area, dream, goal, steps, tasks);
    }

    long dream(String user, long area, String title) throws Exception {
        Map<String, Object> body = new HashMap<>(Map.of("visionAreaId", area, "title", title, "whyImportant", "Growth",
                "successDefinition", "A team of five", "letterRank", "A", "dreamType", "LONG_TERM", "priority", "HIGH",
                "status", "ACTIVE", "moonshot", false));
        body.put("scheduleMode", "BOTTOM_UP");
        return id(send(post("/api/dreams"), user, body));
    }

    long goal(String user, long dream) throws Exception {
        return id(send(post("/api/goals"), user, Map.of("dreamId", dream, "title", "Hire two people", "description", "d",
                "successCriteria", "s", "priority", "HIGH", "targetDate", TODAY.plusMonths(4).toString(),
                "status", "IN_PROGRESS", "scheduleMode", "BOTTOM_UP")));
    }

    long step(String user, long goal, int sequence) throws Exception {
        return id(send(post("/api/steps"), user, Map.of("owner", "Me", "goalId", goal, "title", "Step " + sequence,
                "description", "d", "sequenceNumber", sequence, "complex", false, "priority", "HIGH",
                "targetDate", TODAY.plusMonths(2).toString(), "status", "IN_PROGRESS")));
    }

    long task(String user, long step, String title, int progress) throws Exception {
        return id(send(post("/api/tasks"), user, Map.of("stepId", step, "title", title, "owner", "Me", "priority", "HIGH",
                "dueDate", TODAY.plusMonths(1).toString(), "status", progress >= 100 ? "COMPLETED" : "IN_PROGRESS",
                "progressPercent", progress)));
    }

    String register(String prefix) throws Exception {
        String content = mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("fullName", "Restore Tester",
                                "email", prefix + "-" + System.nanoTime() + "@example.com", "password", "Steady-Harbor-Lamp-42"))))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(content).get("token").asString();
    }

    void archive(String user, String path) throws Exception {
        mockMvc.perform(delete(path).header("Authorization", "Bearer " + user)).andExpect(status().isNoContent());
    }

    void archive(String user, String path, String reason) throws Exception {
        send(post(path + "/archive"), user, Map.of("reason", reason)).andExpect(status().isNoContent());
    }

    /** The existing call: same address, empty 204 answer. */
    void restore(String user, String path) throws Exception {
        String body = mockMvc.perform(post(path + "/restore").header("Authorization", "Bearer " + user))
                .andExpect(status().isNoContent()).andReturn().getResponse().getContentAsString();
        org.assertj.core.api.Assertions.assertThat(body).isEmpty();
    }

    JsonNode impact(String user, String path) throws Exception {
        return read(mockMvc.perform(get(path + "/restore-impact").header("Authorization", "Bearer " + user))
                .andExpect(status().isOk()));
    }

    JsonNode restoreCall(String user, Map<String, Object> body) throws Exception {
        return read(send(post("/api/v1/archive/restore"), user, body).andExpect(status().isOk()));
    }

    ResultActions undoRestore(String user, JsonNode restored) throws Exception {
        return send(post("/api/v1/archive/undo-restore"), user, Map.of("records", restored.get("records")));
    }

    static Map<String, Object> items(Object... kindsAndIds) {
        List<Map<String, Object>> items = new ArrayList<>();
        for (int index = 0; index < kindsAndIds.length; index += 2) {
            items.add(Map.of("kind", kindsAndIds[index], "id", kindsAndIds[index + 1]));
        }
        return Map.of("items", items);
    }

    /** "G S1 S2 T0 ..." for the records of the plan that are archived. */
    String archived(Plan plan) throws Exception {
        List<String> names = new ArrayList<>(List.of("A", "D", "G", "S1", "S2"));
        for (int index = 0; index < plan.tasks().size(); index++) {
            names.add("T" + index);
        }
        List<String> found = new ArrayList<>();
        List<String> paths = plan.paths();
        for (int index = 0; index < paths.size(); index++) {
            if (json(plan.user(), paths.get(index)).get("archived").asBoolean()) {
                found.add(names.get(index));
            }
        }
        return String.join(" ", found);
    }

    /** Everything the app shows of every record, without the time of the last change. */
    List<JsonNode> snapshot(Plan plan) throws Exception {
        List<JsonNode> all = new ArrayList<>();
        for (String path : plan.paths()) {
            JsonNode node = json(plan.user(), path);
            ((tools.jackson.databind.node.ObjectNode) node).remove("updatedAt");
            all.add(node);
        }
        return all;
    }

    /** Makes the plan's records look as if they were archived before V102. */
    void forgetGroups(Plan plan) throws Exception {
        for (String table : List.of("vision_areas", "dreams", "goals", "vision_steps", "task_items", "partners")) {
            jdbc.update("update " + table + " set archive_group = null where user_id = (select user_id from dreams where id = ?)",
                    plan.dream());
        }
        for (String table : List.of("vision_areas", "dreams")) {
            jdbc.update("update " + table + " set status_before_archive = null where user_id = (select user_id from dreams where id = ?)",
                    plan.dream());
        }
    }

    JsonNode json(String user, String path) throws Exception {
        return read(mockMvc.perform(get(path).header("Authorization", "Bearer " + user)).andExpect(status().isOk()));
    }

    ResultActions send(MockHttpServletRequestBuilder request, String user, Object body) throws Exception {
        return mockMvc.perform(request.header("Authorization", "Bearer " + user)
                .contentType(MediaType.APPLICATION_JSON).content(objectMapper.writeValueAsString(body)));
    }

    JsonNode read(ResultActions result) throws Exception {
        return objectMapper.readTree(result.andReturn().getResponse().getContentAsString());
    }

    private long id(ResultActions created) throws Exception {
        return read(created.andExpect(status().isCreated())).get("id").asLong();
    }
}
