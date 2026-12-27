package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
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
import java.time.temporal.TemporalAdjusters;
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

/** V108 (BRD 108) phase 2: a review leads to the plan. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ReviewV108FlowTests {

    private static final LocalDate TODAY = LocalDate.now();
    private static final LocalDate MONDAY = TODAY.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
    private static final String LINE = "Call the printer about the date";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbc;

    @Test
    void aLineOfAReviewBecomesATaskThatNamesItsReview() throws Exception {
        String user = register();
        Branch plan = PlanFixture.branch(mockMvc, objectMapper, user);
        long review = review(user, Map.of("draft", true, "nextActions", LINE + "\nThink about winter"));

        JsonNode made = read(makeTask(user, review, plan.stepId(), LINE).andExpect(status().isCreated()));
        assertThat(made.get("sourceType").asString()).isEqualTo("REVIEW");
        assertThat(made.get("sourceText").asString()).isEqualTo(LINE);
        assertThat(made.get("sourceLabel").asString()).isEqualTo("Weekly review, " + MONDAY + " to " + MONDAY.plusDays(6));
        assertThat(made.get("reviewType").asString()).isEqualTo("WEEKLY");
        assertThat(made.get("reviewStart").asString()).isEqualTo(MONDAY.toString());
        assertThat(made.get("reviewEnd").asString()).isEqualTo(MONDAY.plusDays(6).toString());

        // BR-108-2: the review says what it said, and names the task beside the line.
        long task = made.get("recordId").asLong();
        send(patch("/api/tasks/" + task + "/status"), user, Map.of("status", "COMPLETED")).andExpect(status().isOk());
        JsonNode read = read(mockMvc.perform(get("/api/reviews/" + review).header("Authorization", "Bearer " + user)).andExpect(status().isOk()));
        assertThat(read.get("nextActions").asString()).isEqualTo(LINE + "\nThink about winter");
        assertThat(read.get("followUps")).hasSize(1);
        assertThat(read.get("followUps").get(0).get("line").asString()).isEqualTo(LINE);
        assertThat(read.get("followUps").get(0).get("recordId").asLong()).isEqualTo(task);
        assertThat(read.get("followUps").get(0).get("done").asBoolean()).isTrue();
    }

    @Test
    void aStepCanBeMadeToo() throws Exception {
        String user = register();
        Branch plan = PlanFixture.branch(mockMvc, objectMapper, user);
        long review = review(user, Map.of("nextActions", LINE));
        Map<String, Object> body = body(review, LINE);
        body.put("kind", "STEP");
        body.put("goalId", plan.goalId());
        send(post("/api/v1/follow-ups"), user, body).andExpect(status().isCreated()).andExpect(jsonPath("$.kind").value("STEP"));
        mockMvc.perform(get("/api/reviews/" + review).header("Authorization", "Bearer " + user))
                .andExpect(jsonPath("$.followUps[0].kind").value("STEP"));
    }

    @Test
    void eachLineIsUndoneOnItsOwnAlsoWhenItIsInTheTopThree() throws Exception {
        String user = register();
        Branch plan = PlanFixture.branch(mockMvc, objectMapper, user);
        long review = review(user, Map.of("draft", true, "nextActions", "One\nTwo"));
        JsonNode one = read(makeTask(user, review, plan.stepId(), "One"));
        read(makeTask(user, review, plan.stepId(), "Two"));
        send(put("/api/reviews/" + review), user, Map.of("reviewType", "WEEKLY", "nextActions", "One\nTwo",
                "topItems", List.of(Map.of("kind", "TASK", "id", one.get("recordId").asLong())))).andExpect(status().isOk());

        mockMvc.perform(delete("/api/v1/follow-ups/" + one.get("id").asLong()).header("Authorization", "Bearer " + user))
                .andExpect(status().isNoContent());
        mockMvc.perform(get("/api/tasks/" + one.get("recordId").asLong()).header("Authorization", "Bearer " + user))
                .andExpect(status().isNotFound());
        mockMvc.perform(get("/api/reviews/" + review).header("Authorization", "Bearer " + user))
                .andExpect(jsonPath("$.topItems.length()").value(0))
                .andExpect(jsonPath("$.followUps.length()").value(1))
                .andExpect(jsonPath("$.followUps[0].line").value("Two"));
    }

    @Test
    void anotherPersonsReviewIsNotFoundAndAnArchivedOneTakesNoAction() throws Exception {
        String owner = register();
        long review = review(owner, Map.of("nextActions", LINE));
        String other = register();
        Branch theirs = PlanFixture.branch(mockMvc, objectMapper, other);
        makeTask(other, review, theirs.stepId(), LINE).andExpect(status().isNotFound());
        mockMvc.perform(get("/api/v1/follow-ups").param("sourceType", "REVIEW").param("sourceId", String.valueOf(review))
                .header("Authorization", "Bearer " + other)).andExpect(status().isNotFound());

        Branch own = PlanFixture.branch(mockMvc, objectMapper, owner);
        mockMvc.perform(delete("/api/reviews/" + review).header("Authorization", "Bearer " + owner)).andExpect(status().isNoContent());
        makeTask(owner, review, own.stepId(), LINE).andExpect(status().isBadRequest());
    }

    @Test
    void deletingTheReviewForGoodKeepsItsTask() throws Exception {
        String user = register();
        Branch plan = PlanFixture.branch(mockMvc, objectMapper, user);
        long review = review(user, Map.of("nextActions", LINE));
        long task = read(makeTask(user, review, plan.stepId(), LINE)).get("recordId").asLong();
        mockMvc.perform(delete("/api/reviews/" + review).header("Authorization", "Bearer " + user));
        mockMvc.perform(delete("/api/reviews/" + review + "/permanent").header("Authorization", "Bearer " + user)).andExpect(status().isNoContent());
        mockMvc.perform(get("/api/tasks/" + task).header("Authorization", "Bearer " + user)).andExpect(status().isOk());
        mockMvc.perform(get("/api/v1/follow-ups").header("Authorization", "Bearer " + user)).andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void theNextWeekStartsWithWhatWasPlanned() throws Exception {
        String user = register();
        Branch plan = PlanFixture.branch(mockMvc, objectMapper, user);
        LocalDate lastWeek = MONDAY.minusWeeks(1);
        long review = review(user, Map.of("weekStart", lastWeek.toString(), "nextActions", LINE, "nextWeekFocus", "Finish the draft"));
        makeTask(user, review, plan.stepId(), LINE).andExpect(status().isCreated());

        mockMvc.perform(get("/api/reviews/period").param("type", "WEEKLY").header("Authorization", "Bearer " + user))
                .andExpect(jsonPath("$.previous.id").value(review))
                .andExpect(jsonPath("$.previous.nextActions").value(LINE))
                .andExpect(jsonPath("$.previous.followUps[0].done").value(false));
        mockMvc.perform(get("/api/reviews/period").param("type", "MONTHLY").header("Authorization", "Bearer " + user))
                .andExpect(jsonPath("$.previous").isEmpty());

        // FR-108-07: the focus shows for its week, and not a week later.
        focus(user, TODAY, "Finish the draft");
        focus(user, TODAY.plusWeeks(1), null);
        // An unfinished review says nothing yet.
        jdbc.update("update reviews set draft = true where id = ?", review);
        focus(user, TODAY, null);
    }

    private void focus(String user, LocalDate date, String expected) throws Exception {
        JsonNode day = read(mockMvc.perform(get("/api/daily-plan").param("date", date.toString()).header("Authorization", "Bearer " + user))
                .andExpect(status().isOk()));
        assertThat(day.get("weekFocus").isNull() ? null : day.get("weekFocus").asString()).isEqualTo(expected);
    }

    private long review(String user, Map<String, Object> fields) throws Exception {
        Map<String, Object> body = new HashMap<>(fields);
        body.put("reviewType", "WEEKLY");
        return read(send(post("/api/reviews"), user, body).andExpect(status().isCreated())).get("id").asLong();
    }

    private static Map<String, Object> body(long review, String line) {
        return new HashMap<>(Map.of("sourceType", "REVIEW", "sourceId", review, "kind", "TASK", "title", line, "owner", "Me",
                "priority", "MEDIUM", "date", TODAY.plusDays(7).toString(), "sourceText", line));
    }

    private ResultActions makeTask(String user, long review, long step, String line) throws Exception {
        Map<String, Object> body = body(review, line);
        body.put("stepId", step);
        return send(post("/api/v1/follow-ups"), user, body);
    }

    private ResultActions send(MockHttpServletRequestBuilder request, String user, Object body) throws Exception {
        return mockMvc.perform(request.header("Authorization", "Bearer " + user).contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(body)));
    }

    private JsonNode read(ResultActions result) throws Exception {
        return objectMapper.readTree(result.andReturn().getResponse().getContentAsString());
    }

    private String register() throws Exception {
        String email = "v108-" + System.nanoTime() + "@example.com";
        String response = mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("fullName", "Dara", "email", email, "password", "Steady-Harbor-Lamp-42"))))
                .andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(response).get("token").asString();
    }
}
