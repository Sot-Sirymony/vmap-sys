package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.DayOfWeek;
import java.time.LocalDate;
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

/** V76 Phase 3 (FR-76-32 to FR-76-38, BR-76-04, NFR-76-05): proposed dates and the weekly load over the API. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class PlanBuilderDatesFlowTests {

    private static final LocalDate TODAY = LocalDate.now();
    private static final LocalDate MONDAY = TODAY.with(DayOfWeek.MONDAY);

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Test
    void datesAreProposedForTheOwnerOnlyAndNothingIsSaved() throws Exception {
        String user = register("dates");
        long dreamId = dream(user, TODAY.plusMonths(6));
        send(post(plan(dreamId, "fill-dates")), user, Map.of()).andExpect(status().isNotFound());
        saveDraft(user, dreamId, goal(TODAY.plusMonths(3), List.of(step("s1", null, 2), step("s2", TODAY.plusMonths(4), 2))));

        JsonNode filled = read(send(post(plan(dreamId, "fill-dates")), user, Map.of()).andExpect(status().isOk()));
        assertThat(filled.get("changes")).hasSize(1);
        assertThat(filled.get("changes").get(0).get("itemKey").asString()).isEqualTo("s1");
        assertThat(filled.get("notFixed")).isEmpty();

        JsonNode fixed = read(send(post(plan(dreamId, "fill-dates")), user, Map.of("mode", "FIX")).andExpect(status().isOk()));
        assertThat(fixed.get("changes")).hasSize(2);
        assertThat(fixed.get("changes").get(1).get("to").asString()).isEqualTo(TODAY.plusMonths(3).toString());
        assertThat(fixed.get("dreamDate").isNull()).isTrue();
        JsonNode draft = read(mockMvc.perform(get("/api/ai/plan/drafts/" + dreamId).header("Authorization", "Bearer " + user)));
        assertThat(draft.at("/content/goals/0/steps/0/targetDate").isNull()).isTrue();

        String other = register("dates-other");
        send(post(plan(dreamId, "fill-dates")), other, Map.of("mode", "FILL")).andExpect(status().isNotFound());
        mockMvc.perform(get(plan(dreamId, "load")).header("Authorization", "Bearer " + other)).andExpect(status().isNotFound());
        send(post(plan(dreamId, "fill-dates")), user, Map.of("mode", "NOW")).andExpect(status().isBadRequest());
    }

    @Test
    void fullWeeksAreShownAndCanBeMadeToFit() throws Exception {
        String user = register("weeks");
        LocalDate friday = MONDAY.plusDays(11);
        long dreamId = dream(user, MONDAY.plusWeeks(5));
        saveDraft(user, dreamId, goal(MONDAY.plusWeeks(4).plusDays(4), List.of(step("s1", friday, 8), step("s2", friday, 8), step("s3", null, 0))));
        send(post(plan(dreamId, "fill-dates")), user, Map.of("mode", "SPREAD")).andExpect(status().isBadRequest());

        send(put("/api/ai/plan/capacity"), user, Map.of("hoursPerWeek", 7)).andExpect(status().isOk());
        JsonNode load = read(mockMvc.perform(get(plan(dreamId, "load")).header("Authorization", "Bearer " + user)).andExpect(status().isOk()));
        assertThat(load.get("weeks").get(0).get("weekStart").asString()).isEqualTo(MONDAY.toString());
        assertThat(load.get("weeks").valueStream().anyMatch(week -> week.get("full").asBoolean())).isTrue();
        assertThat(load.get("noHours").asInt()).isEqualTo(1);
        assertThat(load.get("noDate").asInt()).isEqualTo(1);

        // Advice at Check and add, never a fail (BR-76-07).
        mockMvc.perform(post(plan(dreamId, "draft-check")).param("rulesOnly", "true").header("Authorization", "Bearer " + user))
                .andExpect(jsonPath("$.issues[?(@.kind == 'WEEKS_TOO_FULL')].level").value("INFO"));

        JsonNode spread = read(send(post(plan(dreamId, "fill-dates")), user, Map.of("mode", "SPREAD")).andExpect(status().isOk()));
        assertThat(spread.get("changes")).isNotEmpty();
        assertThat(spread.get("notFixed")).isEmpty();
        JsonNode more = read(send(post(plan(dreamId, "fill-dates")), user, Map.of("mode", "MORE_TIME")).andExpect(status().isOk()));
        assertThat(LocalDate.parse(more.get("dreamDate").asString())).isAfter(MONDAY.plusWeeks(5));

        send(put("/api/ai/plan/capacity"), user, Map.of("hoursPerWeek", 0.5)).andExpect(status().isOk());
        send(post(plan(dreamId, "fill-dates")), user, Map.of("mode", "SPREAD"))
                .andExpect(jsonPath("$.notFixed[0].itemType").value("PLAN"));
        jdbcTemplate.update("update dreams set schedule_mode = 'TOP_DOWN_FIXED' where id = ?", dreamId);
        send(post(plan(dreamId, "fill-dates")), user, Map.of("mode", "MORE_TIME"))
                .andExpect(jsonPath("$.dreamDate").isEmpty())
                .andExpect(jsonPath("$.notFixed[0].reason").value("Your dream's date is a fixed deadline, so it can't move."));
        jdbcTemplate.update("update dreams set schedule_mode = 'BOTTOM_UP', target_date = null where id = ?", dreamId);
        send(post(plan(dreamId, "fill-dates")), user, Map.of("mode", "MORE_TIME"))
                .andExpect(jsonPath("$.notFixed[0].reason").value("Your dream has no target date from today on yet. Choose one first."));
    }

    /** D-76-6: saved work opens on its start date, or when the step it waits for is due; tasks stand for their step. */
    @Test
    void savedWorkCountsFromItsStart() throws Exception {
        String user = register("saved");
        long dreamId = dream(user, MONDAY.plusWeeks(6));
        long goalId = read(send(post("/api/goals"), user, Map.of("dreamId", dreamId, "title", "Save", "targetDate", MONDAY.plusWeeks(6).toString(),
                "successCriteria", "Saved", "priority", "HIGH", "status", "IN_PROGRESS", "scheduleMode", "BOTTOM_UP")).andExpect(status().isCreated()))
                .get("id").asLong();
        long first = savedStep(user, goalId, "First", MONDAY.plusWeeks(2).plusDays(4), 12);
        jdbcTemplate.update("update vision_steps set start_date = ? where id = ?", MONDAY, first);
        long second = savedStep(user, goalId, "Second", MONDAY.plusWeeks(4).plusDays(4), 6);
        jdbcTemplate.update("update vision_steps set starts_after_step_id = ? where id = ?", first, second);
        long third = savedStep(user, goalId, "Third", MONDAY.plusWeeks(3), 5);

        JsonNode planned = read(mockMvc.perform(get("/api/ai/plan/capacity").header("Authorization", "Bearer " + user))).get("planned");
        assertThat(planned.get(0).get("hours").asDouble()).isBetween(4.0, 9.0);

        // The third step gets a task in the draft, so its own hours no longer count.
        Map<String, Object> task = Map.of("key", "t1", "title", "Ask", "owner", "Me", "priority", "LOW", "dueDate", MONDAY.plusWeeks(3).toString());
        saveDraft(user, dreamId, Map.of("key", "g1", "existingId", goalId, "title", "Save", "steps",
                List.of(Map.of("key", "e3", "existingId", third, "title", "Third", "tasks", List.of(task)))));
        JsonNode load = read(mockMvc.perform(get(plan(dreamId, "load")).header("Authorization", "Bearer " + user)));
        double saved = load.get("weeks").valueStream().mapToDouble(week -> week.get("saved").asDouble()).sum();
        assertThat(saved).isBetween(17.5, 18.5);
    }

    private long savedStep(String user, long goalId, String title, LocalDate due, int hours) throws Exception {
        return read(send(post("/api/steps"), user, Map.of("goalId", goalId, "title", title, "owner", "Me", "priority", "LOW", "targetDate",
                due.toString(), "status", "NOT_STARTED", "sequenceNumber", 1, "complex", false, "estimatedHours", hours))
                .andExpect(status().isCreated())).get("id").asLong();
    }

    private static String plan(long dreamId, String action) {
        return "/api/ai/plan/dreams/" + dreamId + "/" + action;
    }

    private static Map<String, Object> step(String key, LocalDate date, int hours) {
        Map<String, Object> step = new HashMap<>(Map.of("key", key, "title", "Step " + key, "owner", "Me", "priority", "MEDIUM", "tasks", List.of()));
        step.put("targetDate", date == null ? null : date.toString());
        step.put("estimatedHours", hours == 0 ? null : hours);
        return step;
    }

    private static Map<String, Object> goal(LocalDate date, List<Map<String, Object>> steps) {
        return Map.of("key", "g1", "title", "Save a deposit", "priority", "HIGH", "targetDate", date.toString(), "successCriteria", "Saved",
                "steps", steps);
    }

    private void saveDraft(String user, long dreamId, Map<String, Object> goal) throws Exception {
        send(put("/api/ai/plan/drafts/" + dreamId), user, Map.of("stage", "WHEN", "content", Map.of("goals", List.of(goal))))
                .andExpect(status().isOk());
    }

    private long dream(String token, LocalDate date) throws Exception {
        long areaId = read(send(post("/api/vision-areas"), token, Map.of("name", "Home", "priority", "HIGH", "status", "ACTIVE")))
                .get("id").asLong();
        Map<String, Object> body = new HashMap<>(Map.of("visionAreaId", areaId, "title", "Own a home", "whyImportant", "Family",
                "successDefinition", "Keys in hand", "letterRank", "A", "dreamType", "LONG_TERM", "priority", "MEDIUM",
                "status", "ACTIVE", "moonshot", false));
        body.put("scheduleMode", "BOTTOM_UP");
        body.put("targetDate", date.toString());
        return read(send(post("/api/dreams"), token, body).andExpect(status().isCreated())).get("id").asLong();
    }

    private String register(String prefix) throws Exception {
        String email = prefix + "-" + System.nanoTime() + "@example.com";
        String content = mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("fullName", "Gap Tester", "email", email, "password", "Steady-Harbor-Lamp-42"))))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(content).get("token").asString();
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
