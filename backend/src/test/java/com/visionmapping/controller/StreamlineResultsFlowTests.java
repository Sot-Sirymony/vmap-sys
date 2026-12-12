package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.visionmapping.service.StreamlineResults;
import java.sql.Timestamp;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/**
 * V45 (BRD 45): where reviews start, named owners, the 1-in-10 add-back hint,
 * no repeat rule outside a review, the 90-day result, the user's results, the
 * coach's read-only results and the counts-only report.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class StreamlineResultsFlowTests {

    private static final String PASSWORD = "Steady-Harbor-Lamp-42";
    private static final String GOAL_TITLE = "Save a deposit";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private StreamlineResults results;

    private record Plan(String token, String email, long goalId, List<Long> stepIds, List<Long> taskIds) {
    }

    // ---------- FR-45-01: origin ----------

    @Test
    void ac45_03_aReviewKeepsWhereItWasStartedFromAndTheRuleOnlyForARuleCard() throws Exception {
        Plan plan = plan();
        JsonNode fromRule = read(send(post("/api/streamline-reviews"), plan.token(),
                Map.of("goalId", plan.goalId(), "origin", "RULE", "originRule", "MANY_STEPS")).andExpect(status().isCreated()));
        assertThat(fromRule.get("origin").asText()).isEqualTo("RULE");
        assertThat(jdbc.queryForObject("select origin_rule from streamline_reviews where id = ?", String.class,
                fromRule.get("id").asLong())).isEqualTo("MANY_STEPS");

        JsonNode fromNudge = read(send(post("/api/streamline-reviews"), plan.token(),
                Map.of("stepId", plan.stepIds().get(0), "origin", "NUDGE", "originRule", "MANY_TASKS")).andExpect(status().isCreated()));
        assertThat(fromNudge.get("origin").asText()).isEqualTo("NUDGE");
        assertThat(jdbc.queryForObject("select origin_rule from streamline_reviews where id = ?", String.class,
                fromNudge.get("id").asLong())).isNull();

        // Left out: OTHER, for example a call from outside the app.
        JsonNode unnamed = read(send(post("/api/streamline-reviews"), plan.token(), Map.of("stepId", plan.stepIds().get(1)))
                .andExpect(status().isCreated()));
        assertThat(unnamed.get("origin").asText()).isEqualTo("OTHER");

        JsonNode list = read(mockMvc.perform(get("/api/streamline-reviews").header("Authorization", "Bearer " + plan.token())));
        List<String> origins = new ArrayList<>();
        list.forEach(review -> origins.add(review.get("origin").asText()));
        assertThat(origins).containsExactlyInAnyOrder("RULE", "NUDGE", "OTHER");
    }

    // ---------- BR-45-03, FR-45-06 to FR-45-08: named owners ----------

    @Test
    void ac45_06_aRoleOwnerIsUnnamedUntilANameIsTypedAndYourselfIsNeverUnnamed() throws Exception {
        Plan plan = plan();
        JsonNode review = start(plan);
        long reviewId = review.get("id").asLong();
        long item = review.get("items").get(0).get("id").asLong();
        String path = "/api/streamline-reviews/" + reviewId + "/items/" + item;

        JsonNode marked = itemOf(send(put(path), plan.token(), Map.of("requirementSource", "ORGANISATION",
                "requirementOwner", "Funding body", "ownerUnnamed", true)).andExpect(status().isOk()), item);
        assertThat(marked.get("ownerUnnamed").asBoolean()).isTrue();

        // Typing a name clears it.
        JsonNode named = itemOf(send(put(path), plan.token(), Map.of("requirementOwner", "Dara Sok")).andExpect(status().isOk()), item);
        assertThat(named.get("ownerUnnamed").asBoolean()).isFalse();

        // Yourself needs no named person.
        send(put(path), plan.token(), Map.of("ownerUnnamed", true)).andExpect(status().isOk());
        JsonNode self = itemOf(send(put(path), plan.token(), Map.of("requirementSource", "SELF")).andExpect(status().isOk()), item);
        assertThat(self.get("ownerUnnamed").asBoolean()).isFalse();

        // Bulk marking can say it too.
        JsonNode bulk = read(send(put("/api/streamline-reviews/" + reviewId + "/items/bulk"), plan.token(), Map.of(
                "itemIds", List.of(item), "requirementSource", "MENTOR", "requirementOwner", "Mentor", "ownerUnnamed", true))
                .andExpect(status().isOk()));
        assertThat(find(bulk.get("items"), item).get("ownerUnnamed").asBoolean()).isTrue();
    }

    @Test
    void ac45_07_anAiDraftAppliedInABatchIsUnnamedAndUndoPutsTheOldAnswerBack() throws Exception {
        Plan plan = plan();
        JsonNode review = start(plan);
        long reviewId = review.get("id").asLong();
        long item = review.get("items").get(0).get("id").asLong();
        JsonNode batch = read(send(post("/api/streamline-reviews/" + reviewId + "/apply-batch"), plan.token(), Map.of("stage", 1,
                "actions", List.of(Map.of("type", "UPDATE", "itemId", item, "update", Map.of("requirementSource", "ORGANISATION",
                        "requirementOwner", "Funding body", "ownerUnnamed", true, "verdict", "NEEDED")))))
                .andExpect(status().isOk()));
        assertThat(find(batch.get("review").get("items"), item).get("ownerUnnamed").asBoolean()).isTrue();

        JsonNode undone = read(send(post("/api/streamline-reviews/" + reviewId + "/batches/" + batch.get("batchId").asLong() + "/undo"),
                plan.token(), Map.of()).andExpect(status().isOk()));
        JsonNode back = find(undone.get("review").get("items"), item);
        assertThat(back.get("ownerUnnamed").asBoolean()).isFalse();
        assertThat(back.get("requirementSource").isNull()).isTrue();
    }

    // ---------- BR-45-06, FR-45-10: automation only in stage 5 ----------

    @Test
    void ac45_10_aRepeatRuleCannotBeCreatedOutsideAReview() throws Exception {
        Plan plan = plan();
        send(post("/api/v1/task-repeat-rules"), plan.token(), Map.of("taskId", plan.taskIds().get(0), "cadence", "WEEKLY"))
                .andExpect(status().isMethodNotAllowed());
        assertThat(jdbc.queryForObject("select count(*) from task_repeat_rules r join task_items t on t.id = r.source_task_id"
                + " where t.id = ?", Integer.class, plan.taskIds().get(0))).isZero();
    }

    // ---------- FR-45-09, FR-45-02, FR-45-03: hint, 90-day result, my results ----------

    @Test
    void ac45_01_aCompletedReviewShowsTheHintAndItsResultIsFixedOnceAfter90Days() throws Exception {
        Plan plan = plan();
        long reviewId = completedReviewCuttingOneTask(plan);
        JsonNode summary = read(mockMvc.perform(get("/api/streamline-reviews/" + reviewId + "/summary")
                .header("Authorization", "Bearer " + plan.token())));
        // 1 cut and 0 brought back: 0 x 10 < 1.
        assertThat(summary.get("addBackHint").asBoolean()).isTrue();

        JsonNode early = myResults(plan);
        assertThat(early.get("completed").asInt()).isEqualTo(1);
        assertThat(early.get("pending").asInt()).isEqualTo(1);
        assertThat(early.get("cut").asLong()).isEqualTo(1);
        assertThat(early.get("netRemoved").asLong()).isEqualTo(1);
        assertThat(results.dueReviewIds()).doesNotContain(reviewId);

        jdbc.update("update streamline_reviews set completed_at = ? where id = ?",
                Timestamp.from(Instant.now().minus(Duration.ofDays(91))), reviewId);
        assertThat(results.dueReviewIds()).contains(reviewId);
        results.snapshot(reviewId);
        results.snapshot(reviewId);
        assertThat(jdbc.queryForObject("select count(*) from streamline_review_results where review_id = ?", Integer.class, reviewId))
                .isEqualTo(1);
        assertThat(results.dueReviewIds()).doesNotContain(reviewId);

        JsonNode later = myResults(plan);
        assertThat(later.get("withResult").asInt()).isEqualTo(1);
        assertThat(later.get("pending").asInt()).isZero();
        assertThat(later.get("cut").asLong()).isEqualTo(1);
        // AC-45-02: no tasks finished since, so it cannot say faster or slower.
        assertThat(later.get("noData").asInt()).isEqualTo(1);
        assertThat(later.get("faster").asInt()).isZero();
    }

    // ---------- FR-45-04: the coach ----------

    @Test
    void aCoachReadsAParticipantsResultsAndAStrangerCannot() throws Exception {
        String adminEmail = "streamline-results-admin-" + UUID.randomUUID() + "@example.com";
        String admin = register(adminEmail);
        jdbc.update("update app_users set role = 'ADMIN' where email = ?", adminEmail);
        String coachEmail = "streamline-results-coach-" + UUID.randomUUID() + "@example.com";
        String coach = register(coachEmail);
        String joinCode = read(send(post("/api/admin/cohorts"), admin, Map.of("name", "Results cohort", "coachEmail", coachEmail))
                .andExpect(status().isCreated())).get("joinCode").asText();
        String participantEmail = "streamline-results-member-" + UUID.randomUUID() + "@example.com";
        Plan plan = planFor(register(participantEmail, joinCode), participantEmail);
        completedReviewCuttingOneTask(plan);
        long participant = jdbc.queryForObject("select id from app_users where email = ?", Long.class, participantEmail);

        JsonNode seen = read(mockMvc.perform(get("/api/coach/participants/" + participant + "/streamline-results")
                .header("Authorization", "Bearer " + coach)).andExpect(status().isOk()));
        assertThat(seen.get("completed").asInt()).isEqualTo(1);

        String stranger = register("streamline-results-stranger-" + UUID.randomUUID() + "@example.com");
        mockMvc.perform(get("/api/coach/participants/" + participant + "/streamline-results").header("Authorization", "Bearer " + stranger))
                .andExpect(status().isForbidden());
    }

    // ---------- FR-45-05: the counts-only report ----------

    @Test
    void ac45_04_theReportShowsCountsOnlyAndHidesGroupsOfFewerThanFiveUsers() throws Exception {
        // Five users start from an AI pick; one from the monthly review.
        for (int user = 0; user < 5; user++) {
            Plan plan = plan();
            send(post("/api/streamline-reviews"), plan.token(), Map.of("goalId", plan.goalId(), "origin", "AI_PICK"))
                    .andExpect(status().isCreated());
        }
        Plan lone = plan();
        send(post("/api/streamline-reviews"), lone.token(), Map.of("goalId", lone.goalId(), "origin", "MONTHLY_REVIEW"))
                .andExpect(status().isCreated());

        // A plain user may not read it.
        mockMvc.perform(get("/api/admin/streamline-report").header("Authorization", "Bearer " + lone.token()))
                .andExpect(status().isForbidden());

        String adminEmail = "streamline-report-admin-" + UUID.randomUUID() + "@example.com";
        String admin = register(adminEmail);
        jdbc.update("update app_users set role = 'ADMIN' where email = ?", adminEmail);
        String body = mockMvc.perform(get("/api/admin/streamline-report?days=30").header("Authorization", "Bearer " + admin))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        // AC-45-05: no plan text and no people.
        assertThat(body).doesNotContain(GOAL_TITLE).doesNotContain("@example.com");

        JsonNode report = objectMapper.readTree(body);
        assertThat(report.get("days").asInt()).isEqualTo(30);
        assertThat(report.get("started").asLong()).isGreaterThanOrEqualTo(6);
        JsonNode aiPick = row(report.get("origins"), "AI_PICK");
        assertThat(aiPick.get("hidden").asBoolean()).isFalse();
        assertThat(aiPick.get("users").asLong()).isGreaterThanOrEqualTo(5);
        assertThat(aiPick.get("count").asLong()).isGreaterThanOrEqualTo(5);
        JsonNode monthly = row(report.get("origins"), "MONTHLY_REVIEW");
        assertThat(monthly.get("hidden").asBoolean()).isTrue();
        assertThat(monthly.get("count").isNull()).isTrue();
        assertThat(report.get("stages")).hasSize(5);
    }

    // ---------- Helpers ----------

    private long completedReviewCuttingOneTask(Plan plan) throws Exception {
        JsonNode review = read(send(post("/api/streamline-reviews"), plan.token(), Map.of("stepId", plan.stepIds().get(0), "origin", "PLAN"))
                .andExpect(status().isCreated()));
        long reviewId = review.get("id").asLong();
        long task = review.get("items").get(0).get("id").asLong();
        notNeeded(plan, reviewId, 1);
        send(post("/api/streamline-reviews/" + reviewId + "/items/" + task + "/delete"), plan.token(), Map.of("confirmEmpty", false))
                .andExpect(status().isOk());
        for (int stage = 2; stage <= 5; stage++) {
            notNeeded(plan, reviewId, stage);
        }
        return reviewId;
    }

    private void notNeeded(Plan plan, long reviewId, int stage) throws Exception {
        send(post("/api/streamline-reviews/" + reviewId + "/stages/" + stage + "/not-needed"), plan.token(),
                Map.of("reason", "Nothing more to change here")).andExpect(status().isOk());
    }

    private JsonNode myResults(Plan plan) throws Exception {
        return read(mockMvc.perform(get("/api/streamline-results").header("Authorization", "Bearer " + plan.token()))
                .andExpect(status().isOk()));
    }

    private JsonNode start(Plan plan) throws Exception {
        return read(send(post("/api/streamline-reviews"), plan.token(), Map.of("goalId", plan.goalId(), "origin", "PLAN"))
                .andExpect(status().isCreated()));
    }

    private JsonNode itemOf(ResultActions result, long itemId) throws Exception {
        return find(read(result).get("items"), itemId);
    }

    private static JsonNode find(JsonNode items, long itemId) {
        for (JsonNode item : items) {
            if (item.get("id").asLong() == itemId) {
                return item;
            }
        }
        throw new AssertionError("No item " + itemId);
    }

    private static JsonNode row(JsonNode rows, String key) {
        for (JsonNode row : rows) {
            if (key.equals(row.get("key").asText())) {
                return row;
            }
        }
        throw new AssertionError("No row " + key);
    }

    private Plan plan() throws Exception {
        String email = "streamline-results-" + UUID.randomUUID() + "@example.com";
        return planFor(register(email), email);
    }

    private Plan planFor(String token, String email) throws Exception {
        long area = id(send(post("/api/vision-areas"), token, Map.of("name", "Career", "priority", "HIGH", "status", "ACTIVE")));
        long dream = id(send(post("/api/dreams"), token, Map.of("visionAreaId", area, "title", "Own a home", "whyImportant", "It matters",
                "successDefinition", "Keys in hand", "dreamType", "LONG_TERM", "priority", "HIGH",
                "targetDate", LocalDate.now().plusMonths(6).toString(), "status", "ACTIVE", "scheduleMode", "BOTTOM_UP")));
        long goal = id(send(post("/api/goals"), token, Map.of("dreamId", dream, "title", GOAL_TITLE, "priority", "HIGH",
                "status", "IN_PROGRESS", "moonshot", false, "scheduleMode", "BOTTOM_UP")));
        List<Long> stepIds = new ArrayList<>();
        List<Long> taskIds = new ArrayList<>();
        for (int index = 1; index <= 2; index++) {
            stepIds.add(id(send(post("/api/steps"), token, Map.of("goalId", goal, "title", "Step " + index, "owner", "Me",
                    "sequenceNumber", index, "complex", false, "priority", "MEDIUM", "targetDate", LocalDate.now().plusDays(30).toString(),
                    "status", "NOT_STARTED"))));
        }
        for (long stepId : stepIds) {
            for (int index = 1; index <= 2; index++) {
                Map<String, Object> task = new HashMap<>(Map.of("stepId", stepId, "title", "Task " + index, "owner", "Me",
                        "priority", "MEDIUM", "estimatedHours", 2, "dueDate", LocalDate.now().plusDays(10).toString(),
                        "status", "NOT_STARTED", "progressPercent", 0));
                taskIds.add(id(send(post("/api/tasks"), token, task)));
            }
        }
        return new Plan(token, email, goal, stepIds, taskIds);
    }

    private long id(ResultActions result) throws Exception {
        return read(result.andExpect(status().isCreated())).get("id").asLong();
    }

    private String register(String email) throws Exception {
        return register(email, null);
    }

    private String register(String email, String joinCode) throws Exception {
        Map<String, Object> body = new HashMap<>(Map.of("fullName", "Streamline User", "email", email, "password", PASSWORD));
        if (joinCode != null) {
            body.put("joinCode", joinCode);
        }
        return read(mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isCreated())).get("token").asText();
    }

    private ResultActions send(MockHttpServletRequestBuilder request, String token, Object body) throws Exception {
        return mockMvc.perform(request.header("Authorization", "Bearer " + token).contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(body)));
    }

    private JsonNode read(ResultActions result) throws Exception {
        return objectMapper.readTree(result.andReturn().getResponse().getContentAsString());
    }
}
