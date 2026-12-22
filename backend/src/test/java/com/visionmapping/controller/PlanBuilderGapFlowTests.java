package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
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

/** V76 Phase 1 (FR-76-03, FR-76-12, FR-76-13, NFR-76-03, NFR-76-05): gaps on steps become obstacles with their helpers. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class PlanBuilderGapFlowTests {

    private static final LocalDate TODAY = LocalDate.now();

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    /** AC-76-04, and Undo: what the add made is archived, what was there before is not. */
    @Test
    void aGapBecomesAnObstacleWithItsHelpersAndUndoArchivesWhatWasMade() throws Exception {
        String user = register(email("gap"));
        long dreamId = dream(user);
        long mary = partner(user, "Aunt Mary", "Aunt", "FINANCIAL", "ACTIVE");
        long grant = helper(user, "MONEY", "FUNDING", "Youth grant");
        Map<String, Object> money = gap("a laptop for editing", "MONEY", true, List.of(Map.of("partnerId", mary, "name", "Aunt Mary"),
                Map.of("helperId", grant, "name", "Youth grant"), Map.of("kind", "COURSE", "name", "Saving basics",
                        "url", "https://example.com/saving", "why", "How to save"), Map.of("partnerId", mary, "name", "Aunt Mary")));
        Map<String, Object> skill = gap("cutting video", "SKILL", false,
                List.of(Map.of("kind", "PERSON", "name", "Dara Lim", "role", "Video trainer")));
        Map<String, Object> suggested = gap("a mentor", "PARTNER", false, List.of());
        suggested.put("requestId", 999999);
        // The same new person on a second step is made once.
        Map<String, Object> again = gap("a second look", "SKILL", false, List.of(Map.of("kind", "PERSON", "name", "dara lim")));
        saveDraft(user, dreamId, List.of(step("s1", "Edit the film", "s2", money, skill, suggested), step("s2", "Shoot it", null, again)))
                .andExpect(status().isOk());

        JsonNode added = add(user, dreamId);
        assertThat(added.get("obstacleIds")).hasSize(3);
        assertThat(added.get("partnerIds")).hasSize(1);
        // Aunt Mary's Helper, the course, and Dara's Helper.
        assertThat(added.get("helperIds")).hasSize(3);
        long stepId = added.get("stepIds").get(0).asLong();
        mockMvc.perform(get("/api/obstacles/" + added.get("obstacleIds").get(0).asLong()).header("Authorization", "Bearer " + user))
                .andExpect(jsonPath("$.title").value("a laptop for editing"))
                .andExpect(jsonPath("$.obstacleType").value("MONEY"))
                .andExpect(jsonPath("$.severity").value("HIGH"))
                .andExpect(jsonPath("$.status").value("OPEN"))
                .andExpect(jsonPath("$.relatedStepId").value(stepId))
                .andExpect(jsonPath("$.helpers.length()").value(3))
                .andExpect(jsonPath("$.helpers[?(@.partnerId == " + mary + ")].helpStatus").value("TO_ASK"))
                .andExpect(jsonPath("$.helpers[?(@.name == 'Saving basics')].kind").value("COURSE"));
        mockMvc.perform(get("/api/obstacles/" + added.get("obstacleIds").get(1).asLong()).header("Authorization", "Bearer " + user))
                .andExpect(jsonPath("$.severity").value("MEDIUM"));
        // The step keeps its first gap, and starts after a step that comes later in the list (FR-76-03).
        Map<String, Object> saved = jdbcTemplate.queryForMap("select gap_kind, resources, starts_after_step_id from vision_steps where id = ?", stepId);
        assertThat(saved.get("gap_kind")).isEqualTo("MONEY");
        assertThat(saved.get("resources")).isEqualTo("a laptop for editing");
        assertThat(((Number) saved.get("starts_after_step_id")).longValue()).isEqualTo(added.get("stepIds").get(1).asLong());
        long dara = added.get("partnerIds").get(0).asLong();
        mockMvc.perform(get("/api/partners/" + dara).header("Authorization", "Bearer " + user))
                .andExpect(jsonPath("$.name").value("Dara Lim"))
                .andExpect(jsonPath("$.role").value("Video trainer"))
                .andExpect(jsonPath("$.supportType").value("TECHNICAL"))
                .andExpect(jsonPath("$.status").value("TO_CONTACT"));
        assertThat(jdbcTemplate.queryForObject("select count(*) from helpers where partner_id = ?", Integer.class, dara)).isEqualTo(1);
        // Aunt Mary herself is unchanged.
        mockMvc.perform(get("/api/partners/" + mary).header("Authorization", "Bearer " + user))
                .andExpect(jsonPath("$.relatedStepId").doesNotExist()).andExpect(jsonPath("$.status").value("ACTIVE"));

        send(post("/api/ai/plan/undo"), user, undoOf(added)).andExpect(status().isNoContent());
        assertThat(jdbcTemplate.queryForObject("select count(*) from obstacles o join vision_steps s on o.related_step_id = s.id "
                + "where s.id = ? and o.archived = false", Integer.class, stepId)).isZero();
        assertThat(archived("partners", dara)).isTrue();
        added.get("helperIds").forEach(id -> assertThat(archived("helpers", id.asLong())).isTrue());
        assertThat(archived("partners", mary)).isFalse();
        assertThat(archived("helpers", grant)).isFalse();

        // Adding again after Undo reuses Aunt Mary's one Helper (NFR-76-03).
        saveDraft(user, dreamId, List.of(step("s1", "Edit the film", null, gap("a laptop", "MONEY", true, List.of(Map.of("partnerId", mary))))))
                .andExpect(status().isOk());
        assertThat(add(user, dreamId).get("helperIds")).hasSize(1);
        assertThat(jdbcTemplate.queryForObject("select count(*) from helpers where partner_id = ?", Integer.class, mary)).isEqualTo(1);
    }

    /** A gap may be the only new thing: on a step already in the plan, which itself is not changed. */
    @Test
    void aGapCanGoOnASavedStepAndANewStepCanStartAfterOne() throws Exception {
        String user = register(email("gap-saved"));
        long dreamId = dream(user);
        saveDraft(user, dreamId, List.of(step("s1", "Edit the film", null))).andExpect(status().isOk());
        JsonNode first = add(user, dreamId);
        long goalId = first.get("goalIds").get(0).asLong();
        long stepId = first.get("stepIds").get(0).asLong();

        Map<String, Object> saved = new HashMap<>(Map.of("key", "s1", "existingId", stepId, "title", "Edit the film", "priority", "HIGH",
                "tasks", List.of(), "gaps", List.of(gap("quiet evenings", null, false, List.of()))));
        Map<String, Object> goal = new HashMap<>(Map.of("key", "g1", "existingId", goalId, "title", "Make a film", "priority", "HIGH",
                "steps", List.of(saved, step("s2", "Show it", "saved:" + stepId))));
        send(put("/api/ai/plan/drafts/" + dreamId), user, Map.of("stage", "REVIEW", "content", Map.of("goals", List.of(goal))))
                .andExpect(status().isOk());
        JsonNode added = add(user, dreamId);
        mockMvc.perform(get("/api/obstacles/" + added.get("obstacleIds").get(0).asLong()).header("Authorization", "Bearer " + user))
                .andExpect(jsonPath("$.obstacleType").value("OTHER")).andExpect(jsonPath("$.relatedStepId").value(stepId));
        assertThat(jdbcTemplate.queryForObject("select resources from vision_steps where id = ?", String.class, stepId)).isNull();
        assertThat(jdbcTemplate.queryForObject("select starts_after_step_id from vision_steps where id = ?", Long.class,
                added.get("stepIds").get(0).asLong())).isEqualTo(stepId);
    }

    /** NFR-76-05: another user's partner, helper or step answers 404 and nothing is saved; links are http or https only. */
    @Test
    void aGapLinksOnlyTheUsersOwnPartnersAndHelpersAndSafeLinks() throws Exception {
        String user = register(email("gap-own"));
        long dreamId = dream(user);
        String other = register(email("gap-other"));
        long theirPartner = partner(other, "Not yours", "Adviser", "ADVISOR", "ACTIVE");
        long theirHelper = helper(other, "MONEY", "FUNDING", "Their grant");
        for (Map<String, Object> helper : List.<Map<String, Object>>of(Map.of("partnerId", theirPartner), Map.of("helperId", theirHelper))) {
            saveDraft(user, dreamId, List.of(step("s1", "Edit", null, gap("a laptop", "MONEY", true, List.of(helper))))).andExpect(status().isOk());
            addRequest(user, dreamId).andExpect(status().isNotFound());
        }
        assertThat(jdbcTemplate.queryForObject("select count(*) from goals where dream_id = ?", Integer.class, dreamId)).isZero();
        assertThat(jdbcTemplate.queryForObject("select count(*) from helpers where partner_id = ?", Integer.class, theirPartner)).isZero();

        saveDraft(user, dreamId, List.of(step("s1", "Edit", null, gap("a laptop", "MONEY", true,
                List.of(Map.of("kind", "TOOL", "name", "Site", "url", "javascript:alert(1)")))))).andExpect(status().isBadRequest());
        saveDraft(user, dreamId, List.of(step("s1", "Edit", null, gap("a laptop", "MONEY", true, List.of(Map.of("kind", "TOOL"))))))
                .andExpect(status().isOk());
        addRequest(user, dreamId).andExpect(status().isBadRequest()).andExpect(jsonPath("$.message").value("Fix this before saving: \"Edit\": A new helper needs a name or a role."));
        send(post("/api/ai/plan/undo"), user, Map.of("helperIds", List.of(theirHelper))).andExpect(status().isNotFound());
        assertThat(archived("helpers", theirHelper)).isFalse();
    }

    /** AC-76-08, FR-76-25: a task that can't start yet is added as Blocked with an Open obstacle on it; Undo archives both. */
    @Test
    void aTaskThatCannotStartYetIsBlockedWithAnObstacleOnTheTask() throws Exception {
        String user = register(email("task-gap"));
        long dreamId = dream(user);
        long mary = partner(user, "Aunt Mary", "Aunt", "FINANCIAL", "ACTIVE");
        Map<String, Object> waiting = task("Book the room", 1);
        waiting.put("gap", gap("the key from the office", "PARTNER", true, List.of(Map.of("partnerId", mary, "name", "Aunt Mary"))));
        waiting.put("reason", "A room is needed first");
        // A draft saved before V76 has only a status and a reason.
        Map<String, Object> old = task("Print the posters", 2);
        old.put("status", "BLOCKED");
        old.put("blockerReason", "p".repeat(300));
        Map<String, Object> complex = step("s1", "Show it", null);
        complex.put("complex", true);
        complex.put("coverAnswer", "NOT_YET");
        complex.put("tasks", List.of(waiting, task("Invite people", 3), old));
        saveDraft(user, dreamId, List.of(complex)).andExpect(status().isOk());

        JsonNode added = add(user, dreamId);
        assertThat(added.get("obstacleIds")).hasSize(2);
        long taskId = added.get("taskIds").get(0).asLong();
        mockMvc.perform(get("/api/tasks/" + taskId).header("Authorization", "Bearer " + user))
                .andExpect(jsonPath("$.status").value("BLOCKED")).andExpect(jsonPath("$.sortOrder").value(0))
                .andExpect(jsonPath("$.blockerReason").value("the key from the office"));
        mockMvc.perform(get("/api/obstacles/" + added.get("obstacleIds").get(0).asLong()).header("Authorization", "Bearer " + user))
                .andExpect(jsonPath("$.status").value("OPEN")).andExpect(jsonPath("$.relatedTaskId").value(taskId))
                .andExpect(jsonPath("$.obstacleType").value("PARTNER")).andExpect(jsonPath("$.helpers.length()").value(1));
        mockMvc.perform(get("/api/tasks/" + added.get("taskIds").get(1).asLong()).header("Authorization", "Bearer " + user))
                .andExpect(jsonPath("$.status").value("NOT_STARTED")).andExpect(jsonPath("$.sortOrder").value(1));
        mockMvc.perform(get("/api/obstacles/" + added.get("obstacleIds").get(1).asLong()).header("Authorization", "Bearer " + user))
                .andExpect(jsonPath("$.title").value("p".repeat(220))).andExpect(jsonPath("$.obstacleType").value("OTHER"));

        send(post("/api/ai/plan/undo"), user, undoOf(added)).andExpect(status().isNoContent());
        added.get("taskIds").forEach(id -> assertThat(archived("task_items", id.asLong())).isTrue());
        added.get("obstacleIds").forEach(id -> assertThat(archived("obstacles", id.asLong())).isTrue());
    }

    /** AC-76-05 (D-76-5): tasks on a saved simple step make it complex on Add plan and nothing else; Undo makes it simple again. */
    @Test
    void tasksOnASavedStepMakeItComplexAndFollowTheTasksThatAreThere() throws Exception {
        String user = register(email("complex"));
        long dreamId = dream(user);
        saveDraft(user, dreamId, List.of(step("s1", "Edit the film", null), step("s2", "Show it", null))).andExpect(status().isOk());
        JsonNode first = add(user, dreamId);
        long goalId = first.get("goalIds").get(0).asLong();
        long stepId = first.get("stepIds").get(0).asLong();
        long untouched = first.get("stepIds").get(1).asLong();
        // One saved task is archived: its place is not given out again (FR-76-28).
        for (String title : List.of("First cut", "Old idea")) {
            send(post("/api/tasks"), user, Map.of("stepId", stepId, "title", title, "owner", "Me", "priority", "LOW", "status", "NOT_STARTED",
                    "dueDate", TODAY.plusDays(3).toString(), "progressPercent", 0)).andExpect(status().isCreated());
        }
        jdbcTemplate.update("update task_items set archived = true where step_id = ? and title = 'First cut'", stepId);

        saveSavedSteps(user, dreamId, goalId, List.of(savedStep("s1", stepId, List.of(task("Pick the music", 1))), savedStep("s2", untouched, List.of())));
        JsonNode added = add(user, dreamId);
        assertThat(added.get("complexStepIds")).hasSize(1);
        assertThat(isComplex(stepId)).isTrue();
        assertThat(isComplex(untouched)).isFalse();
        assertThat(jdbcTemplate.queryForObject("select sort_order from task_items where id = ?", Integer.class, added.get("taskIds").get(0).asLong()))
                .isEqualTo(2);

        send(post("/api/ai/plan/undo"), user, undoOf(added)).andExpect(status().isNoContent());
        assertThat(isComplex(stepId)).isFalse();
        // Another user's step can't be changed through Undo.
        send(post("/api/ai/plan/undo"), register(email("complex-other")), Map.of("complexStepIds", List.of(stepId))).andExpect(status().isNotFound());
    }

    // ---------- helpers ----------

    private boolean isComplex(long stepId) {
        return Boolean.TRUE.equals(jdbcTemplate.queryForObject("select is_complex from vision_steps where id = ?", Boolean.class, stepId));
    }

    private static Map<String, Object> task(String title, int days) {
        return new HashMap<>(Map.of("key", "t-" + title, "title", title, "owner", "Me", "priority", "MEDIUM",
                "dueDate", TODAY.plusDays(days).toString()));
    }

    private static Map<String, Object> savedStep(String key, long id, List<Map<String, Object>> tasks) {
        return Map.of("key", key, "existingId", id, "title", "A saved step", "priority", "HIGH", "makeComplex", true, "tasks", tasks);
    }

    private void saveSavedSteps(String user, long dreamId, long goalId, List<Map<String, Object>> steps) throws Exception {
        Map<String, Object> goal = Map.of("key", "g1", "existingId", goalId, "title", "Make a film", "priority", "HIGH", "steps", steps);
        send(put("/api/ai/plan/drafts/" + dreamId), user, Map.of("stage", "TASKS", "content", Map.of("goals", List.of(goal))))
                .andExpect(status().isOk());
    }

    private boolean archived(String table, long id) {
        return Boolean.TRUE.equals(jdbcTemplate.queryForObject("select archived from " + table + " where id = ?", Boolean.class, id));
    }

    private static Map<String, Object> undoOf(JsonNode added) {
        Map<String, Object> body = new HashMap<>();
        for (String field : List.of("goalIds", "stepIds", "taskIds", "partnerIds", "obstacleIds", "helperIds", "complexStepIds")) {
            List<Long> ids = new ArrayList<>();
            added.get(field).forEach(id -> ids.add(id.asLong()));
            body.put(field, ids);
        }
        return body;
    }

    private static Map<String, Object> gap(String note, String kind, boolean couldStop, List<Map<String, Object>> helpers) {
        Map<String, Object> gap = new HashMap<>(Map.of("key", "p-" + note, "note", note, "couldStop", couldStop, "helpers", helpers));
        gap.put("kind", kind);
        return gap;
    }

    private static Map<String, Object> step(String key, String title, String after, Object... gaps) {
        Map<String, Object> step = new HashMap<>(Map.of("key", key, "title", title, "owner", "Me", "priority", "HIGH", "complex", false,
                "targetDate", TODAY.plusWeeks(2).toString(), "tasks", List.of(), "gaps", List.of(gaps)));
        step.put("startsAfterKey", after);
        return step;
    }

    private ResultActions saveDraft(String user, long dreamId, List<Map<String, Object>> steps) throws Exception {
        Map<String, Object> goal = Map.of("key", "g1", "title", "Make a film", "priority", "HIGH", "successCriteria", "Shown to ten people",
                "targetDate", TODAY.plusMonths(3).toString(), "steps", steps);
        return send(put("/api/ai/plan/drafts/" + dreamId), user, Map.of("stage", "REVIEW", "content", Map.of("goals", List.of(goal))));
    }

    private ResultActions addRequest(String user, long dreamId) throws Exception {
        return mockMvc.perform(post("/api/ai/plan/drafts/" + dreamId + "/add").header("Authorization", "Bearer " + user)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"acceptedShould\":[\"R-02\",\"R-05\",\"R-06\",\"R-07\"]}"));
    }

    private JsonNode add(String user, long dreamId) throws Exception {
        return read(addRequest(user, dreamId).andExpect(status().isCreated()));
    }

    private long helper(String token, String category, String kind, String name) throws Exception {
        return read(send(post("/api/helpers"), token, Map.of("category", category, "kind", kind, "name", name))
                .andExpect(status().isCreated())).get("id").asLong();
    }

    private long partner(String token, String name, String role, String supportType, String partnerStatus) throws Exception {
        return read(send(post("/api/partners"), token, Map.of("name", name, "role", role, "supportType", supportType,
                "status", partnerStatus, "email", "hidden@example.com")).andExpect(status().isCreated())).get("id").asLong();
    }

    private long dream(String token) throws Exception {
        long areaId = read(send(post("/api/vision-areas"), token, Map.of("name", "Home", "priority", "HIGH", "status", "ACTIVE")))
                .get("id").asLong();
        Map<String, Object> body = new HashMap<>(Map.of("visionAreaId", areaId, "title", "Own a home", "whyImportant", "Family",
                "successDefinition", "Keys in hand", "letterRank", "A", "dreamType", "LONG_TERM", "priority", "MEDIUM",
                "status", "ACTIVE", "moonshot", false));
        body.put("scheduleMode", "BOTTOM_UP");
        return read(send(post("/api/dreams"), token, body).andExpect(status().isCreated())).get("id").asLong();
    }

    private String register(String email) throws Exception {
        String content = mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("fullName", "Gap Tester", "email", email, "password", "Steady-Harbor-Lamp-42"))))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(content).get("token").asString();
    }

    private static String email(String prefix) {
        return prefix + "-" + System.nanoTime() + "@example.com";
    }

    private ResultActions send(MockHttpServletRequestBuilder request, String token, Object body) throws Exception {
        return mockMvc.perform(request.header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(body)));
    }

    private JsonNode read(ResultActions result) throws Exception {
        return objectMapper.readTree(result.andReturn().getResponse().getContentAsString());
    }
}
