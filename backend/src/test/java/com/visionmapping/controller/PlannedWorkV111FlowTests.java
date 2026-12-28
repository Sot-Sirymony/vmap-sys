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
import com.visionmapping.support.TravelClock;
import java.time.Clock;
import java.time.Instant;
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
import org.springframework.test.context.bean.override.convention.TestBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/** V111 (WP2 to WP4): planned work and coming days on Today, This week's plan with its hours, and the plans in progress. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
// The test changes rows behind the app, which the app itself never does, so nothing is kept (V130).
@org.springframework.test.context.TestPropertySource(properties = "spring.cache.type=none")
class PlannedWorkV111FlowTests {

    /** The week of Monday 11 January 2027. */
    private static final LocalDate MONDAY = LocalDate.of(2027, 1, 11);
    private static final LocalDate TUESDAY = MONDAY.plusDays(1);
    private static final TravelClock TRAVEL = new TravelClock(Instant.parse("2027-01-12T09:00:00Z"));

    @TestBean(name = "clock")
    private Clock clock;

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbc;

    static Clock clock() {
        return TRAVEL;
    }

    @Test
    void plannedWorkStandsFirstInComingUpAndInItsOwnGroupOtherwise() throws Exception {
        String token = register("planned");
        Branch branch = PlanFixture.branch(mockMvc, objectMapper, token);
        long soon = task(token, branch.stepId(), "Due on Friday", TUESDAY.plusDays(3), null, null);
        long planned = task(token, branch.stepId(), "Due in three weeks", TUESDAY.plusWeeks(3), MONDAY, "5");
        long late = task(token, branch.stepId(), "Late and planned", TUESDAY.minusDays(1), MONDAY, null);
        long blocked = task(token, branch.stepId(), "Blocked and planned", TUESDAY.plusWeeks(3), MONDAY, null);
        jdbc.update("update task_items set status = 'BLOCKED' where id = ?", blocked);
        task(token, branch.stepId(), "Planned for next week", TUESDAY.plusWeeks(3), MONDAY.plusWeeks(1), null);
        week(token, List.of(), List.of(branch.stepId()), MONDAY.toString()).andExpect(status().isNoContent());

        JsonNode day = today(token, TUESDAY);
        JsonNode comingUp = day.get("groups").get("comingUp");
        // AC-111-06: planned work first, then what is due soon; the week it was planned for goes with it.
        assertThat(ids(comingUp)).containsExactly(planned, branch.stepId(), soon);
        assertThat(comingUp.get(0).get("plannedThisWeek").asBoolean()).isTrue();
        assertThat(comingUp.get(0).get("plannedWeek").asString()).isEqualTo(MONDAY.toString());
        assertThat(comingUp.get(2).get("plannedThisWeek").asBoolean()).isFalse();
        assertThat(ids(day.get("late"))).containsExactly(late);
        assertThat(day.get("late").get(0).get("plannedThisWeek").asBoolean()).isTrue();
        assertThat(ids(day.get("groups").get("stuck"))).containsExactly(blocked);
        // FR-111-12: the plan adds no hours to the day.
        assertThat(day.get("load").get("plannedHours").asDouble()).isZero();
        assertThat(day.get("load").get("unestimated").asInt()).isOne();

        // Started, it is in In progress, once.
        send(patch("/api/tasks/" + planned + "/status"), token, Map.of("status", "IN_PROGRESS")).andExpect(status().isOk());
        JsonNode started = today(token, TUESDAY);
        assertThat(ids(started.get("groups").get("inProgress"))).containsExactly(planned);
        assertThat(ids(started.get("groups").get("comingUp"))).containsExactly(branch.stepId(), soon);
        // BR-111-3: a past planned week makes nothing late.
        assertThat(ids(today(token, TUESDAY.plusWeeks(1)).get("late"))).doesNotContain(planned);
    }

    @Test
    void comingDaysSayWhatIsDueWithTheirHours() throws Exception {
        String token = register("days");
        Branch branch = PlanFixture.branch(mockMvc, objectMapper, token);
        LocalDate thursday = MONDAY.plusDays(3);
        task(token, branch.stepId(), "One", thursday, null, "4");
        long moved = task(token, branch.stepId(), "Two", thursday, null, "2.5");
        task(token, branch.stepId(), "Three", thursday, null, null);
        task(token, branch.stepId(), "Saturday", MONDAY.plusDays(5), null, "1");
        long done = task(token, branch.stepId(), "Done early", thursday, null, "1");
        send(patch("/api/tasks/" + done + "/status"), token, Map.of("status", "COMPLETED")).andExpect(status().isOk());

        JsonNode day = today(token, TUESDAY);
        assertThat(day.get("week").get(3).get("due").asInt()).isEqualTo(3);
        assertThat(day.get("week").get(0).get("due").asInt()).isZero();
        assertThat(day.get("comingDays").size()).isEqualTo(7);
        assertDay(day.get("comingDays").get(1), thursday, 3, 6.5, 1, true);
        assertDay(day.get("comingDays").get(3), MONDAY.plusDays(5), 1, 1, 0, false);
        assertDay(today(token, thursday).get("dayHours"), thursday, 3, 6.5, 1, true);

        jdbc.update("update task_items set due_date = ? where id = ?", thursday.plusDays(1), moved);
        JsonNode after = today(token, TUESDAY);
        assertThat(after.get("week").get(3).get("due").asInt()).isEqualTo(2);
        assertThat(after.get("week").get(4).get("due").asInt()).isOne();
    }

    @Test
    void theWeeksPlanHasItsHoursItsStepsAndLastWeeksOpenWork() throws Exception {
        String token = register("hours");
        Branch branch = PlanFixture.branch(mockMvc, objectMapper, token);
        long withTasks = branch.stepId();
        jdbc.update("update vision_steps set estimated_hours = 20 where id = ?", withTasks);
        long alone = step(token, branch.goalId(), "Alone");
        jdbc.update("update vision_steps set estimated_hours = 2 where id = ?", alone);
        long noEstimate = step(token, branch.goalId(), "No estimate");
        long dueThisWeek = task(token, withTasks, "Due this week", TUESDAY, null, "3");
        // A step with tasks counts by its open tasks, each once (FR-111-21).
        task(token, withTasks, "Later, of the planned step", TUESDAY.plusWeeks(3), null, "4");
        task(token, withTasks, "Planned for next week", TUESDAY.plusWeeks(3), MONDAY.plusWeeks(1), "8");
        week(token, List.of(), List.of(withTasks, alone, noEstimate), MONDAY.toString()).andExpect(status().isNoContent());

        JsonNode plan = plan(token, null);
        assertThat(plan.get("hours").get("planned").asDouble()).isEqualTo(9);
        assertThat(plan.get("hours").get("unestimated").asInt()).isOne();
        assertThat(plan.get("hours").get("perWeek").isNull()).isTrue();
        jdbc.update("update app_users set plan_hours_per_week = 6 where id = (select user_id from vision_steps where id = ?)", alone);
        assertThat(plan(token, null).get("hours").get("perWeek").asDouble()).isEqualTo(6);
        assertThat(ids(plan.get("steps"))).containsExactly(withTasks, alone, noEstimate);
        assertThat(plan.get("steps").get(0).get("taskCount").asInt()).isEqualTo(3);
        assertThat(plan.get("steps").get(1).get("taskCount").asInt()).isZero();
        assertThat(plan.get("steps").get(1).get("dreamTitle").asString()).isEqualTo("Fixture dream");
        assertThat(plan.get("lastWeekOpen").size()).isZero();

        // FR-111-22, BR-111-5: a new week names what is open, and changes nothing by itself. Work that was only due is not "planned".
        week(token, List.of(dueThisWeek), List.of(), MONDAY.toString()).andExpect(status().isNoContent());
        send(patch("/api/steps/" + alone + "/status"), token, Map.of("status", "COMPLETED", "manualOverride", false)).andExpect(status().isOk());
        TRAVEL.setTo(MONDAY.plusWeeks(1).atTime(8, 0), "UTC");
        try {
            String again = login(token);
            JsonNode next = plan(again, null);
            assertThat(ids(next.get("lastWeekOpen"))).containsExactly(dueThisWeek, withTasks, noEstimate);
            assertThat(next.get("lastWeekOpen").get(0).get("kind").asString()).isEqualTo("TASK");
            assertThat(ids(next.get("steps"))).isEmpty();
            week(again, List.of(dueThisWeek), List.of(), MONDAY.plusWeeks(1).toString()).andExpect(status().isNoContent());
            assertThat(ids(plan(again, null).get("lastWeekOpen"))).containsExactly(withTasks, noEstimate);
            // Another week than the present one names nothing.
            assertThat(plan(again, MONDAY.plusWeeks(2)).get("lastWeekOpen").size()).isZero();
        } finally {
            TRAVEL.setTo(TUESDAY.atTime(9, 0), "UTC");
        }
    }

    @Test
    void aSecondPersonReachesNothing() throws Exception {
        String token = register("owner");
        String stranger = register("stranger");
        Branch branch = PlanFixture.branch(mockMvc, objectMapper, token);
        long task = task(token, branch.stepId(), "Mine", TUESDAY, MONDAY, "3");
        send(put("/api/ai/plan/drafts/" + branch.dreamId()), token, draft()).andExpect(status().isOk());

        week(stranger, List.of(), List.of(branch.stepId()), MONDAY.toString()).andExpect(status().isNotFound());
        week(stranger, List.of(task), List.of(), "").andExpect(status().isNotFound());
        week(stranger, List.of(), List.of(999_999_999L), "").andExpect(status().isNotFound());
        week(token, List.of(), List.of(), MONDAY.toString()).andExpect(status().isBadRequest());
        assertThat(plan(stranger, null).get("tasks").size()).isZero();
        assertThat(read(send(get("/api/ai/plan/drafts"), stranger, null)).size()).isZero();
        assertThat(ids(plan(token, null).get("tasks"))).containsExactly(task);
    }

    @Test
    void plansInProgressAreListedWithoutTheirContent() throws Exception {
        String token = register("drafts");
        Branch first = PlanFixture.branch(mockMvc, objectMapper, token);
        Branch second = PlanFixture.branch(mockMvc, objectMapper, token);
        Branch archived = PlanFixture.branch(mockMvc, objectMapper, token);
        assertThat(read(send(get("/api/ai/plan/drafts"), token, null).andExpect(status().isOk())).size()).isZero();
        for (Branch branch : List.of(first, second, archived)) {
            send(put("/api/ai/plan/drafts/" + branch.dreamId()), token, draft()).andExpect(status().isOk());
        }
        jdbc.update("update dreams set is_current = true where id = ?", first.dreamId());
        send(delete("/api/dreams/" + archived.dreamId()), token, null).andExpect(status().is2xxSuccessful());

        JsonNode drafts = read(send(get("/api/ai/plan/drafts"), token, null));
        // The current dream comes first; an archived one's draft is not there (AC-111-16).
        assertThat(drafts.findValuesAsString("dreamId")).containsExactly(String.valueOf(first.dreamId()), String.valueOf(second.dreamId()));
        assertThat(drafts.get(0).get("currentDream").asBoolean()).isTrue();
        assertThat(drafts.get(0).get("stage").asString()).isEqualTo("STEPS");
        assertThat(drafts.get(0).get("newItems").asInt()).isOne();
        assertThat(drafts.get(0).get("updatedAt").asString()).isNotBlank();
        assertThat(drafts.toString()).doesNotContain("Save a deposit");
        // A hidden dream's draft is not there, and an old one neither.
        jdbc.update("update dreams set hidden = true where id = ?", first.dreamId());
        jdbc.update("update plan_builder_drafts set expires_at = ? where dream_id = ?",
                java.sql.Timestamp.from(TRAVEL.instant().minusSeconds(60)), second.dreamId());
        assertThat(read(send(get("/api/ai/plan/drafts"), token, null)).size()).isZero();
    }

    private static void assertDay(JsonNode day, LocalDate date, int due, double hours, int unestimated, boolean workDay) {
        assertThat(day.get("date").asString()).isEqualTo(date.toString());
        assertThat(day.get("due").asInt()).isEqualTo(due);
        assertThat(day.get("plannedHours").asDouble()).isEqualTo(hours);
        assertThat(day.get("unestimated").asInt()).isEqualTo(unestimated);
        assertThat(day.get("workDay").asBoolean()).isEqualTo(workDay);
    }

    private static List<Long> ids(JsonNode rows) {
        return rows.valueStream().map(row -> row.get("id").asLong()).toList();
    }

    private static Map<String, Object> draft() {
        return Map.of("stage", "STEPS", "content", Map.of("goals", List.of(Map.of("key", "g1", "title", "Save a deposit",
                "successCriteria", "Saved", "priority", "HIGH"))));
    }

    private JsonNode today(String token, LocalDate date) throws Exception {
        return read(send(get("/api/daily-plan").param("date", date.toString()), token, null).andExpect(status().isOk()));
    }

    private JsonNode plan(String token, LocalDate week) throws Exception {
        MockHttpServletRequestBuilder request = get("/api/tasks/week-plan");
        return read(send(week == null ? request : request.param("weekStart", week.toString()), token, null).andExpect(status().isOk()));
    }

    private ResultActions week(String token, List<Long> tasks, List<Long> steps, String week) throws Exception {
        return send(patch("/api/tasks/planned-week"), token, Map.of("taskIds", tasks, "stepIds", steps, "plannedWeek", week));
    }

    private long step(String token, long goalId, String title) throws Exception {
        return PlanFixture.createdId(mockMvc, objectMapper, token, "/api/steps", Map.of("goalId", goalId, "title", title, "owner", "Me",
                "sequenceNumber", 2, "complex", false, "priority", "MEDIUM", "status", "NOT_STARTED", "targetDate", TUESDAY.plusMonths(1).toString()));
    }

    private long task(String token, long stepId, String title, LocalDate due, LocalDate plannedWeek, String hours) throws Exception {
        Map<String, Object> body = new HashMap<>(Map.of("stepId", stepId, "title", title, "owner", "Me", "priority", "MEDIUM",
                "dueDate", due.toString(), "status", "NOT_STARTED", "progressPercent", 0));
        if (plannedWeek != null) {
            body.put("plannedWeek", plannedWeek.toString());
        }
        body.put("estimatedHours", hours);
        return PlanFixture.createdId(mockMvc, objectMapper, token, "/api/tasks", body);
    }

    private final Map<String, String> emails = new HashMap<>();

    private String register(String prefix) throws Exception {
        String email = prefix + "-" + System.nanoTime() + "@example.com";
        String token = token("/api/auth/register", Map.of("fullName", "V111 Test User", "email", email, "password", "Steady-Harbor-Lamp-42"));
        emails.put(token, email);
        return token;
    }

    /** A new session for the person of an old token, after the clock moved. */
    private String login(String token) throws Exception {
        return token("/api/auth/login", Map.of("email", emails.get(token), "password", "Steady-Harbor-Lamp-42"));
    }

    private String token(String path, Map<String, Object> body) throws Exception {
        return objectMapper.readTree(mockMvc.perform(post(path).contentType(MediaType.APPLICATION_JSON).content(objectMapper.writeValueAsString(body)))
                .andExpect(status().is2xxSuccessful()).andReturn().getResponse().getContentAsString()).get("token").asString();
    }

    private ResultActions send(MockHttpServletRequestBuilder request, String token, Object body) throws Exception {
        request.header("Authorization", "Bearer " + token);
        if (body != null) {
            request.contentType(MediaType.APPLICATION_JSON).content(objectMapper.writeValueAsString(body));
        }
        return mockMvc.perform(request);
    }

    private JsonNode read(ResultActions result) throws Exception {
        return objectMapper.readTree(result.andReturn().getResponse().getContentAsString());
    }
}
