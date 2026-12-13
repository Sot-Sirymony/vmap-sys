package com.visionmapping.controller;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.HashMap;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

/**
 * V52 (BRD 52, FR-52-04, FR-52-15, FR-52-16, FR-52-18, FR-52-22): Today's day
 * groups (late, due today, done today), the next due item, the day's Daily
 * review, a step's completion time and the habit week, each the owner's own.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class TodayUxFlowTests {

    private static final LocalDate TODAY = LocalDate.now();
    private static final String ZONE = ZoneId.systemDefault().getId();

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Test
    void theDayIsSplitIntoLateDueTodayAndDoneToday() throws Exception {
        String token = registerAndToken("today-groups");
        String stranger = registerAndToken("today-stranger");
        long goalId = goal(token, dream(token, "Why it matters"));
        long older = step(token, goalId, "Late a week", TODAY.plusDays(30));
        long newer = step(token, goalId, "Late a day", TODAY.plusDays(30));
        jdbcTemplate.update("update vision_steps set target_date = ? where id = ?", TODAY.minusDays(7), older);
        jdbcTemplate.update("update vision_steps set target_date = ? where id = ?", TODAY.minusDays(1), newer);
        step(token, goalId, "Due today", TODAY);
        long done = step(token, goalId, "Finished", TODAY);
        step(token, goalId, "Next one", TODAY.plusDays(2));
        step(token, goalId, "Much later", TODAY.plusDays(9));
        send(patch("/api/steps/" + done + "/status"), token, Map.of("status", "COMPLETED", "manualOverride", false))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/daily-plan").param("date", TODAY.toString()).param("tz", ZONE)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.late.length()").value(2))
                .andExpect(jsonPath("$.late[0].title").value("Late a week"))
                .andExpect(jsonPath("$.late[1].title").value("Late a day"))
                .andExpect(jsonPath("$.dueToday.length()").value(1))
                .andExpect(jsonPath("$.dueToday[0].title").value("Due today"))
                .andExpect(jsonPath("$.dueToday[0].progressPercent").value(0))
                .andExpect(jsonPath("$.doneToday.length()").value(1))
                .andExpect(jsonPath("$.doneToday[0].title").value("Finished"))
                .andExpect(jsonPath("$.nextDue.title").value("Next one"))
                .andExpect(jsonPath("$.dailyReviewId").doesNotExist());

        mockMvc.perform(get("/api/daily-plan").param("date", TODAY.toString()).header("Authorization", "Bearer " + stranger))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.doneToday.length()").value(0))
                .andExpect(jsonPath("$.nextDue").doesNotExist());
    }

    @Test
    void reopeningAStepTakesItOutOfDoneToday() throws Exception {
        String token = registerAndToken("today-reopen");
        long goalId = goal(token, dream(token, "Why it matters"));
        long stepId = step(token, goalId, "Ticked by mistake", TODAY);
        send(patch("/api/steps/" + stepId + "/status"), token, Map.of("status", "COMPLETED", "manualOverride", false))
                .andExpect(status().isOk());
        send(patch("/api/steps/" + stepId + "/status"), token, Map.of("status", "NOT_STARTED", "manualOverride", false))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/daily-plan").param("date", TODAY.toString()).param("tz", "Not/AZone")
                        .header("Authorization", "Bearer " + token))
                .andExpect(jsonPath("$.doneToday.length()").value(0))
                .andExpect(jsonPath("$.dueToday[0].title").value("Ticked by mistake"));
    }

    @Test
    void aCompletedTaskAndTheDaysDailyReviewShow() throws Exception {
        String token = registerAndToken("today-close");
        long goalId = goal(token, dream(token, "Why it matters"));
        long holder = step(token, goalId, "Holder", TODAY.plusDays(30));
        Map<String, Object> task = new HashMap<>(Map.of("stepId", holder, "title", "Quick task", "owner", "Me",
                "priority", "HIGH", "dueDate", TODAY.toString(), "status", "COMPLETED", "progressPercent", 100));
        send(post("/api/tasks"), token, task).andExpect(status().isCreated());
        long reviewId = idOf(send(post("/api/reviews"), token,
                Map.of("reviewType", "DAILY", "reviewDate", TODAY.atTime(18, 0).toString(), "summary", "Good day")));

        mockMvc.perform(get("/api/daily-plan").param("date", TODAY.toString()).param("tz", ZONE)
                        .header("Authorization", "Bearer " + token))
                .andExpect(jsonPath("$.doneToday[0].title").value("Quick task"))
                .andExpect(jsonPath("$.doneToday[0].kind").value("TASK"))
                .andExpect(jsonPath("$.dailyReviewId").value(reviewId));
        mockMvc.perform(get("/api/daily-plan").param("date", TODAY.plusDays(1).toString()).header("Authorization", "Bearer " + token))
                .andExpect(jsonPath("$.dailyReviewId").doesNotExist());
    }

    @Test
    void aCheckInNoteSavesWithoutAScore() throws Exception {
        String token = registerAndToken("today-note");
        send(put("/api/attitude-checkins/" + TODAY), token, Map.of("note", "Slow start"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.note").value("Slow start"))
                .andExpect(jsonPath("$.score").doesNotExist());
        send(put("/api/attitude-checkins/" + TODAY), token, Map.of("score", 3, "note", "Slow start"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.score").value(3));
    }

    @Test
    void aHabitShowsItsLastSevenDays() throws Exception {
        String token = registerAndToken("today-habit");
        long habitId = idOf(send(post("/api/habits?date=" + TODAY), token, Map.of("name", "Walk")));
        send(put("/api/habits/" + habitId + "/checks/" + TODAY), token, Map.of()).andExpect(status().isOk());
        send(put("/api/habits/" + habitId + "/checks/" + TODAY.minusDays(2)), token, Map.of()).andExpect(status().isOk());

        mockMvc.perform(get("/api/daily-plan").param("date", TODAY.toString()).header("Authorization", "Bearer " + token))
                .andExpect(jsonPath("$.habits[0].lastSevenDays.length()").value(7))
                .andExpect(jsonPath("$.habits[0].lastSevenDays[6]").value(true))
                .andExpect(jsonPath("$.habits[0].lastSevenDays[5]").value(false))
                .andExpect(jsonPath("$.habits[0].lastSevenDays[4]").value(true));
    }

    private long dream(String token, String whyImportant) throws Exception {
        long areaId = idOf(send(post("/api/vision-areas"), token, Map.of("name", "Career", "priority", "HIGH", "status", "ACTIVE")));
        Map<String, Object> body = new HashMap<>(Map.of("visionAreaId", areaId, "title", "A dream", "dreamType", "LONG_TERM",
                "priority", "MEDIUM", "status", "IDEA", "moonshot", false, "scheduleMode", "BOTTOM_UP"));
        body.put("whyImportant", whyImportant);
        return idOf(send(post("/api/dreams"), token, body));
    }

    private long goal(String token, long dreamId) throws Exception {
        return idOf(send(post("/api/goals"), token, Map.of("dreamId", dreamId, "title", "A goal", "priority", "MEDIUM",
                "status", "NOT_STARTED", "moonshot", false, "scheduleMode", "BOTTOM_UP")));
    }

    private long step(String token, long goalId, String title, LocalDate date) throws Exception {
        return idOf(send(post("/api/steps"), token, stepBody(goalId, title, "Me", date.toString())));
    }

    private Map<String, Object> stepBody(long goalId, String title, String owner, String targetDate) {
        Map<String, Object> body = new HashMap<>(Map.of("goalId", goalId, "title", title, "sequenceNumber", 1,
                "complex", false, "priority", "MEDIUM", "status", "NOT_STARTED"));
        body.put("owner", owner);
        body.put("targetDate", targetDate);
        return body;
    }

    private ResultActions send(org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder request, String token, Object body) throws Exception {
        return mockMvc.perform(request
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(body)));
    }

    private long idOf(ResultActions result) throws Exception {
        String content = result.andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(content).get("id").asLong();
    }

    private String registerAndToken(String prefix) throws Exception {
        String content = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "fullName", "V8 Test User",
                                "email", prefix + "-" + System.nanoTime() + "@example.com",
                                "password", "Steady-Harbor-Lamp-42"))))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(content).get("token").asText();
    }
}
