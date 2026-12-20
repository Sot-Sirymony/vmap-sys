package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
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

/**
 * V46 (BRD 46): the start preview, the already-open path, Cancel, stage
 * progress from the server's own rule, refused completions, Myself filling the
 * owner, and the report's UX counts.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class StreamlineUxFlowTests {

    private static final String PASSWORD = "Steady-Harbor-Lamp-42";
    private static final String FULL_NAME = "Sophea Chan";
    private static final String BASE = "/api/streamline-reviews";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbc;

    private record Plan(String token, String email, long goalId, List<Long> stepIds, List<Long> taskIds) {
    }

    // ---------- FR-46-02, FR-46-03: preview and already open ----------

    @Test
    void ac46_02_thePreviewCountsTheScopeAndCreatesNothing() throws Exception {
        Plan plan = plan();
        JsonNode preview = read(mockMvc.perform(get(BASE + "/preview?goalId=" + plan.goalId()).header("Authorization", bearer(plan)))
                .andExpect(status().isOk()));
        assertThat(preview.get("anchorType").asString()).isEqualTo("GOAL");
        assertThat(preview.get("steps").asInt()).isEqualTo(2);
        assertThat(preview.get("tasks").asInt()).isEqualTo(4);
        assertThat(preview.get("estimatedHours").decimalValue()).isEqualByComparingTo("8");
        // Q-46-2: 6 items x 20 s + 4 later stages x 2 min = 10 min.
        assertThat(preview.get("minutes").asInt()).isEqualTo(10);
        assertThat(preview.get("startable").asBoolean()).isTrue();
        assertThat(preview.get("openReviewId").isNull()).isTrue();
        assertThat(reviewCount(plan)).isZero();
    }

    @Test
    void ac46_03_anOpenReviewIsOfferedByThePreviewAndNamedByTheRefusal() throws Exception {
        Plan plan = plan();
        long reviewId = start(plan).get("id").asLong();
        JsonNode preview = read(mockMvc.perform(get(BASE + "/preview?goalId=" + plan.goalId()).header("Authorization", bearer(plan)))
                .andExpect(status().isOk()));
        assertThat(preview.get("openReviewId").asLong()).isEqualTo(reviewId);
        assertThat(preview.get("startable").asBoolean()).isFalse();

        JsonNode refusal = read(send(post(BASE), plan.token(), Map.of("goalId", plan.goalId())).andExpect(status().isBadRequest()));
        assertThat(refusal.get("code").asString()).isEqualTo("STREAMLINE_REVIEW_OPEN");
        assertThat(refusal.get("openReviewId").asLong()).isEqualTo(reviewId);
    }

    @Test
    void thePreviewOfAnotherUsersGoalIsNotFoundAndOneAnchorIsNeeded() throws Exception {
        Plan owner = plan();
        Plan stranger = plan();
        mockMvc.perform(get(BASE + "/preview?goalId=" + owner.goalId()).header("Authorization", bearer(stranger)))
                .andExpect(status().isNotFound());
        mockMvc.perform(get(BASE + "/preview").header("Authorization", bearer(owner))).andExpect(status().isBadRequest());
        mockMvc.perform(get(BASE + "/preview?goalId=" + owner.goalId() + "&stepId=" + owner.stepIds().get(0))
                .header("Authorization", bearer(owner))).andExpect(status().isBadRequest());
    }

    @Test
    void thePreviewOfAnEmptyOrArchivedStepCannotStart() throws Exception {
        Plan plan = plan();
        long empty = id(send(post("/api/steps"), plan.token(), Map.of("goalId", plan.goalId(), "title", "Empty step", "owner", "Me",
                "sequenceNumber", 3, "complex", false, "priority", "MEDIUM", "targetDate", LocalDate.now().plusDays(30).toString(),
                "status", "NOT_STARTED")));
        JsonNode emptyPreview = read(mockMvc.perform(get(BASE + "/preview?stepId=" + empty).header("Authorization", bearer(plan)))
                .andExpect(status().isOk()));
        assertThat(emptyPreview.get("startable").asBoolean()).isFalse();
        assertThat(emptyPreview.get("reason").asString()).contains("no open tasks");

        jdbc.update("update vision_steps set archived = true where id = ?", empty);
        JsonNode archived = read(mockMvc.perform(get(BASE + "/preview?stepId=" + empty).header("Authorization", bearer(plan)))
                .andExpect(status().isOk()));
        assertThat(archived.get("startable").asBoolean()).isFalse();
        assertThat(archived.get("reason").asString()).isEqualTo("Restore it before streamlining it.");
    }

    // ---------- FR-46-04: cancel ----------

    @Test
    void ac46_04_anUntouchedReviewCanBeCancelledLeavesTheListAndFreesTheGoal() throws Exception {
        Plan plan = plan();
        JsonNode review = start(plan);
        assertThat(review.get("cancellable").asBoolean()).isTrue();
        long reviewId = review.get("id").asLong();

        JsonNode cancelled = read(send(post(BASE + "/" + reviewId + "/cancel"), plan.token(), Map.of()).andExpect(status().isOk()));
        assertThat(cancelled.get("status").asString()).isEqualTo("CANCELLED");
        assertThat(cancelled.get("cancellable").asBoolean()).isFalse();
        JsonNode list = read(mockMvc.perform(get(BASE).header("Authorization", bearer(plan))).andExpect(status().isOk()));
        assertThat(list).isEmpty();
        // Q-46-3: the goal is free for a new review at once; the cancelled one is kept (BR-12).
        start(plan);
        assertThat(jdbc.queryForObject("select status from streamline_reviews where id = ?", String.class, reviewId)).isEqualTo("CANCELLED");
        // Twice is refused.
        send(post(BASE + "/" + reviewId + "/cancel"), plan.token(), Map.of()).andExpect(status().isBadRequest());
    }

    @Test
    void ac46_05_aReviewWithOneAnswerCannotBeCancelledAndAStrangerGets404() throws Exception {
        Plan plan = plan();
        JsonNode review = start(plan);
        long reviewId = review.get("id").asLong();
        long item = review.get("items").get(0).get("id").asLong();
        JsonNode answered = read(send(put(BASE + "/" + reviewId + "/items/" + item), plan.token(), Map.of("verdict", "NEEDED"))
                .andExpect(status().isOk()));
        assertThat(answered.get("cancellable").asBoolean()).isFalse();
        JsonNode refused = read(send(post(BASE + "/" + reviewId + "/cancel"), plan.token(), Map.of()).andExpect(status().isBadRequest()));
        assertThat(refused.get("detail").asString()).contains("Stop this review");

        Plan stranger = plan();
        send(post(BASE + "/" + reviewId + "/cancel"), stranger.token(), Map.of()).andExpect(status().isNotFound());
    }

    @Test
    void aReviewWithASkippedStageCannotBeCancelled() throws Exception {
        Plan plan = plan();
        long reviewId = start(plan).get("id").asLong();
        JsonNode skipped = read(send(post(BASE + "/" + reviewId + "/stages/1/not-needed"), plan.token(),
                Map.of("reason", "Already questioned last week")).andExpect(status().isOk()));
        assertThat(skipped.get("cancellable").asBoolean()).isFalse();
    }

    // ---------- FR-46-05, FR-46-06, FR-46-20: progress and refusals ----------

    @Test
    void ac46_06_stageProgressComesFromTheRuleAndARefusedDoneIsCounted() throws Exception {
        Plan plan = plan();
        JsonNode review = start(plan);
        long reviewId = review.get("id").asLong();
        JsonNode stage1 = review.get("stages").get(0);
        assertThat(stage1.get("handled").asInt()).isZero();
        assertThat(stage1.get("total").asInt()).isEqualTo(6);
        assertThat(stage1.get("required").asBoolean()).isTrue();
        assertThat(stage1.get("left")).hasSize(6);
        assertThat(review.get("stages").get(2).get("required").asBoolean()).isFalse();

        List<Long> items = new ArrayList<>();
        review.get("items").forEach(item -> items.add(item.get("id").asLong()));
        JsonNode answered = read(send(put(BASE + "/" + reviewId + "/items/bulk"), plan.token(),
                Map.of("itemIds", items.subList(0, 4), "requirementSource", "SELF", "verdict", "NEEDED")).andExpect(status().isOk()));
        JsonNode progress = answered.get("stages").get(0);
        assertThat(progress.get("handled").asInt()).isEqualTo(4);
        assertThat(progress.get("left")).hasSize(2);
        assertThat(progress.get("left").get(0).asLong()).isEqualTo(items.get(4));

        send(post(BASE + "/" + reviewId + "/stages/1/complete"), plan.token(), Map.of()).andExpect(status().isBadRequest());
        send(post(BASE + "/" + reviewId + "/stages/1/complete"), plan.token(), Map.of()).andExpect(status().isBadRequest());
        // The refusal is kept although the request failed.
        assertThat(jdbc.queryForObject("select refused_completions from streamline_reviews where id = ?", Integer.class, reviewId))
                .isEqualTo(2);
        // A refusal for the wrong stage is not a "left items" refusal.
        send(post(BASE + "/" + reviewId + "/stages/3/complete"), plan.token(), Map.of()).andExpect(status().isBadRequest());
        assertThat(jdbc.queryForObject("select refused_completions from streamline_reviews where id = ?", Integer.class, reviewId))
                .isEqualTo(2);

        JsonNode list = read(mockMvc.perform(get(BASE).header("Authorization", bearer(plan))).andExpect(status().isOk()));
        assertThat(list.get(0).get("stageLeft").asInt()).isEqualTo(2);
    }

    @Test
    void stageTwoCountsNeededItemsAsKeptAndAskWhyANotNeededItemIsKept() throws Exception {
        Plan plan = plan();
        JsonNode review = start(plan);
        long reviewId = review.get("id").asLong();
        List<Long> items = new ArrayList<>();
        review.get("items").forEach(item -> items.add(item.get("id").asLong()));
        send(put(BASE + "/" + reviewId + "/items/bulk"), plan.token(),
                Map.of("itemIds", items.subList(0, 5), "requirementSource", "SELF", "verdict", "NEEDED")).andExpect(status().isOk());
        send(put(BASE + "/" + reviewId + "/items/bulk"), plan.token(),
                Map.of("itemIds", items.subList(5, 6), "requirementSource", "NOT_SURE", "verdict", "NOT_NEEDED")).andExpect(status().isOk());
        JsonNode stage2 = read(send(post(BASE + "/" + reviewId + "/stages/1/complete"), plan.token(), Map.of())
                .andExpect(status().isOk())).get("stages").get(1);
        assertThat(stage2.get("handled").asInt()).isEqualTo(5);
        assertThat(stage2.get("left")).hasSize(1);

        JsonNode kept = read(send(put(BASE + "/" + reviewId + "/items/" + items.get(5)), plan.token(), Map.of("keep", true))
                .andExpect(status().isOk()));
        assertThat(kept.get("stages").get(1).get("left")).hasSize(1);
        JsonNode refusal = read(send(post(BASE + "/" + reviewId + "/stages/2/complete"), plan.token(), Map.of())
                .andExpect(status().isBadRequest()));
        assertThat(refusal.get("detail").asString()).contains("(say why you keep it)");

        send(put(BASE + "/" + reviewId + "/items/" + items.get(5)), plan.token(), Map.of("keepReason", "The bank asks for it"))
                .andExpect(status().isOk());
        JsonNode done = read(send(post(BASE + "/" + reviewId + "/stages/2/complete"), plan.token(), Map.of()).andExpect(status().isOk()));
        assertThat(done.get("currentStage").asInt()).isEqualTo(3);
        // Stage 3 to 5 counts only show how far the user got.
        assertThat(done.get("stages").get(2).get("handled").asInt()).isZero();
    }

    // ---------- FR-46-08: Myself fills itself ----------

    @Test
    void ac46_09_choosingMyselfSavesMyNameAndAnotherSourceClearsIt() throws Exception {
        Plan plan = plan();
        JsonNode review = start(plan);
        long reviewId = review.get("id").asLong();
        long item = review.get("items").get(0).get("id").asLong();
        String path = BASE + "/" + reviewId + "/items/" + item;

        JsonNode self = find(read(send(put(path), plan.token(), Map.of("requirementSource", "SELF", "verdict", "NEEDED"))
                .andExpect(status().isOk())).get("items"), item);
        assertThat(self.get("requirementOwner").asString()).isEqualTo(FULL_NAME);

        JsonNode partner = find(read(send(put(path), plan.token(), Map.of("requirementSource", "PARTNER"))
                .andExpect(status().isOk())).get("items"), item);
        assertThat(partner.get("requirementOwner").isNull()).isTrue();

        // A name typed in the same request wins.
        JsonNode typed = find(read(send(put(path), plan.token(), Map.of("requirementSource", "SELF", "requirementOwner", "Me"))
                .andExpect(status().isOk())).get("items"), item);
        assertThat(typed.get("requirementOwner").asString()).isEqualTo("Me");
    }

    @Test
    void ac46_11_bulkMyselfAnswersEveryItemWithMyName() throws Exception {
        Plan plan = plan();
        JsonNode review = start(plan);
        long reviewId = review.get("id").asLong();
        List<Long> items = new ArrayList<>();
        review.get("items").forEach(item -> items.add(item.get("id").asLong()));
        JsonNode answered = read(send(put(BASE + "/" + reviewId + "/items/bulk"), plan.token(),
                Map.of("itemIds", items, "requirementSource", "SELF", "verdict", "NEEDED")).andExpect(status().isOk()));
        answered.get("items").forEach(item -> assertThat(item.get("requirementOwner").asString()).isEqualTo(FULL_NAME));
        assertThat(answered.get("stages").get(0).get("left")).isEmpty();
        send(post(BASE + "/" + reviewId + "/stages/1/complete"), plan.token(), Map.of()).andExpect(status().isOk());
    }

    // ---------- FR-46-20: the report ----------

    @Test
    void ac46_17_theReportCountsCancelledApartAndShowsTimeToFinishForFiveUsers() throws Exception {
        for (int user = 0; user < 5; user++) {
            Plan plan = plan();
            long reviewId = start(plan).get("id").asLong();
            send(post(BASE + "/" + reviewId + "/stages/1/complete"), plan.token(), Map.of()).andExpect(status().isBadRequest());
            for (int stage = 1; stage <= 5; stage++) {
                send(post(BASE + "/" + reviewId + "/stages/" + stage + "/not-needed"), plan.token(),
                        Map.of("reason", "Nothing more to change here")).andExpect(status().isOk());
            }
            long stepReview = read(send(post(BASE), plan.token(), Map.of("stepId", plan.stepIds().get(0)))
                    .andExpect(status().isCreated())).get("id").asLong();
            send(post(BASE + "/" + stepReview + "/cancel"), plan.token(), Map.of()).andExpect(status().isOk());
        }
        String adminEmail = "streamline-ux-admin-" + UUID.randomUUID() + "@example.com";
        String admin = register(adminEmail);
        jdbc.update("update app_users set role = 'ADMIN' where email = ?", adminEmail);
        JsonNode report = read(mockMvc.perform(get("/api/admin/streamline-report?days=30").header("Authorization", "Bearer " + admin))
                .andExpect(status().isOk()));
        assertThat(report.get("cancelled").asLong()).isGreaterThanOrEqualTo(5);
        assertThat(report.get("medianDaysToFinish").isNull()).isFalse();
        assertThat(report.get("medianDaysToFinish").decimalValue()).isGreaterThanOrEqualTo(java.math.BigDecimal.ZERO);
        assertThat(report.get("refusedPerCompleted").decimalValue()).isPositive();
        // Cancelled reviews are not in started: started plus cancelled is every review in the period.
        long all = jdbc.queryForObject("select count(*) from streamline_reviews where started_at >= ?", Long.class,
                java.sql.Timestamp.from(java.time.Instant.now().minus(java.time.Duration.ofDays(30))));
        assertThat(report.get("started").asLong() + report.get("cancelled").asLong()).isEqualTo(all);
    }

    @Test
    void exportLeavesCancelledReviewsOut() throws Exception {
        Plan plan = plan();
        long reviewId = start(plan).get("id").asLong();
        send(post(BASE + "/" + reviewId + "/cancel"), plan.token(), Map.of()).andExpect(status().isOk());
        assertThat(reviewCount(plan)).isEqualTo(1);
        JsonNode list = read(mockMvc.perform(get(BASE).header("Authorization", bearer(plan))).andExpect(status().isOk()));
        assertThat(list).isEmpty();
    }

    // ---------- Helpers ----------

    private long reviewCount(Plan plan) {
        return jdbc.queryForObject("select count(*) from streamline_reviews r join app_users u on u.id = r.user_id where u.email = ?",
                Long.class, plan.email());
    }

    private JsonNode start(Plan plan) throws Exception {
        return read(send(post(BASE), plan.token(), Map.of("goalId", plan.goalId(), "origin", "PLAN")).andExpect(status().isCreated()));
    }

    private static JsonNode find(JsonNode items, long itemId) {
        for (JsonNode item : items) {
            if (item.get("id").asLong() == itemId) {
                return item;
            }
        }
        throw new AssertionError("No item " + itemId);
    }

    private static String bearer(Plan plan) {
        return "Bearer " + plan.token();
    }

    private Plan plan() throws Exception {
        String email = "streamline-ux-" + UUID.randomUUID() + "@example.com";
        String token = register(email);
        long area = id(send(post("/api/vision-areas"), token, Map.of("name", "Career", "priority", "HIGH", "status", "ACTIVE")));
        long dream = id(send(post("/api/dreams"), token, Map.of("visionAreaId", area, "title", "Own a home", "whyImportant", "It matters",
                "successDefinition", "Keys in hand", "dreamType", "LONG_TERM", "priority", "HIGH",
                "targetDate", LocalDate.now().plusMonths(6).toString(), "status", "ACTIVE", "scheduleMode", "BOTTOM_UP")));
        long goal = id(send(post("/api/goals"), token, Map.of("dreamId", dream, "title", "Save a deposit", "priority", "HIGH",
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
        return read(mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("fullName", FULL_NAME, "email", email, "password", PASSWORD))))
                .andExpect(status().isCreated())).get("token").asString();
    }

    private ResultActions send(MockHttpServletRequestBuilder request, String token, Object body) throws Exception {
        return mockMvc.perform(request.header("Authorization", "Bearer " + token).contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(body)));
    }

    private JsonNode read(ResultActions result) throws Exception {
        return objectMapper.readTree(result.andReturn().getResponse().getContentAsString());
    }
}
