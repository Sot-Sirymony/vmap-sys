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

/** V76 Phase 4 (FR-76-43, FR-76-44, FR-76-50, FR-76-52, FR-76-53): what Add plan does, per-item consent, and Undo for 7 days. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class PlanBuilderUndoFlowTests {

    private static final LocalDate TODAY = LocalDate.now();

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    /** FR-76-43, FR-76-44: the check names what the add will create and change, and the add does just that. */
    @Test
    void theCheckSaysWhatWillBeCreatedAndChanged() throws Exception {
        String user = register(email("preview"));
        long dreamId = dream(user);
        long mary = partner(user, "Aunt Mary", "Aunt", "FINANCIAL", "ACTIVE");
        long grant = helper(user, "MONEY", "FUNDING", "Youth grant");
        saveDraft(user, dreamId, List.of(step("s1", "Edit the film", null)));
        JsonNode first = add(user, dreamId);
        long goalId = first.get("goalIds").get(0).asLong();
        long stepId = first.get("stepIds").get(0).asLong();
        send(put("/api/dreams/" + dreamId + "/review-rhythm"), user, rhythm("MON")).andExpect(status().isOk());

        Map<String, Object> task = Map.of("key", "t1", "title", "Cut the sound", "owner", "Me", "priority", "MEDIUM",
                "dueDate", TODAY.plusDays(3).toString());
        Map<String, Object> saved = Map.of("key", "s1", "existingId", stepId, "title", "Edit the film", "priority", "HIGH",
                "makeComplex", true, "tasks", List.of(task));
        Map<String, Object> money = gap("a laptop", "MONEY", true, List.of(Map.of("partnerId", mary), Map.of("helperId", grant),
                Map.of("kind", "COURSE", "name", "Saving basics"), Map.of("kind", "PERSON", "name", "aunt mary"),
                Map.of("kind", "PERSON", "name", "Dara Lim")));
        Map<String, Object> goal = Map.of("key", "g1", "existingId", goalId, "title", "Make a film", "priority", "HIGH",
                "steps", List.of(saved, step("s2", "Show it", null, money)));
        Map<String, Object> content = new HashMap<>(Map.of("goals", List.of(goal), "reviewRhythm", rhythm("FRI")));
        content.put("helpers", List.of(Map.of("key", "h1", "partnerId", mary, "role", "Aunt"), Map.of("key", "h2", "role", "Editor")));
        content.put("risks", List.of(Map.of("key", "r1", "title", "Rain", "linkKey", "newstep:g1", "helperKey", "h2")));
        saveContent(user, dreamId, content).andExpect(status().isOk());

        JsonNode preview = read(check(user, dreamId).andExpect(status().isOk())).get("preview");
        JsonNode creates = preview.get("creates");
        assertThat(names(creates.get("goals"))).isEmpty();
        assertThat(names(creates.get("steps"))).containsExactly("Show it", "Deal with: Rain");
        assertThat(names(creates.get("tasks"))).containsExactly("Cut the sound");
        assertThat(names(creates.get("obstacles"))).containsExactly("a laptop", "Rain");
        assertThat(names(creates.get("helpers"))).containsExactlyInAnyOrder("Aunt Mary", "Youth grant", "Saving basics", "Dara Lim", "Editor");
        assertThat(names(creates.get("contacts"))).containsExactlyInAnyOrder("Dara Lim", "Editor");
        assertThat(names(creates.get("links"))).containsExactly("Aunt Mary");
        assertThat(preview.get("changes")).extracting(change -> change.get("kind").asString()).containsExactly("STEP_COMPLEX", "REVIEWS");
        assertThat(preview.get("changes").get(0).get("itemKey").asString()).isEqualTo("s1");

        JsonNode added = add(user, dreamId);
        assertThat(added.get("stepIds")).hasSize(2);
        assertThat(added.get("obstacleIds")).hasSize(2);
        assertThat(added.get("partnerIds")).hasSize(2);
        assertThat(jdbcTemplate.queryForMap("select related_step_id, related_goal_id from partners where id = ?", mary).values())
                .doesNotContain(stepId);

        // Undo puts back the step's kind and the reviews, and archives the rest.
        undoLast(user, dreamId, null).andExpect(status().isNoContent());
        assertThat(jdbcTemplate.queryForObject("select is_complex from vision_steps where id = ?", Boolean.class, stepId)).isFalse();
        assertThat(jdbcTemplate.queryForObject("select weekly_day from dream_review_rhythms where dream_id = ?", String.class, dreamId))
                .isEqualTo("MON");
        added.get("obstacleIds").forEach(id -> assertThat(archived("obstacles", id.asLong())).isTrue());
        added.get("partnerIds").forEach(id -> assertThat(archived("partners", id.asLong())).isTrue());
        assertThat(archived("partners", mary)).isFalse();
        assertThat(archived("vision_steps", stepId)).isFalse();
        // The plan added before it is now the last one.
        lastAdd(user, dreamId).andExpect(status().isOk()).andExpect(jsonPath("$.goals").value(1)).andExpect(jsonPath("$.steps").value(1));
    }

    /** A partner without a link gets one from an older draft's helper; Undo takes that link off again. */
    @Test
    void undoTakesOffTheLinksItMade() throws Exception {
        String user = register(email("links"));
        long dreamId = dream(user);
        long mary = partner(user, "Aunt Mary", "Aunt", "FINANCIAL", "ACTIVE");
        Map<String, Object> goal = Map.of("key", "g1", "title", "Make a film", "priority", "HIGH", "successCriteria", "Shown to ten people",
                "targetDate", TODAY.plusMonths(3).toString(), "steps", List.of(step("s1", "Edit the film", null)));
        saveContent(user, dreamId, new HashMap<>(Map.of("goals", List.of(goal),
                "helpers", List.of(Map.of("key", "h1", "partnerId", mary, "role", "Aunt", "linkKey", "s1")))));
        long stepId = add(user, dreamId).get("stepIds").get(0).asLong();
        assertThat(jdbcTemplate.queryForObject("select related_step_id from partners where id = ?", Long.class, mary)).isEqualTo(stepId);
        undoLast(user, dreamId, null).andExpect(status().isNoContent());
        Map<String, Object> links = jdbcTemplate.queryForMap("select related_step_id, related_goal_id from partners where id = ?", mary);
        assertThat(links.get("related_step_id")).isNull();
        assertThat(links.get("related_goal_id")).isNull();
    }

    /** AC-76-14, FR-76-52: Undo works for 7 days, once, and only for the owner. */
    @Test
    void undoLastsSevenDaysAndIsTheOwnersOnly() throws Exception {
        String user = register(email("undo"));
        long dreamId = dream(user);
        lastAdd(user, dreamId).andExpect(status().isNoContent());
        undoLast(user, dreamId, null).andExpect(status().isNotFound());
        saveDraft(user, dreamId, List.of(step("s1", "Edit the film", null)));
        long stepId = add(user, dreamId).get("stepIds").get(0).asLong();

        String other = register(email("undo-other"));
        lastAdd(other, dreamId).andExpect(status().isNotFound());
        undoLast(other, dreamId, null).andExpect(status().isNotFound());

        lastAdd(user, dreamId).andExpect(status().isOk()).andExpect(jsonPath("$.steps").value(1))
                .andExpect(jsonPath("$.coachDream").value(false));
        // The dream was the user's own, so it can't go with the plan.
        undoLast(user, dreamId, Map.of("includeDream", true)).andExpect(status().isBadRequest());

        age(dreamId, 8);
        lastAdd(user, dreamId).andExpect(status().isNoContent());
        undoLast(user, dreamId, null).andExpect(status().isNotFound());
        age(dreamId, 6);
        undoLast(user, dreamId, null).andExpect(status().isNoContent());
        assertThat(archived("vision_steps", stepId)).isTrue();
        lastAdd(user, dreamId).andExpect(status().isNoContent());
        undoLast(user, dreamId, null).andExpect(status().isNotFound());
    }

    /** FR-76-52: a change to what was added, or something new under it, keeps the whole plan as it is. */
    @Test
    void nothingIsUndoneOnceThePlanHasChanged() throws Exception {
        String user = register(email("changed"));
        long dreamId = dream(user);
        saveDraft(user, dreamId, List.of(step("s1", "Edit the film", null)));
        JsonNode added = add(user, dreamId);
        long stepId = added.get("stepIds").get(0).asLong();
        send(post("/api/tasks"), user, Map.of("stepId", stepId, "title", "Book a room", "owner", "Me", "priority", "MEDIUM",
                "dueDate", TODAY.plusDays(4).toString(), "status", "NOT_STARTED", "progressPercent", 0)).andExpect(status().isCreated());
        undoLast(user, dreamId, null).andExpect(status().isBadRequest()).andExpect(jsonPath("$.message")
                .value("Some of this plan has changed since. Archive items one by one on the vision map."));
        assertThat(archived("vision_steps", stepId)).isFalse();

        long second = dream(user);
        saveDraft(user, second, List.of(step("s1", "Edit the film", null)));
        long goalId = add(user, second).get("goalIds").get(0).asLong();
        jdbcTemplate.update("update goals set title = 'Another film', updated_at = updated_at + interval '1' minute where id = ?", goalId);
        undoLast(user, second, null).andExpect(status().isBadRequest());
        assertThat(archived("goals", goalId)).isFalse();
    }

    /** FR-76-53: a dream the Dream Coach made for the plan can go with it. */
    @Test
    void aCoachMadeDreamCanGoWithThePlan() throws Exception {
        String user = register(email("coach"));
        long dreamId = dream(user);
        Map<String, Object> goal = Map.of("key", "g1", "title", "Make a film", "priority", "HIGH", "successCriteria", "Shown to ten people",
                "targetDate", TODAY.plusMonths(3).toString(), "steps", List.of(step("s1", "Edit the film", null)));
        saveContent(user, dreamId, new HashMap<>(Map.of("goals", List.of(goal), "coachCreated", true)));
        add(user, dreamId);
        lastAdd(user, dreamId).andExpect(jsonPath("$.coachDream").value(true));
        undoLast(user, dreamId, Map.of("includeDream", true)).andExpect(status().isNoContent());
        assertThat(archived("dreams", dreamId)).isTrue();
    }

    /** FR-76-50: consent is per item; the refusal names the first item still open. */
    @Test
    void eachItemNeedsItsOwnYes() throws Exception {
        String user = register(email("consent"));
        long dreamId = dream(user);
        saveDraft(user, dreamId, List.of(step("s1", "Edit the film", null, gap("a laptop", null, false, List.of())),
                step("s2", "Show the film", null, gap("a room", null, false, List.of()))));
        List<Map<String, Object>> kept = new ArrayList<>();
        for (JsonNode issue : read(check(user, dreamId)).get("issues")) {
            if ("SHOULD".equals(issue.get("level").asString()) && !"s2".equals(issue.get("itemKey").asString())) {
                kept.add(Map.of("rule", issue.get("rule").asString(), "kind", issue.get("kind").asString(),
                        "itemKey", issue.get("itemKey").asString()));
            }
        }
        send(post("/api/ai/plan/drafts/" + dreamId + "/add"), user, Map.of("acceptedItems", kept)).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Fix or keep this before adding: \"Show the film\": "
                        + "This step says what it needs but not what kind of gap it is."));
        kept.add(Map.of("rule", "R-06", "kind", "GAP_NO_KIND", "itemKey", "s2"));
        send(post("/api/ai/plan/drafts/" + dreamId + "/add"), user, Map.of("acceptedItems", kept)).andExpect(status().isCreated());
    }

    // ---------- helpers ----------

    private static Map<String, Object> rhythm(String weeklyDay) {
        return Map.of("daily", false, "weeklyDay", weeklyDay, "quarterly", false);
    }

    private static List<String> names(JsonNode list) {
        List<String> names = new ArrayList<>();
        list.forEach(name -> names.add(name.asString()));
        return names;
    }

    private void age(long dreamId, int days) {
        jdbcTemplate.update("update plan_builder_finished_plans set finished_at = ? where dream_id = ?",
                java.sql.Timestamp.from(java.time.Instant.now().minus(java.time.Duration.ofDays(days))), dreamId);
    }

    private boolean archived(String table, long id) {
        return Boolean.TRUE.equals(jdbcTemplate.queryForObject("select archived from " + table + " where id = ?", Boolean.class, id));
    }

    private ResultActions lastAdd(String user, long dreamId) throws Exception {
        return mockMvc.perform(get("/api/ai/plan/dreams/" + dreamId + "/last-add").header("Authorization", "Bearer " + user));
    }

    private ResultActions undoLast(String user, long dreamId, Map<String, Object> body) throws Exception {
        return send(post("/api/ai/plan/dreams/" + dreamId + "/undo-last-add"), user, body == null ? Map.of() : body);
    }

    private ResultActions check(String user, long dreamId) throws Exception {
        return mockMvc.perform(post("/api/ai/plan/dreams/" + dreamId + "/draft-check?rulesOnly=true").header("Authorization", "Bearer " + user));
    }

    private ResultActions saveContent(String user, long dreamId, Map<String, Object> content) throws Exception {
        return send(put("/api/ai/plan/drafts/" + dreamId), user, Map.of("stage", "REVIEW", "content", content));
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
        return saveContent(user, dreamId, new HashMap<>(Map.of("goals", List.of(goal))));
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
