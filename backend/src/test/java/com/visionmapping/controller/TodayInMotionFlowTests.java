package com.visionmapping.controller;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.ZoneId;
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
import tools.jackson.databind.ObjectMapper;

/**
 * V55 (BRD 55): Today's groups in motion, one per item (FR-55-03), the Focus
 * (FR-55-07), the load (FR-55-08), the week (FR-55-11) and Customise Today
 * (FR-55-12, FR-55-13), each the owner's own.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
// The test changes rows behind the app, which the app itself never does, so nothing is kept (V130).
@org.springframework.test.context.TestPropertySource(properties = "spring.cache.type=none")
class TodayInMotionFlowTests {

    private static final LocalDate TODAY = LocalDate.now();
    private static final String ZONE = ZoneId.systemDefault().getId();

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Test
    void eachItemSitsInOneGroupAndStuckAndWaitingLeaveTheToDoList() throws Exception {
        String token = registerAndToken("motion");
        long goalId = goal(token, dream(token, "So my family has a home of its own.\nSecond line."));
        long due = step(token, goalId, "Due today", TODAY);
        long late = step(token, goalId, "Late two days", TODAY.plusDays(30));
        jdbcTemplate.update("update vision_steps set target_date = ? where id = ?", TODAY.minusDays(2), late);
        long started = step(token, goalId, "Started, due Friday", TODAY.plusDays(4));
        jdbcTemplate.update("update vision_steps set status = 'IN_PROGRESS' where id = ?", started);
        step(token, goalId, "Coming up", TODAY.plusDays(3));
        step(token, goalId, "Too far", TODAY.plusDays(12));
        long blocked = step(token, goalId, "Blocked and late", TODAY.plusDays(30));
        jdbcTemplate.update("update vision_steps set status = 'BLOCKED', target_date = ? where id = ?", TODAY.minusDays(1), blocked);
        long helperId = idOf(send(post("/api/helpers"), token, Map.of("category", "MONEY", "kind", "PERSON", "name", "Bank adviser")));
        long otherHelper = idOf(send(post("/api/helpers"), token, Map.of("category", "MONEY", "kind", "PERSON", "name", "Uncle")));
        long obstacleId = idOf(send(post("/api/obstacles"), token, Map.of("title", "Need a guarantor", "obstacleType", "MONEY",
                "severity", "HIGH", "status", "OPEN", "relatedStepId", blocked,
                "helpers", List.of(Map.of("helperId", helperId, "helpStatus", "ASKED"), Map.of("helperId", otherHelper)))));
        long waitingStep = step(token, goalId, "Waiting on the bank", TODAY.plusDays(30));
        long waiting = task(token, waitingStep, "Hear back from the bank", TODAY.plusDays(1));
        jdbcTemplate.update("update task_items set status = 'WAITING', next_action = 'Call on Wednesday' where id = ?", waiting);
        long partnerId = idOf(send(post("/api/partners"), token, Map.of("name", "Bank", "supportType", "FINANCIAL", "status", "CONTACTED")));
        long messageId = idOf(send(post("/api/communication-messages"), token, Map.of("partnerId", partnerId, "subject", "Loan",
                "status", "SENT", "relatedTaskId", waiting, "followUpDate", TODAY.plusDays(2).toString())));
        jdbcTemplate.update("update vision_steps set estimated_hours = 2 where id = ?", due);
        jdbcTemplate.update("update app_users set plan_hours_per_week = 15 where id = (select user_id from vision_steps where id = ?)", due);

        plan(token, TODAY)
                .andExpect(jsonPath("$.dueToday.length()").value(1))
                .andExpect(jsonPath("$.dueToday[0].id").value(due))
                .andExpect(jsonPath("$.dueToday[0].details.dreamWhy").value("So my family has a home of its own."))
                .andExpect(jsonPath("$.late.length()").value(1))
                .andExpect(jsonPath("$.late[0].id").value(late))
                .andExpect(jsonPath("$.groups.stuck.length()").value(1))
                .andExpect(jsonPath("$.groups.stuck[0].id").value(blocked))
                .andExpect(jsonPath("$.groups.stuck[0].overdue").value(true))
                .andExpect(jsonPath("$.groups.stuck[0].details.blockerReason").value("Need a guarantor"))
                .andExpect(jsonPath("$.groups.stuck[0].details.obstacleId").value(obstacleId))
                .andExpect(jsonPath("$.groups.stuck[0].details.helpers").value(2))
                .andExpect(jsonPath("$.groups.stuck[0].details.helpersAsked").value(1))
                .andExpect(jsonPath("$.groups.waiting.length()").value(1))
                .andExpect(jsonPath("$.groups.waiting[0].id").value(waiting))
                .andExpect(jsonPath("$.groups.waiting[0].details.nextAction").value("Call on Wednesday"))
                .andExpect(jsonPath("$.groups.waiting[0].details.followUpDate").value(TODAY.plusDays(2).toString()))
                .andExpect(jsonPath("$.groups.waiting[0].details.followUpMessageId").value(messageId))
                .andExpect(jsonPath("$.groups.inProgress.length()").value(1))
                .andExpect(jsonPath("$.groups.inProgress[0].id").value(started))
                .andExpect(jsonPath("$.groups.comingUp.length()").value(1))
                .andExpect(jsonPath("$.groups.comingUp[0].title").value("Coming up"))
                .andExpect(jsonPath("$.load.plannedHours").value(2.0))
                .andExpect(jsonPath("$.load.unestimated").value(1))
                .andExpect(jsonPath("$.load.dailyHours").value(3.0))
                .andExpect(jsonPath("$.focusPlanned").value(false))
                .andExpect(jsonPath("$.week.length()").value(7))
                .andExpect(jsonPath("$.week[0].date").value(TODAY.with(DayOfWeek.MONDAY).toString()));
    }

    @Test
    void theFocusHoldsUpToThreeOwnItemsInOrderAndYesterdaysUnfinishedOnesComeBack() throws Exception {
        String token = registerAndToken("focus");
        String stranger = registerAndToken("focus-stranger");
        long goalId = goal(token, dream(token, null));
        long first = step(token, goalId, "First", TODAY);
        long late = step(token, goalId, "Late", TODAY.plusDays(30));
        jdbcTemplate.update("update vision_steps set target_date = ? where id = ?", TODAY.minusDays(3), late);
        long later = step(token, goalId, "Next month", TODAY.plusDays(30));
        long fourth = step(token, goalId, "Fourth", TODAY);

        focus(stranger, TODAY, List.of(ref("STEP", first))).andExpect(status().isNotFound());
        focus(token, TODAY, List.of(ref("STEP", first), ref("STEP", late), ref("STEP", later), ref("STEP", fourth)))
                .andExpect(status().isBadRequest());
        focus(token, TODAY, List.of(ref("STEP", later), ref("STEP", late), ref("STEP", first))).andExpect(status().isNoContent());

        plan(token, TODAY)
                .andExpect(jsonPath("$.focusPlanned").value(true))
                .andExpect(jsonPath("$.groups.focus.length()").value(3))
                .andExpect(jsonPath("$.groups.focus[0].id").value(later))
                .andExpect(jsonPath("$.groups.focus[1].id").value(late))
                .andExpect(jsonPath("$.groups.focus[1].overdue").value(true))
                .andExpect(jsonPath("$.groups.focusTotal").value(3))
                .andExpect(jsonPath("$.groups.focusDone").value(0))
                .andExpect(jsonPath("$.late.length()").value(0))
                .andExpect(jsonPath("$.dueToday.length()").value(1))
                .andExpect(jsonPath("$.dueToday[0].id").value(fourth));

        // Finishing one counts it done; the rest are offered again tomorrow (BR-55-13).
        send(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch("/api/steps/" + first + "/status"), token,
                Map.of("status", "COMPLETED", "manualOverride", false)).andExpect(status().isOk());
        plan(token, TODAY)
                .andExpect(jsonPath("$.groups.focus.length()").value(2))
                .andExpect(jsonPath("$.groups.focusDone").value(1));
        plan(token, TODAY.plusDays(1))
                .andExpect(jsonPath("$.focusPlanned").value(false))
                .andExpect(jsonPath("$.yesterdayFocus.length()").value(2))
                .andExpect(jsonPath("$.yesterdayFocus[0].id").value(later));

        focus(token, TODAY, List.of()).andExpect(status().isNoContent());
        plan(token, TODAY).andExpect(jsonPath("$.focusPlanned").value(false));
    }

    @Test
    void catchUpKnowsHowLongTheUserHasBeenAway() throws Exception {
        // V71 (FR-71-09): whole days since the last plan activity.
        String token = registerAndToken("away");
        long goalId = goal(token, dream(token, "To finish what I start."));
        long stepId = step(token, goalId, "Old step", TODAY.plusDays(30));
        plan(token, TODAY).andExpect(jsonPath("$.daysSinceActivity").value(0));
        plan(token, TODAY.plusDays(4)).andExpect(jsonPath("$.daysSinceActivity").value(4));
        jdbcTemplate.update("update vision_steps set updated_at = ? where id = ?",
                java.sql.Timestamp.from(TODAY.minusDays(5).atStartOfDay(ZoneId.of(ZONE)).plusHours(12).toInstant()), stepId);
        plan(token, TODAY).andExpect(jsonPath("$.daysSinceActivity").value(5));
    }

    @Test
    void customiseTodayIsKeptOnTheUser() throws Exception {
        String token = registerAndToken("today-prefs");
        mockMvc.perform(get("/api/today-preferences").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.hiddenBlocks.length()").value(0))
                // V71 (Q-71-01): a new account opens Today first.
                .andExpect(jsonPath("$.startOnToday").value(true));
        send(put("/api/today-preferences"), token, Map.of("hiddenBlocks", List.of("HABITS", "NOPE"), "startOnToday", true))
                .andExpect(status().isBadRequest());
        // V71 (FR-71-03): the Daily Log card is a block too.
        send(put("/api/today-preferences"), token, Map.of("hiddenBlocks", List.of("WEEK", "HABITS", "HABITS", "DAILY_LOG"), "startOnToday", false))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.hiddenBlocks[0]").value("DAILY_LOG"))
                .andExpect(jsonPath("$.hiddenBlocks[1]").value("HABITS"))
                .andExpect(jsonPath("$.hiddenBlocks[2]").value("WEEK"))
                .andExpect(jsonPath("$.startOnToday").value(false));
        mockMvc.perform(get("/api/today-preferences").header("Authorization", "Bearer " + token))
                .andExpect(jsonPath("$.hiddenBlocks.length()").value(3))
                .andExpect(jsonPath("$.startOnToday").value(false));
    }

    private ResultActions plan(String token, LocalDate date) throws Exception {
        return mockMvc.perform(get("/api/daily-plan").param("date", date.toString()).param("tz", ZONE)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());
    }

    private ResultActions focus(String token, LocalDate date, List<Map<String, Object>> items) throws Exception {
        return send(put("/api/daily-plan/" + date + "/focus"), token, Map.of("items", items));
    }

    private static Map<String, Object> ref(String kind, long id) {
        return Map.of("kind", kind, "id", id);
    }

    private long dream(String token, String whyImportant) throws Exception {
        long areaId = idOf(send(post("/api/vision-areas"), token, Map.of("name", "Home", "priority", "HIGH", "status", "ACTIVE")));
        Map<String, Object> body = new HashMap<>(Map.of("visionAreaId", areaId, "title", "Own a home", "dreamType", "LONG_TERM",
                "priority", "MEDIUM", "status", "IDEA", "moonshot", false, "scheduleMode", "BOTTOM_UP"));
        body.put("whyImportant", whyImportant);
        return idOf(send(post("/api/dreams"), token, body));
    }

    private long goal(String token, long dreamId) throws Exception {
        return idOf(send(post("/api/goals"), token, Map.of("dreamId", dreamId, "title", "A goal", "priority", "MEDIUM",
                "status", "NOT_STARTED", "moonshot", false, "scheduleMode", "BOTTOM_UP")));
    }

    private long step(String token, long goalId, String title, LocalDate date) throws Exception {
        return idOf(send(post("/api/steps"), token, Map.of("goalId", goalId, "title", title, "owner", "Me", "sequenceNumber", 1,
                "complex", false, "priority", "MEDIUM", "status", "NOT_STARTED", "targetDate", date.toString())));
    }

    private long task(String token, long stepId, String title, LocalDate due) throws Exception {
        return idOf(send(post("/api/tasks"), token, Map.of("stepId", stepId, "title", title, "owner", "Me", "priority", "MEDIUM",
                "dueDate", due.toString(), "status", "NOT_STARTED", "progressPercent", 0)));
    }

    private ResultActions send(MockHttpServletRequestBuilder request, String token, Object body) throws Exception {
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
                                "fullName", "V55 Test User",
                                "email", prefix + "-" + System.nanoTime() + "@example.com",
                                "password", "Steady-Harbor-Lamp-42"))))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(content).get("token").asString();
    }
}
