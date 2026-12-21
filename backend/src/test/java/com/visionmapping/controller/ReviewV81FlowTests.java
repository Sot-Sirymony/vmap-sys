package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.visionmapping.support.PlanFixture;
import com.visionmapping.support.PlanFixture.Branch;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.format.TextStyle;
import java.time.temporal.TemporalAdjusters;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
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

/** V81 phase 2 (FR-81-01 to FR-81-07): review defaults, the period from the plan, the top three, dream decisions and drafts. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ReviewV81FlowTests {

    private static final LocalDate TODAY = LocalDate.now();
    private static final LocalDate MONDAY = TODAY.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Test
    void aNewReviewNeedsOnlyItsType() throws Exception {
        String user = register();
        JsonNode review = read(send(post("/api/reviews"), user, Map.of("reviewType", "WEEKLY")).andExpect(status().isCreated()));

        assertThat(review.get("reviewDate").asString()).startsWith(TODAY.toString());
        assertThat(review.get("weekStart").asString()).isEqualTo(MONDAY.toString());
        assertThat(review.get("draft").asBoolean()).isFalse();
        assertThat(review.get("topItems")).isEmpty();
        assertThat(review.get("dreamDecisions")).isEmpty();

        // A monthly review has no week.
        JsonNode monthly = read(send(post("/api/reviews"), user, Map.of("reviewType", "MONTHLY")).andExpect(status().isCreated()));
        assertThat(monthly.get("weekStart").isNull()).isTrue();

        // Updating without a date keeps the saved one.
        String saved = review.get("reviewDate").asString();
        JsonNode updated = read(send(put("/api/reviews/" + review.get("id").asLong()), user,
                Map.of("reviewType", "WEEKLY", "summary", "Steady week")).andExpect(status().isOk()));
        assertThat(updated.get("reviewDate").asString()).isEqualTo(saved);
    }

    @Test
    void thePeriodComesFromThePlanAndIsTheCallersOwn() throws Exception {
        String user = register();
        Branch plan = PlanFixture.branch(mockMvc, objectMapper, user);
        long done = task(user, plan.stepId(), "Search PubMed", "NOT_STARTED", TODAY.plusDays(3));
        long blocked = task(user, plan.stepId(), "Get ethics approval", "NOT_STARTED", TODAY.plusDays(3));
        jdbcTemplate.update("update task_items set status = 'BLOCKED', blocker_reason = 'Waiting for the board', due_date = ? where id = ?",
                TODAY.minusDays(2), blocked);
        long late = task(user, plan.stepId(), "Save 15 articles", "IN_PROGRESS", TODAY.plusDays(3));
        jdbcTemplate.update("update task_items set due_date = ? where id = ?", TODAY.minusDays(1), late);
        // Completed once the step has other open work, so the step itself stays open.
        send(patch("/api/tasks/" + done + "/status"), user, Map.of("status", "COMPLETED", "manualOverride", false)).andExpect(status().isOk());
        long obstacle = PlanFixture.createdId(mockMvc, objectMapper, user, "/api/v1/obstacles", Map.of("title", "No access to the data",
                "obstacleType", "SYSTEM", "severity", "HIGH", "status", "OPEN", "relatedStepId", plan.stepId()));
        long partner = PlanFixture.createdId(mockMvc, objectMapper, user, "/api/partners", Map.of("name", "Dr Lim",
                "supportType", "MENTOR", "status", "CONTACTED"));
        PlanFixture.createdId(mockMvc, objectMapper, user, "/api/communication-messages", Map.of("partnerId", partner,
                "subject", "Ask for the dataset", "status", "SENT", "followUpDate", TODAY.minusDays(1).toString()));

        JsonNode week = read(mockMvc.perform(get("/api/reviews/period").param("type", "WEEKLY").header("Authorization", "Bearer " + user))
                .andExpect(status().isOk()));
        assertThat(week.get("start").asString()).isEqualTo(MONDAY.toString());
        assertThat(week.get("end").asString()).isEqualTo(MONDAY.plusDays(6).toString());
        assertThat(week.get("completed").findValuesAsString("title")).containsExactly("Search PubMed");
        assertThat(week.get("completed").get(0).get("line").asString()).matches("T-\\d+ Search PubMed");

        JsonNode stuck = week.get("stuck");
        assertThat(stuck.findValuesAsString("title")).containsExactly("Fixture step", "Get ethics approval");
        assertThat(stuck.get(0).get("kind").asString()).isEqualTo("STEP");
        assertThat(stuck.get(0).get("obstacleId").asLong()).isEqualTo(obstacle);
        assertThat(stuck.get(0).get("reason").asString()).isEqualTo("No access to the data");
        // V80: the obstacle has no helper yet, so its next step is Find help; a blocked task has none.
        assertThat(stuck.get(0).get("nextStep").asString()).isEqualTo("FIND_HELP");
        assertThat(stuck.get(1).get("nextStep").isNull()).isTrue();
        assertThat(stuck.get(1).get("reason").asString()).isEqualTo("Waiting for the board");
        // The blocked task is overdue too, but it is listed once, as stuck.
        assertThat(week.get("overdue").findValuesAsString("title")).containsExactly("Save 15 articles");

        JsonNode waiting = week.get("waitingRequests");
        assertThat(waiting).hasSize(1);
        assertThat(waiting.get(0).get("partnerName").asString()).isEqualTo("Dr Lim");
        assertThat(waiting.get(0).get("followUpDue").asBoolean()).isTrue();

        // FR-81-19: what is missing is for the monthly review only.
        assertThat(week.get("missing")).isEmpty();
        PlanFixture.createdId(mockMvc, objectMapper, user, "/api/self-assessment-items", Map.of("dreamId", plan.dreamId(),
                "kind", "WEAKNESS", "description", "Statistics", "relevance", "HIGH"));
        PlanFixture.createdId(mockMvc, objectMapper, user, "/api/self-assessment-items", Map.of("dreamId", plan.dreamId(),
                "kind", "WEAKNESS", "description", "Bookkeeping", "relevance", "LOW"));

        JsonNode month = read(mockMvc.perform(get("/api/reviews/period").param("type", "MONTHLY").param("date", "2026-02-10")
                .header("Authorization", "Bearer " + user)).andExpect(status().isOk()));
        assertThat(month.get("start").asString()).isEqualTo("2026-02-01");
        assertThat(month.get("end").asString()).isEqualTo("2026-02-28");
        assertThat(month.get("completed")).isEmpty();
        // An important gap with no way to cover it, then the open obstacle with no helper; the low gap is left out.
        JsonNode missing = month.get("missing");
        assertThat(missing.findValuesAsString("kind")).containsExactly("GAP", "OBSTACLE");
        assertThat(missing.findValuesAsString("title")).containsExactly("Statistics", "No access to the data");
        assertThat(missing.get(0).get("dreamId").asLong()).isEqualTo(plan.dreamId());
        assertThat(missing.get(1).get("id").asLong()).isEqualTo(obstacle);

        mockMvc.perform(get("/api/reviews/period").param("type", "DAILY").header("Authorization", "Bearer " + user))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Only a weekly or monthly review has a period."));

        String other = register();
        JsonNode theirs = read(mockMvc.perform(get("/api/reviews/period").param("type", "WEEKLY").header("Authorization", "Bearer " + other))
                .andExpect(status().isOk()));
        assertThat(theirs.get("completed")).isEmpty();
        assertThat(theirs.get("stuck")).isEmpty();
        assertThat(theirs.get("overdue")).isEmpty();
        assertThat(theirs.get("waitingRequests")).isEmpty();
        JsonNode theirMonth = read(mockMvc.perform(get("/api/reviews/period").param("type", "MONTHLY").header("Authorization", "Bearer " + other))
                .andExpect(status().isOk()));
        assertThat(theirMonth.get("missing")).isEmpty();
    }

    @Test
    void aReviewLinksUpToThreeOpenItemsAsTheTopThree() throws Exception {
        String user = register();
        Branch plan = PlanFixture.branch(mockMvc, objectMapper, user);
        List<Long> tasks = new ArrayList<>();
        for (String title : List.of("One", "Two", "Three", "Four")) {
            tasks.add(task(user, plan.stepId(), title, "NOT_STARTED", TODAY.plusDays(5)));
        }
        List<Map<String, Object>> four = tasks.stream().<Map<String, Object>>map(id -> Map.of("kind", "TASK", "id", id)).toList();

        send(post("/api/reviews"), user, Map.of("reviewType", "WEEKLY", "topItems", four))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(containsString("Choose up to three.")));

        List<Map<String, Object>> three = List.of(Map.of("kind", "STEP", "id", plan.stepId()), four.get(1), four.get(0));
        JsonNode review = read(send(post("/api/reviews"), user, Map.of("reviewType", "WEEKLY", "topItems", three))
                .andExpect(status().isCreated()));
        assertThat(review.get("topItems").findValuesAsString("title")).containsExactly("Fixture step", "Two", "One");
        long reviewId = review.get("id").asLong();

        // A done item stays linked, and reads as done.
        send(patch("/api/tasks/" + tasks.get(0) + "/status"), user, Map.of("status", "COMPLETED", "manualOverride", false))
                .andExpect(status().isOk());
        JsonNode again = read(send(put("/api/reviews/" + reviewId), user, Map.of("reviewType", "WEEKLY", "topItems", three))
                .andExpect(status().isOk()));
        assertThat(again.get("topItems").get(2).get("done").asBoolean()).isTrue();
        assertThat(read(mockMvc.perform(get("/api/reviews/" + reviewId).header("Authorization", "Bearer " + user)))
                .get("topItems")).hasSize(3);

        // A done item cannot be newly chosen.
        long finished = tasks.get(0);
        send(post("/api/reviews"), user, Map.of("reviewType", "WEEKLY", "topItems", List.of(Map.of("kind", "TASK", "id", finished))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(containsString("already done or archived")));

        // Left out keeps them; an empty list clears them.
        assertThat(read(send(put("/api/reviews/" + reviewId), user, Map.of("reviewType", "WEEKLY"))).get("topItems")).hasSize(3);
        assertThat(read(send(put("/api/reviews/" + reviewId), user, Map.of("reviewType", "WEEKLY", "topItems", List.of())))
                .get("topItems")).isEmpty();

        // Another user's task is not found.
        String other = register();
        send(post("/api/reviews"), other, Map.of("reviewType", "WEEKLY", "topItems", List.of(four.get(3))))
                .andExpect(status().isNotFound());
    }

    @Test
    void aMonthlyReviewPausesADreamWhenItIsFinishedAndOnlyOnce() throws Exception {
        String user = register();
        Branch plan = PlanFixture.branch(mockMvc, objectMapper, user);
        List<Map<String, Object>> pause = List.of(Map.of("dreamId", plan.dreamId(), "decision", "PAUSE", "note", "Not now"));

        send(post("/api/reviews"), user, Map.of("reviewType", "WEEKLY", "dreamDecisions", pause))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Dream decisions belong to a monthly review."));
        send(post("/api/reviews"), user, Map.of("reviewType", "MONTHLY", "dreamDecisions", List.of(pause.get(0), pause.get(0))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Choose one decision per dream."));

        JsonNode draft = read(send(post("/api/reviews"), user, Map.of("reviewType", "MONTHLY", "draft", true, "dreamDecisions", pause))
                .andExpect(status().isCreated()));
        assertThat(draft.get("dreamDecisions").get(0).get("decision").asString()).isEqualTo("PAUSE");
        assertThat(draft.get("dreamDecisions").get(0).get("dreamTitle").asString()).isEqualTo("Fixture dream");
        assertThat(dreamStatus(user, plan.dreamId())).isEqualTo("ACTIVE");

        long reviewId = draft.get("id").asLong();
        send(put("/api/reviews/" + reviewId), user, Map.of("reviewType", "MONTHLY", "draft", false)).andExpect(status().isOk());
        assertThat(dreamStatus(user, plan.dreamId())).isEqualTo("PAUSED");

        // The user resumes the dream; saving the finished review again leaves it active.
        send(patch("/api/dreams/" + plan.dreamId() + "/status"), user, Map.of("status", "ACTIVE")).andExpect(status().isOk());
        send(put("/api/reviews/" + reviewId), user, Map.of("reviewType", "MONTHLY", "dreamDecisions", pause)).andExpect(status().isOk());
        assertThat(dreamStatus(user, plan.dreamId())).isEqualTo("ACTIVE");

        // Keep changes nothing on the dream.
        JsonNode keep = read(send(post("/api/reviews"), user, Map.of("reviewType", "MONTHLY",
                "dreamDecisions", List.of(Map.of("dreamId", plan.dreamId(), "decision", "KEEP")))).andExpect(status().isCreated()));
        assertThat(keep.get("dreamDecisions").get(0).get("note").isNull()).isTrue();
        assertThat(dreamStatus(user, plan.dreamId())).isEqualTo("ACTIVE");
    }

    @Test
    void aDraftIsOnePerPeriodAndDoesNotClearADueReview() throws Exception {
        String user = register();
        Branch plan = PlanFixture.branch(mockMvc, objectMapper, user);
        String weekday = TODAY.getDayOfWeek().getDisplayName(TextStyle.SHORT, Locale.ENGLISH).toUpperCase();
        send(put("/api/dreams/" + plan.dreamId() + "/review-rhythm"), user, Map.of("daily", false, "weeklyDay", weekday,
                "quarterly", false)).andExpect(status().isOk());

        send(post("/api/reviews"), user, Map.of("reviewType", "DAILY", "draft", true))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Only a weekly or monthly review can be saved as a draft."));

        long draft = read(send(post("/api/reviews"), user, Map.of("reviewType", "WEEKLY", "draft", true, "relatedDreamId", plan.dreamId()))
                .andExpect(status().isCreated())).get("id").asLong();
        send(post("/api/reviews"), user, Map.of("reviewType", "WEEKLY", "draft", true))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("You already have an unfinished weekly review for this week. Continue that one."));
        // A draft of another week, and a finished review of this week, are fine.
        send(post("/api/reviews"), user, Map.of("reviewType", "WEEKLY", "draft", true, "weekStart", MONDAY.minusWeeks(1).toString(),
                "reviewDate", MONDAY.minusWeeks(1).atTime(18, 0).toString())).andExpect(status().isCreated());

        assertThat(dueTypes(user)).containsExactly("WEEKLY");
        send(put("/api/reviews/" + draft), user, Map.of("reviewType", "WEEKLY", "draft", false, "relatedDreamId", plan.dreamId()))
                .andExpect(status().isOk());
        assertThat(dueTypes(user)).isEmpty();
    }

    @Test
    void theDiligenceCheckupIsStillAllOrNoneForADraft() throws Exception {
        String user = register();
        Map<String, Object> body = new HashMap<>(Map.of("reviewType", "WEEKLY", "draft", true,
                "diligenceClearVision", true, "diligenceWorkedPlan", false));
        send(post("/api/reviews"), user, body)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Answer every diligence question, or skip the whole checklist."));
    }

    private List<String> dueTypes(String user) throws Exception {
        return read(mockMvc.perform(get("/api/reviews/due").header("Authorization", "Bearer " + user)).andExpect(status().isOk()))
                .findValuesAsString("reviewType");
    }

    private String dreamStatus(String user, long dreamId) throws Exception {
        return read(mockMvc.perform(get("/api/dreams/" + dreamId).header("Authorization", "Bearer " + user)).andExpect(status().isOk()))
                .get("status").asString();
    }

    @Test
    void lastWeeksTopThreeShowsOnTodayThisWeekOnly() throws Exception {
        String user = register();
        Branch plan = PlanFixture.branch(mockMvc, objectMapper, user);
        long one = task(user, plan.stepId(), "Write rationale", "NOT_STARTED", TODAY.plusDays(5));
        long two = task(user, plan.stepId(), "Book the room", "NOT_STARTED", TODAY.plusDays(5));
        long three = task(user, plan.stepId(), "Call the printer", "NOT_STARTED", TODAY.plusDays(5));
        LocalDate lastWeek = MONDAY.minusWeeks(1);

        // Nothing yet: no finished review of last week.
        assertThat(today(user).get("weekTopItems")).isEmpty();

        // A draft of last week and a finished review of this week do not count.
        send(post("/api/reviews"), user, Map.of("reviewType", "WEEKLY", "draft", true, "weekStart", lastWeek.toString(),
                "topItems", List.of(Map.of("kind", "TASK", "id", three)))).andExpect(status().isCreated());
        send(post("/api/reviews"), user, Map.of("reviewType", "WEEKLY", "weekStart", MONDAY.toString(),
                "topItems", List.of(Map.of("kind", "TASK", "id", three)))).andExpect(status().isCreated());
        assertThat(today(user).get("weekTopItems")).isEmpty();

        send(post("/api/reviews"), user, Map.of("reviewType", "WEEKLY", "weekStart", lastWeek.toString(), "topItems",
                List.of(Map.of("kind", "TASK", "id", two), Map.of("kind", "TASK", "id", one)))).andExpect(status().isCreated());
        send(patch("/api/tasks/" + two + "/status"), user, Map.of("status", "COMPLETED", "manualOverride", false)).andExpect(status().isOk());

        JsonNode top = today(user).get("weekTopItems");
        assertThat(top.findValuesAsString("title")).containsExactly("Book the room", "Write rationale");
        assertThat(top.get(0).get("done").asBoolean()).isTrue();
        assertThat(top.get(1).get("status").asString()).isEqualTo("NOT_STARTED");

        // Next week, last week's top three is gone.
        JsonNode nextWeek = read(mockMvc.perform(get("/api/daily-plan").param("date", MONDAY.plusWeeks(1).toString())
                .header("Authorization", "Bearer " + user)).andExpect(status().isOk()));
        assertThat(nextWeek.get("weekTopItems")).hasSize(1);
        assertThat(nextWeek.get("weekTopItems").get(0).get("title").asString()).isEqualTo("Call the printer");

        assertThat(today(register()).get("weekTopItems")).isEmpty();
    }

    private JsonNode today(String user) throws Exception {
        return read(mockMvc.perform(get("/api/daily-plan").param("date", TODAY.toString()).header("Authorization", "Bearer " + user))
                .andExpect(status().isOk()));
    }

    private long task(String user, long stepId, String title, String status, LocalDate due) throws Exception {
        return PlanFixture.createdId(mockMvc, objectMapper, user, "/api/tasks", Map.of("stepId", stepId, "title", title,
                "owner", "Me", "priority", "HIGH", "dueDate", due.toString(), "status", status, "progressPercent", 0));
    }

    private String register() throws Exception {
        String email = "review-v81-" + System.nanoTime() + "@example.com";
        String content = mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("fullName", "Review Tester", "email", email,
                                "password", "Steady-Harbor-Lamp-42"))))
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
