package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.HashMap;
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

/** V9 Phase 1: cohorts, join codes, the coach workspace and its access rules (D-6, D-7, D-8). */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class CoachingFlowTests {

    private static final String PASSWORD = "Steady-Harbor-Lamp-42";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Test
    void onlyAnAdminManagesCohortsAndNamingACoachMakesThemOne() throws Exception {
        String admin = admin();
        String coachEmail = email("coach");
        register(coachEmail, null);
        String user = register(email("user"), null);

        send(post("/api/admin/cohorts"), user, Map.of("name", "Pilot")).andExpect(status().isForbidden());
        send(post("/api/admin/cohorts"), admin, Map.of("name", "Pilot", "coachEmail", "nobody@example.com"))
                .andExpect(status().isBadRequest());
        JsonNode cohort = read(send(post("/api/admin/cohorts"), admin, Map.of("name", "Pilot", "coachEmail", coachEmail.toUpperCase()))
                .andExpect(status().isCreated()));

        assertThat(cohort.get("joinCode").asString()).matches("[A-HJ-NP-Z2-9]{8}");
        assertThat(cohort.get("coachEmail").asString()).isEqualTo(coachEmail);
        assertThat(jdbcTemplate.queryForObject("select role from app_users where email = ?", String.class, coachEmail)).isEqualTo("COACH");

        String oldCode = cohort.get("joinCode").asString();
        JsonNode renewed = read(mockMvc.perform(post("/api/admin/cohorts/" + cohort.get("id").asLong() + "/join-code")
                .header("Authorization", "Bearer " + admin)));
        assertThat(renewed.get("joinCode").asString()).isNotEqualTo(oldCode);
        send(post("/api/cohort/join"), user, Map.of("joinCode", oldCode)).andExpect(status().isBadRequest());
    }

    @Test
    void aJoinCodeWorksAtRegistrationOrLaterAndAWrongOneCreatesNoAccount() throws Exception {
        Cohort cohort = cohortWithCoach();
        String badEmail = email("bad-code");
        mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("fullName", "X", "email", badEmail, "password", PASSWORD, "joinCode", "NOPE1234"))))
                .andExpect(status().isBadRequest());
        assertThat(jdbcTemplate.queryForObject("select count(*) from app_users where email = ?", Integer.class, badEmail)).isZero();

        String early = register(email("early"), cohort.code.toLowerCase());
        mockMvc.perform(get("/api/cohort").header("Authorization", "Bearer " + early))
                .andExpect(jsonPath("$.cohortName").value("Cohort " + cohort.code))
                .andExpect(jsonPath("$.coachName").value("Coach"))
                .andExpect(jsonPath("$.shareJournalsWithCoach").value(false));

        String late = register(email("late"), null);
        send(post("/api/cohort/join"), late, Map.of("joinCode", cohort.code)).andExpect(jsonPath("$.cohortId").value(cohort.id));
        mockMvc.perform(post("/api/cohort/leave").header("Authorization", "Bearer " + late)).andExpect(jsonPath("$.cohortId").doesNotExist());
    }

    @Test
    void aCoachSeesOnlyTheirOwnCohortAndOthersSeeNothing() throws Exception {
        Cohort mine = cohortWithCoach();
        Cohort theirs = cohortWithCoach();
        String participantEmail = email("participant");
        String participant = register(participantEmail, mine.code);
        long dreamId = dream(participant);
        String stranger = register(email("stranger"), theirs.code);
        long participantId = userId(participantEmail);

        JsonNode list = read(mockMvc.perform(get("/api/coach/participants").header("Authorization", "Bearer " + mine.coachToken)));
        assertThat(list).hasSize(1);
        assertThat(list.get(0).get("email").asString()).isEqualTo(participantEmail);
        assertThat(list.get(0).get("metrics").get("metrics")).hasSize(6);

        mockMvc.perform(get("/api/coach/participants/" + participantId).header("Authorization", "Bearer " + mine.coachToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.dreams[0].id").value(dreamId));
        // Another cohort's coach, a participant, and a stranger cannot read it.
        mockMvc.perform(get("/api/coach/participants/" + participantId).header("Authorization", "Bearer " + theirs.coachToken))
                .andExpect(status().isNotFound());
        mockMvc.perform(get("/api/coach/participants").header("Authorization", "Bearer " + stranger)).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/coach/participants/" + participantId).header("Authorization", "Bearer " + participant))
                .andExpect(status().isForbidden());

        // Archiving the cohort ends the coach's access.
        mockMvc.perform(post("/api/admin/cohorts/" + mine.id + "/archive").header("Authorization", "Bearer " + mine.adminToken))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/coach/participants/" + participantId).header("Authorization", "Bearer " + mine.coachToken))
                .andExpect(status().isNotFound());
    }

    /**
     * V10 (SEC-01-04): a coach reads a participant only through the coach
     * workspace. The participant's own endpoints treat the coach as any other
     * user, so the coach can neither read nor change the records there.
     */
    @Test
    void aCoachCannotReadOrChangeAParticipantsRecordsThroughTheirEndpoints() throws Exception {
        Cohort cohort = cohortWithCoach();
        String participant = register(email("guarded"), cohort.code);
        long dreamId = dream(participant);
        String coach = "Bearer " + cohort.coachToken;

        mockMvc.perform(get("/api/dreams/" + dreamId).header("Authorization", coach)).andExpect(status().isNotFound());
        send(patch("/api/dreams/" + dreamId + "/status"), cohort.coachToken, Map.of("status", "PAUSED"))
                .andExpect(status().isNotFound());
        mockMvc.perform(delete("/api/dreams/" + dreamId).header("Authorization", coach)).andExpect(status().isNotFound());

        mockMvc.perform(get("/api/dreams/" + dreamId).header("Authorization", "Bearer " + participant))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ACTIVE"))
                .andExpect(jsonPath("$.archived").value(false));
    }

    @Test
    void journalsStayPrivateUntilTheParticipantSharesThem() throws Exception {
        Cohort cohort = cohortWithCoach();
        String participantEmail = email("journal");
        String participant = register(participantEmail, cohort.code);
        send(post("/api/fear-entries"), participant, Map.of("fear", "Nobody buys it", "worstCase", "Lose a month", "likelihood", "MEDIUM", "firstTest", "Ask five people"))
                .andExpect(status().isCreated());
        long participantId = userId(participantEmail);

        mockMvc.perform(get("/api/coach/participants/" + participantId).header("Authorization", "Bearer " + cohort.coachToken))
                .andExpect(jsonPath("$.journalsShared").value(false))
                .andExpect(jsonPath("$.fearEntries").doesNotExist())
                .andExpect(jsonPath("$.attitudeCheckIns").doesNotExist());

        send(put("/api/cohort/sharing"), participant, Map.of("shareJournalsWithCoach", true)).andExpect(status().isOk());
        mockMvc.perform(get("/api/coach/participants/" + participantId).header("Authorization", "Bearer " + cohort.coachToken))
                .andExpect(jsonPath("$.journalsShared").value(true))
                .andExpect(jsonPath("$.fearEntries[0].fear").value("Nobody buys it"));
    }

    @Test
    void aCoachCommentsOnTheParticipantsOwnPlanAndOnlyTheyReadIt() throws Exception {
        Cohort cohort = cohortWithCoach();
        String participantEmail = email("commented");
        String participant = register(participantEmail, cohort.code);
        long dreamId = dream(participant);
        String other = register(email("other"), null);
        long otherDream = dream(other);
        long participantId = userId(participantEmail);
        String path = "/api/coach/participants/" + participantId + "/comments";

        send(post(path), cohort.coachToken, Map.of("targetType", "DREAM", "targetId", otherDream, "body", "Hi"))
                .andExpect(status().isBadRequest());
        long commentId = read(send(post(path), cohort.coachToken, Map.of("targetType", "DREAM", "targetId", dreamId, "body", " Clear why. "))
                .andExpect(status().isCreated())).get("id").asLong();
        send(post(path), cohort.coachToken, Map.of("targetType", "GENERAL", "body", "Good first week")).andExpect(status().isCreated());

        mockMvc.perform(get("/api/coach-comments").header("Authorization", "Bearer " + participant))
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[1].targetTitle").value("Own a home"))
                .andExpect(jsonPath("$[1].body").value("Clear why."))
                .andExpect(jsonPath("$[1].coachName").value("Coach"));
        mockMvc.perform(post("/api/coach-comments/" + commentId + "/read").header("Authorization", "Bearer " + other))
                .andExpect(status().isNotFound());
        mockMvc.perform(post("/api/coach-comments/" + commentId + "/read").header("Authorization", "Bearer " + participant))
                .andExpect(jsonPath("$.readAt").exists());
    }

    @Test
    void aCoachRatesThePitchTheParticipantSeesItAndAChangedPitchClearsIt() throws Exception {
        Cohort cohort = cohortWithCoach();
        String participantEmail = email("pitcher");
        String participant = register(participantEmail, cohort.code);
        long participantId = userId(participantEmail);
        String ratingPath = "/api/coach/participants/" + participantId + "/pitch-rating";

        send(put(ratingPath), cohort.coachToken, Map.of("rating", 4)).andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/coach/participants/" + participantId).header("Authorization", "Bearer " + cohort.coachToken))
                .andExpect(jsonPath("$.pitch").doesNotExist());

        // Every earlier module done, so module 11 is open; then the participant saves a pitch.
        jdbcTemplate.update("insert into module_completions (user_id, module_number, completed_at, created_at, updated_at) "
                + "select ?, module_number, current_timestamp, current_timestamp, current_timestamp from learning_modules "
                + "where module_number <> 11", participantId);
        Map<String, String> pitch = Map.of("pitch", "Help me test my menu", "practice", "Said it to my sister", "rating", "3");
        send(put("/api/modules/11/completion"), participant, Map.of("rows", java.util.List.of(pitch))).andExpect(status().isOk());

        send(put(ratingPath), cohort.coachToken, Map.of("rating", 6)).andExpect(status().isBadRequest());
        send(put(ratingPath), register(email("stranger"), null), Map.of("rating", 4)).andExpect(status().isForbidden());
        send(put(ratingPath), cohort.coachToken, Map.of("rating", 4, "feedback", " Lead with what they gain. "))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.coachRating").value(4))
                .andExpect(jsonPath("$.coachName").value("Coach"));

        mockMvc.perform(get("/api/coach/participants/" + participantId).header("Authorization", "Bearer " + cohort.coachToken))
                .andExpect(jsonPath("$.pitch.rows[0].pitch").value("Help me test my menu"))
                .andExpect(jsonPath("$.pitch.coachFeedback").value("Lead with what they gain."));
        mockMvc.perform(get("/api/modules/11").header("Authorization", "Bearer " + participant))
                .andExpect(jsonPath("$.coachRating").value(4))
                .andExpect(jsonPath("$.coachFeedback").value("Lead with what they gain."));

        // Saving the same pitch keeps the rating; a changed pitch needs a new one.
        send(put("/api/modules/11/completion"), participant, Map.of("rows", java.util.List.of(pitch)))
                .andExpect(jsonPath("$.coachRating").value(4));
        Map<String, String> changed = Map.of("pitch", "A sharper ask", "practice", "Recorded it", "rating", "4");
        send(put("/api/modules/11/completion"), participant, Map.of("rows", java.util.List.of(changed)))
                .andExpect(jsonPath("$.coachRating").doesNotExist());
    }

    @Test
    void sevenQuietDaysFlagAParticipantAtRisk() throws Exception {
        Cohort cohort = cohortWithCoach();
        String participantEmail = email("quiet");
        register(participantEmail, cohort.code);
        jdbcTemplate.update("update app_users set created_at = created_at - interval '8' day where email = ?", participantEmail);

        JsonNode row = read(mockMvc.perform(get("/api/coach/participants").header("Authorization", "Bearer " + cohort.coachToken))).get(0);
        assertThat(row.get("atRisk").asBoolean()).isTrue();
        assertThat(row.get("daysInactive").asLong()).isGreaterThanOrEqualTo(7);
    }

    @Test
    void deletingAParticipantOrTheirCoachKeepsEverythingElseWorking() throws Exception {
        Cohort cohort = cohortWithCoach();
        String participantEmail = email("leaving");
        String participant = register(participantEmail, cohort.code);
        long participantId = userId(participantEmail);
        send(post("/api/coach/participants/" + participantId + "/comments"), cohort.coachToken, Map.of("targetType", "GENERAL", "body", "Hi"))
                .andExpect(status().isCreated());

        send(post("/api/account/delete"), cohort.coachToken, Map.of("password", PASSWORD)).andExpect(status().is2xxSuccessful());
        mockMvc.perform(get("/api/coach-comments").header("Authorization", "Bearer " + participant))
                .andExpect(jsonPath("$[0].coachName").doesNotExist());
        mockMvc.perform(get("/api/cohort").header("Authorization", "Bearer " + participant))
                .andExpect(jsonPath("$.coachName").doesNotExist());

        send(post("/api/account/delete"), participant, Map.of("password", PASSWORD)).andExpect(status().is2xxSuccessful());
        assertThat(jdbcTemplate.queryForObject("select count(*) from coach_comments where user_id = ?", Integer.class, participantId)).isZero();
    }

    /** V104 (FR-104-07): the list says when this coach last wrote, and never counts somebody else's comment. */
    @Test
    void theListSaysWhenTheSignedInCoachLastWroteAndCarriesTheNewFields() throws Exception {
        Cohort cohort = cohortWithCoach();
        String participantEmail = email("written");
        register(participantEmail, cohort.code);
        long participantId = userId(participantEmail);
        String path = "/api/coach/participants/" + participantId + "/comments";

        JsonNode before = read(mockMvc.perform(get("/api/coach/participants").header("Authorization", "Bearer " + cohort.coachToken))).get(0);
        assertThat(before.get("lastCommentAt").isNull()).isTrue();
        assertThat(before.get("neverStarted").asBoolean()).isTrue();
        assertThat(before.get("journalsShared").asBoolean()).isFalse();
        assertThat(before.get("riskCodes")).isEmpty();

        send(post(path), cohort.coachToken, Map.of("targetType", "GENERAL", "body", "Hello")).andExpect(status().isCreated());
        JsonNode after = read(mockMvc.perform(get("/api/coach/participants").header("Authorization", "Bearer " + cohort.coachToken))).get(0);
        assertThat(after.get("lastCommentAt").asString()).isNotBlank();

        // A new coach has not written yet.
        String nextEmail = email("next-coach");
        String next = register(nextEmail, null);
        send(put("/api/admin/cohorts/" + cohort.id), cohort.adminToken, Map.of("name", "Handed", "coachEmail", nextEmail))
                .andExpect(status().isOk());
        JsonNode taken = read(mockMvc.perform(get("/api/coach/participants").header("Authorization", "Bearer " + next))).get(0);
        assertThat(taken.get("lastCommentAt").isNull()).isTrue();
    }

    /** V104 (FR-104-10, FR-104-11): open alerts follow the cohort to its coach, and are counted for the menu. */
    @Test
    void openAlertsPassToTheNewCoachOfTheCohort() throws Exception {
        Cohort cohort = cohortWithCoach();
        String participantEmail = email("alerted");
        register(participantEmail, cohort.code);
        jdbcTemplate.update("insert into ai_safety_alerts (user_id, coach_id, alert_type, created_at, updated_at) "
                        + "select ?, coach_id, 'CRISIS', current_timestamp, current_timestamp from cohorts where id = ?",
                userId(participantEmail), cohort.id);
        mockMvc.perform(get("/api/nav/attention").header("Authorization", "Bearer " + cohort.coachToken))
                .andExpect(jsonPath("$.openAlerts").value(1));

        String nextEmail = email("next-coach");
        String next = register(nextEmail, null);
        send(put("/api/admin/cohorts/" + cohort.id), cohort.adminToken, Map.of("name", "Handed", "coachEmail", nextEmail))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/nav/attention").header("Authorization", "Bearer " + next))
                .andExpect(jsonPath("$.openAlerts").value(1));
        mockMvc.perform(get("/api/coach/ai-alerts").header("Authorization", "Bearer " + next))
                .andExpect(jsonPath("$.length()").value(1));
        mockMvc.perform(get("/api/coach/ai-alerts").header("Authorization", "Bearer " + cohort.coachToken))
                .andExpect(jsonPath("$.length()").value(0));
    }

    /** A blocked coach cannot sign in, so their open alerts show to the administrators until they are unblocked. */
    @Test
    void theOpenAlertsOfABlockedCoachGoToTheAdministrators() throws Exception {
        Cohort cohort = cohortWithCoach();
        String participantEmail = email("unheard");
        register(participantEmail, cohort.code);
        long participantId = userId(participantEmail);
        jdbcTemplate.update("insert into ai_safety_alerts (user_id, coach_id, alert_type, created_at, updated_at) "
                        + "select ?, coach_id, 'CRISIS', current_timestamp, current_timestamp from cohorts where id = ?",
                participantId, cohort.id);
        String admin = "Bearer " + cohort.adminToken;
        String mine = "$[?(@.participantId == " + participantId + ")]";
        mockMvc.perform(get("/api/coach/ai-alerts").header("Authorization", admin))
                .andExpect(jsonPath(mine).isEmpty());

        coachStatus(cohort, "DISABLED");
        JsonNode alerts = read(mockMvc.perform(get("/api/coach/ai-alerts").header("Authorization", admin))
                .andExpect(jsonPath(mine).isNotEmpty()));
        assertThat(read(mockMvc.perform(get("/api/nav/attention").header("Authorization", admin))).get("openAlerts").asLong())
                .isPositive();

        coachStatus(cohort, "ACTIVE");
        mockMvc.perform(get("/api/coach/ai-alerts").header("Authorization", admin))
                .andExpect(jsonPath(mine).isEmpty());

        coachStatus(cohort, "DISABLED");
        long alertId = 0;
        for (JsonNode alert : alerts) {
            if (alert.get("participantId").asLong() == participantId) {
                alertId = alert.get("id").asLong();
            }
        }
        mockMvc.perform(post("/api/coach/ai-alerts/" + alertId + "/acknowledge").header("Authorization", admin))
                .andExpect(status().isOk());
        coachStatus(cohort, "ACTIVE");
        mockMvc.perform(get("/api/coach/ai-alerts").header("Authorization", "Bearer " + cohort.coachToken))
                .andExpect(jsonPath("$[0].acknowledgedAt").exists());
    }

    private void coachStatus(Cohort cohort, String status) {
        jdbcTemplate.update("update app_users set status = ? where id = (select coach_id from cohorts where id = ?)", status, cohort.id);
    }

    /** V104 (D-104-6, FR-104-37): names only for a viewer who may view users; several kinds at once; by account. */
    @Test
    void theSecurityLogNamesAccountsAndFiltersByAccountAndKinds() throws Exception {
        Cohort cohort = cohortWithCoach();
        String participantEmail = email("logged");
        register(participantEmail, cohort.code);
        long participantId = userId(participantEmail);
        mockMvc.perform(get("/api/coach/participants/" + participantId).header("Authorization", "Bearer " + cohort.coachToken))
                .andExpect(status().isOk());

        JsonNode log = read(mockMvc.perform(get("/api/admin/security-events?type=COACH_VIEWED_PARTICIPANT&type=COHORT_CHANGED&accountId=" + participantId)
                .header("Authorization", "Bearer " + cohort.adminToken)));
        assertThat(log.get("events").get("content")).hasSize(1);
        assertThat(log.get("events").get("content").get(0).get("eventType").asString()).isEqualTo("COACH_VIEWED_PARTICIPANT");
        assertThat(log.get("accountNames").get(String.valueOf(participantId)).asString()).isEqualTo("V9 Test User");
    }

    private record Cohort(long id, String code, String coachToken, String adminToken) {
    }

    private Cohort cohortWithCoach() throws Exception {
        String admin = admin();
        String coachEmail = email("coach");
        String coachToken = register(coachEmail, null);
        jdbcTemplate.update("update app_users set full_name = 'Coach' where email = ?", coachEmail);
        JsonNode created = read(send(post("/api/admin/cohorts"), admin, Map.of("name", "Cohort", "coachEmail", coachEmail)));
        long id = created.get("id").asLong();
        String code = created.get("joinCode").asString();
        send(put("/api/admin/cohorts/" + id), admin, Map.of("name", "Cohort " + code, "coachEmail", coachEmail)).andExpect(status().isOk());
        return new Cohort(id, code, coachToken, admin);
    }

    private String admin() throws Exception {
        String adminEmail = email("admin");
        String token = register(adminEmail, null);
        jdbcTemplate.update("update app_users set role = 'ADMIN' where email = ?", adminEmail);
        return token;
    }

    private long dream(String token) throws Exception {
        long areaId = read(send(post("/api/vision-areas"), token, Map.of("name", "Career", "priority", "HIGH", "status", "ACTIVE"))).get("id").asLong();
        Map<String, Object> body = new HashMap<>(Map.of("visionAreaId", areaId, "title", "Own a home", "whyImportant", "It matters",
                "successDefinition", "It is done", "letterRank", "A", "dreamType", "LONG_TERM", "priority", "MEDIUM", "status", "ACTIVE",
                "moonshot", false));
        body.put("scheduleMode", "BOTTOM_UP");
        return read(send(post("/api/dreams"), token, body).andExpect(status().isCreated())).get("id").asLong();
    }

    private long userId(String email) {
        return jdbcTemplate.queryForObject("select id from app_users where email = ?", Long.class, email);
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

    private String register(String email, String joinCode) throws Exception {
        Map<String, Object> body = new HashMap<>(Map.of("fullName", "V9 Test User", "email", email, "password", PASSWORD));
        if (joinCode != null) {
            body.put("joinCode", joinCode);
        }
        String content = mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(content).get("token").asString();
    }
}
