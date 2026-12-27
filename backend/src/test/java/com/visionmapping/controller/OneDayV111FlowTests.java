package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.visionmapping.support.PlanFixture;
import com.visionmapping.support.TravelClock;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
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

/**
 * V111 (WP1, AC-111-01 to AC-111-05): one saved time zone decides the person's
 * day on every page, whatever the server's. The server's clock stands on UTC
 * and is set to chosen hours in places east and west of it.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class OneDayV111FlowTests {

    /** A Wednesday in the middle of a month, still winter time in London and New York. */
    private static final LocalDate WEDNESDAY = LocalDate.of(2027, 1, 13);
    private static final TravelClock TRAVEL = new TravelClock(Instant.parse("2027-01-13T12:00:00Z"));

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

    @ParameterizedTest
    @CsvSource({
        "Asia/Phnom_Penh, 6", "Asia/Phnom_Penh, 12", "Asia/Phnom_Penh, 18", "Asia/Phnom_Penh, 23",
        "America/New_York, 6", "America/New_York, 12", "America/New_York, 18", "America/New_York, 23",
        "Europe/London, 6", "Europe/London, 12", "Europe/London, 18", "Europe/London, 23"})
    void everyPageAgreesOnWhatIsLateAndDue(String zone, int hour) throws Exception {
        TRAVEL.setTo(WEDNESDAY.atTime(hour, 0), zone);
        String token = person(zone);
        long late = planWithTasks(token);

        agrees(token, WEDNESDAY, 1, 1);
        // Move dates (V112) takes the same item as late.
        long step = read(send(get("/api/tasks/" + late), token, null)).get("stepId").asLong();
        send(post("/api/date-moves/preview"), token, Map.of("kind", "STEP", "itemId", step, "withChildren", true, "onlyLate", true, "days", 1,
                "anchorItem", false)).andExpect(status().isOk())
                .andExpect(jsonPath("$.items[?(@.kind == 'TASK')].id").value((int) late));
        // What is finished now is finished on the person's day.
        send(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch("/api/tasks/" + late + "/status"), token,
                Map.of("status", "COMPLETED")).andExpect(status().isOk());
        send(get("/api/daily-plan").param("date", WEDNESDAY.toString()), token, null)
                .andExpect(jsonPath("$.doneToday.length()").value(1))
                .andExpect(jsonPath("$.week[2].done").value(1));
    }

    @Test
    void aNewDayStartsAtThePersonsMidnightAlsoForStoredAnswers() throws Exception {
        String zone = "Asia/Phnom_Penh";
        TRAVEL.setTo(WEDNESDAY.atTime(23, 59), zone);
        String token = person(zone);
        planWithTasks(token);
        agrees(token, WEDNESDAY, 1, 1);
        // The Dashboard's answer is stored; two minutes later it is Thursday there, and still Wednesday on the server.
        TRAVEL.setTo(WEDNESDAY.plusDays(1).atTime(0, 1), zone);
        agrees(token, WEDNESDAY.plusDays(1), 2, 1);
    }

    @ParameterizedTest
    // The first of a month that is a Monday, and the night London goes to summer time.
    @CsvSource({"2027-02-01, Asia/Phnom_Penh, 2027-02-01", "2027-03-28, Europe/London, 2027-03-22", "2027-11-07, America/New_York, 2027-11-01"})
    void weeksMonthsAndSummerTimeFollowThePerson(LocalDate day, String zone, LocalDate monday) throws Exception {
        TRAVEL.setTo(day.atTime(0, 30), zone);
        String token = person(zone);
        send(get("/api/tasks/week-plan"), token, null).andExpect(jsonPath("$.thisWeek").value(monday.toString()));
        send(get("/api/daily-log"), token, null).andExpect(jsonPath("$.today").value(day.toString()));
        TRAVEL.setTo(day.atTime(23, 30), zone);
        String evening = person(zone);
        send(get("/api/daily-log"), evening, null).andExpect(jsonPath("$.today").value(day.toString()));
    }

    @Test
    void theFirstZoneIsTheBrowsersAndOnlyTheZoneItselfChangesIt() throws Exception {
        TRAVEL.setTo(WEDNESDAY.atTime(9, 0), "UTC");
        String token = register("zone");
        assertThat(zoneOf(token)).isNull();
        saveZone(token, "Asia/Phnom_Penh", true).andExpect(status().isOk()).andExpect(jsonPath("$.timeZone").value("Asia/Phnom_Penh"));
        // A second device asks later: the saved zone stays.
        saveZone(token, "Asia/Tokyo", true).andExpect(jsonPath("$.timeZone").value("Asia/Phnom_Penh"));
        // AC-111-04: on a trip an older client sends the browser's zone with another setting.
        send(put("/api/account/reminders"), token, Map.of("enabled", false, "timeZone", "Asia/Tokyo", "evening", true))
                .andExpect(status().isOk()).andExpect(jsonPath("$.timeZone").value("Asia/Phnom_Penh"));
        send(put("/api/account/reminders"), token, Map.of("enabled", false, "evening", false)).andExpect(status().isOk());
        assertThat(zoneOf(token)).isEqualTo("Asia/Phnom_Penh");
        saveZone(token, "Asia/Tokyo", false).andExpect(jsonPath("$.timeZone").value("Asia/Tokyo"));
        send(get("/api/account/reminders"), token, null).andExpect(jsonPath("$.timeZone").value("Asia/Tokyo"));
        saveZone(token, "Mars/Olympus", false).andExpect(status().isBadRequest());
        assertThat(zoneOf(token)).isEqualTo("Asia/Tokyo");
        assertThat(zoneOf(register("zone-other"))).isNull();
    }

    @Test
    void anotherZoneChangesTheDayAndNoDateInThePlan() throws Exception {
        TRAVEL.setTo(WEDNESDAY.atTime(23, 0), "Europe/London");
        String token = person("Europe/London");
        long late = planWithTasks(token);
        agrees(token, WEDNESDAY, 1, 1);
        saveZone(token, "Asia/Phnom_Penh", false).andExpect(status().isOk());
        agrees(token, WEDNESDAY.plusDays(1), 2, 1);
        send(get("/api/tasks/" + late), token, null).andExpect(jsonPath("$.dueDate").value(WEDNESDAY.minusDays(1).toString()));
    }

    @Test
    void aCoachSeesTheParticipantsDay() throws Exception {
        TRAVEL.setTo(WEDNESDAY.atTime(6, 0), "Asia/Phnom_Penh");
        String adminEmail = email("day-admin");
        register(adminEmail, null);
        jdbc.update("update app_users set role = 'ADMIN' where email = ?", adminEmail);
        String coachEmail = email("day-coach");
        register(coachEmail, null);
        JsonNode cohort = read(send(post("/api/admin/cohorts"), login(adminEmail), Map.of("name", "Day", "coachEmail", coachEmail)));
        String participantEmail = email("day-participant");
        String participant = register(participantEmail, cohort.get("joinCode").asString());
        saveZone(participant, "Asia/Phnom_Penh", false).andExpect(status().isOk());
        PlanFixture.Branch branch = PlanFixture.branch(mockMvc, objectMapper, participant);
        // Due on Tuesday: late in Phnom Penh, where it is Wednesday; in London it is still Tuesday evening.
        task(participant, branch.stepId(), "Due on Tuesday", WEDNESDAY.minusDays(1));
        String coach = login(coachEmail);
        saveZone(coach, "Europe/London", false).andExpect(status().isOk());
        Long id = jdbc.queryForObject("select id from app_users where email = ?", Long.class, participantEmail);
        JsonNode detail = read(send(get("/api/coach/participants/" + id), coach, null).andExpect(status().isOk()));
        assertThat(detail.get("today").asString()).isEqualTo(WEDNESDAY.toString());
        // NFR-111-07: the zone is the participant's own business.
        assertThat(detail.toString()).doesNotContain("Phnom_Penh");
    }

    /** Today, the Dashboard and the menu name the same numbers. */
    private void agrees(String token, LocalDate day, int late, int due) throws Exception {
        send(get("/api/daily-plan").param("date", day.toString()), token, null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.late.length()").value(late))
                .andExpect(jsonPath("$.dueToday.length()").value(due));
        send(get("/api/dashboard"), token, null).andExpect(status().isOk()).andExpect(jsonPath("$.overdueTasks").value(late));
        send(get("/api/nav/attention"), token, null).andExpect(status().isOk()).andExpect(jsonPath("$.today").value(late + due));
    }

    /** One task each for Tuesday, Wednesday and Thursday; answers the first. */
    private long planWithTasks(String token) throws Exception {
        PlanFixture.Branch branch = PlanFixture.branch(mockMvc, objectMapper, token);
        long first = task(token, branch.stepId(), "Tuesday", WEDNESDAY.minusDays(1));
        task(token, branch.stepId(), "Wednesday", WEDNESDAY);
        task(token, branch.stepId(), "Thursday", WEDNESDAY.plusDays(1));
        return first;
    }

    private long task(String token, long stepId, String title, LocalDate due) throws Exception {
        return PlanFixture.createdId(mockMvc, objectMapper, token, "/api/tasks", Map.of("stepId", stepId, "title", title, "owner", "Me",
                "priority", "MEDIUM", "dueDate", due.toString(), "status", "NOT_STARTED", "progressPercent", 0));
    }

    private String person(String zone) throws Exception {
        String token = register("day");
        saveZone(token, zone, false).andExpect(status().isOk());
        return token;
    }

    private ResultActions saveZone(String token, String zone, boolean onlyIfNone) throws Exception {
        return send(put("/api/account/time-zone"), token, Map.of("timeZone", zone, "onlyIfNone", onlyIfNone));
    }

    private String zoneOf(String token) throws Exception {
        JsonNode zone = read(send(get("/api/account/time-zone"), token, null)).get("timeZone");
        return zone == null || zone.isNull() ? null : zone.asString();
    }

    private static String email(String prefix) {
        return prefix + "-" + System.nanoTime() + "@example.com";
    }

    private String register(String prefix) throws Exception {
        return register(email(prefix), null);
    }

    private String register(String email, String joinCode) throws Exception {
        Map<String, Object> body = new HashMap<>(Map.of("fullName", "V111 Test User", "email", email, "password", "Steady-Harbor-Lamp-42"));
        body.put("joinCode", joinCode);
        return token(post("/api/auth/register"), body);
    }

    private String login(String email) throws Exception {
        return token(post("/api/auth/login"), Map.of("email", email, "password", "Steady-Harbor-Lamp-42"));
    }

    private String token(MockHttpServletRequestBuilder request, Map<String, Object> body) throws Exception {
        return objectMapper.readTree(mockMvc.perform(request.contentType(MediaType.APPLICATION_JSON).content(objectMapper.writeValueAsString(body)))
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
