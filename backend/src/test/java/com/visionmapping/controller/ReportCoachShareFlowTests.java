package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.visionmapping.support.PlanFixture.Branch;
import com.visionmapping.support.PlanFixture;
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

/**
 * V19 RM-FR-50 (D-19-3): a participant shares a final report with their coach,
 * read-only, within the V9 D-6 rules, and unsharing, archiving or leaving the
 * cohort removes access at once.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ReportCoachShareFlowTests {

    private static final String PASSWORD = "Steady-Harbor-Lamp-42";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Test
    void rmFr50_aFinalReportSharedWithTheCoachIsReadOnlyAndUnsharingEndsAccessAtOnce() throws Exception {
        Cohort cohort = cohortWithCoach();
        String participantEmail = email("coach-share");
        String participant = register(participantEmail, cohort.code);
        long participantId = userId(participantEmail);
        PlanFixture.branch(mockMvc, objectMapper, participant);
        long id = created(send(post("/api/reports/saved"), participant, Map.of())).get("id").asLong();
        send(put("/api/reports/saved/" + id + "/commentary"), participant, Map.of("highlights", "- Venue booked", "nothingNeeded", false))
                .andExpect(status().isOk());

        JsonNode status = read(send(get("/api/reports/saved/" + id + "/coach-share"), participant, Map.of()).andExpect(status().isOk()));
        assertThat(status.get("available").asBoolean()).isTrue();
        assertThat(status.get("coachName").asString()).isEqualTo("Coach");
        assertThat(status.get("shared").asBoolean()).isFalse();
        // Drafts are never shared (D-19-3).
        send(put("/api/reports/saved/" + id + "/coach-share"), participant, Map.of()).andExpect(status().isConflict());

        send(post("/api/reports/saved/" + id + "/finalize"), participant, Map.of()).andExpect(status().isOk());
        JsonNode shared = read(send(put("/api/reports/saved/" + id + "/coach-share"), participant,
                Map.of("sections", List.of("COMMENTARY"))).andExpect(status().isOk()));
        assertThat(shared.get("shared").asBoolean()).isTrue();
        assertThat(shared.get("sections")).extracting(JsonNode::asString).containsExactly("COMMENTARY");
        // V51 FR-51-03: the Reports list and the report say the coach can see it.
        JsonNode listed = read(send(get("/api/reports/saved"), participant, Map.of()).andExpect(status().isOk())).get("content").get(0);
        assertThat(listed.get("sharing").get("coach").asBoolean()).isTrue();
        assertThat(listed.get("sharing").get("openLinks").asInt()).isZero();
        assertThat(read(send(get("/api/reports/saved/" + id), participant, Map.of())).get("sharing").get("coach").asBoolean()).isTrue();

        String base = "/api/coach/participants/" + participantId + "/reports";
        JsonNode list = read(send(get(base), cohort.coachToken, Map.of()).andExpect(status().isOk()));
        assertThat(list).hasSize(1);
        assertThat(list.get(0).get("reportId").asLong()).isEqualTo(id);
        assertThat(list.get(0).get("code").asString()).isEqualTo("R-001");
        JsonNode view = read(send(get(base + "/" + id), cohort.coachToken, Map.of()).andExpect(status().isOk()));
        assertThat(view.get("commentary").get("highlights").asString()).isEqualTo("- Venue booked");
        assertThat(view.get("report").get("goals")).as("goal health was not shared").isEmpty();
        assertThat(view.get("expiresAt").isNull()).isTrue();
        assertThat(view.get("rows").isNull()).isTrue();

        // Another cohort's coach, the participant and a stranger cannot read it; there is nothing a coach can change.
        Cohort other = cohortWithCoach();
        send(get(base), other.coachToken, Map.of()).andExpect(status().isNotFound());
        send(get(base + "/" + id), other.coachToken, Map.of()).andExpect(status().isNotFound());
        send(get(base + "/" + id), participant, Map.of()).andExpect(status().isForbidden());
        send(put("/api/reports/saved/" + id + "/coach-share"), cohort.coachToken, Map.of()).andExpect(status().isNotFound());

        JsonNode unshared = read(send(delete("/api/reports/saved/" + id + "/coach-share"), participant, Map.of()).andExpect(status().isOk()));
        assertThat(unshared.get("shared").asBoolean()).isFalse();
        send(get(base + "/" + id), cohort.coachToken, Map.of()).andExpect(status().isNotFound());
        assertThat(read(send(get(base), cohort.coachToken, Map.of()))).isEmpty();
    }

    /** V108 (FR-108-16 to FR-108-18, NFR-108-03, AC-108-10): plans, reports and the coach in one list, for their owner alone. */
    @Test
    void v108_sharedByMeListsEverythingThePersonSharesAndNothingToAnyoneElse() throws Exception {
        Cohort cohort = cohortWithCoach();
        String participant = register(email("shared-by-me"), cohort.code);
        long reportId = finalReport(participant);
        long dreamId = read(send(get("/api/dreams"), participant, Map.of())).get(0).get("id").asLong();
        long planShare = created(send(post("/api/plan-shares"), participant, Map.of("dreamId", dreamId))).get("id").asLong();
        long link = created(send(post("/api/reports/saved/" + reportId + "/shares"), participant, Map.of("expiresInDays", 7))).get("id").asLong();
        send(put("/api/reports/saved/" + reportId + "/coach-share"), participant, Map.of()).andExpect(status().isOk());

        JsonNode items = read(send(get("/api/v1/shared-by-me"), participant, Map.of()).andExpect(status().isOk()));
        assertThat(items).extracting(item -> item.get("kind").asString()).containsExactlyInAnyOrder("PLAN", "REPORT", "COACH");
        for (JsonNode item : items) {
            boolean plan = item.get("kind").asString().equals("PLAN");
            assertThat(item.get("recordId").asLong()).isEqualTo(plan ? dreamId : reportId);
            assertThat(item.get("open").asBoolean()).isTrue();
            assertThat(item.get("paused").asBoolean()).isFalse();
            assertThat(item.has("token")).isFalse();
            assertThat(item.get("sharedFor").isNull()).isEqualTo(!item.get("kind").asString().equals("COACH"));
        }
        // Neither another person nor the coach sees them here, and nobody without an account.
        assertThat(read(send(get("/api/v1/shared-by-me"), register(email("someone"), null), Map.of()))).isEmpty();
        assertThat(read(send(get("/api/v1/shared-by-me"), cohort.coachToken, Map.of()))).isEmpty();
        mockMvc.perform(get("/api/v1/shared-by-me")).andExpect(status().isUnauthorized());

        // An archived dream pauses its link; a stopped link is no longer open.
        send(delete("/api/dreams/" + dreamId), participant, Map.of()).andExpect(status().isNoContent());
        send(patch("/api/reports/saved/" + reportId + "/shares/" + link + "/revoke"), participant, Map.of()).andExpect(status().isOk());
        for (JsonNode item : read(send(get("/api/v1/shared-by-me"), participant, Map.of()))) {
            switch (item.get("kind").asString()) {
                case "PLAN" -> {
                    assertThat(item.get("id").asLong()).isEqualTo(planShare);
                    assertThat(item.get("paused").asBoolean()).isTrue();
                }
                case "REPORT" -> assertThat(item.get("open").asBoolean()).isFalse();
                default -> assertThat(item.get("sharedFor").asString()).isEqualTo("Coach");
            }
        }
    }

    @Test
    void rmFr50_rmFr51_archivingOrLeavingTheCohortStopsTheShareAndOnlyACohortMemberCanShare() throws Exception {
        String loner = register(email("coach-share-loner"), null);
        long lonerReport = finalReport(loner);
        JsonNode none = read(send(get("/api/reports/saved/" + lonerReport + "/coach-share"), loner, Map.of()).andExpect(status().isOk()));
        assertThat(none.get("available").asBoolean()).isFalse();
        assertThat(none.get("coachName").isNull()).isTrue();
        send(put("/api/reports/saved/" + lonerReport + "/coach-share"), loner, Map.of()).andExpect(status().isBadRequest());

        Cohort cohort = cohortWithCoach();
        String participantEmail = email("coach-share-archive");
        String participant = register(participantEmail, cohort.code);
        long participantId = userId(participantEmail);
        long id = finalReport(participant);
        send(put("/api/reports/saved/" + id + "/coach-share"), participant, Map.of()).andExpect(status().isOk());
        String base = "/api/coach/participants/" + participantId + "/reports/" + id;
        JsonNode view = read(send(get(base), cohort.coachToken, Map.of()).andExpect(status().isOk()));
        assertThat(view.get("sections")).extracting(JsonNode::asString).containsExactlyInAnyOrder("COMMENTARY", "GOAL_HEALTH", "CHANGES");

        send(patch("/api/reports/saved/" + id + "/archive"), participant, Map.of()).andExpect(status().isOk());
        send(get(base), cohort.coachToken, Map.of()).andExpect(status().isNotFound());
        send(patch("/api/reports/saved/" + id + "/restore"), participant, Map.of()).andExpect(status().isOk());
        // Restoring does not share it again.
        send(get(base), cohort.coachToken, Map.of()).andExpect(status().isNotFound());

        send(put("/api/reports/saved/" + id + "/coach-share"), participant, Map.of()).andExpect(status().isOk());
        send(post("/api/cohort/leave"), participant, Map.of()).andExpect(status().isOk());
        send(post("/api/cohort/join"), participant, Map.of("joinCode", cohort.code)).andExpect(status().isOk());
        send(get(base), cohort.coachToken, Map.of()).andExpect(status().isNotFound());
        assertThat(read(send(get("/api/reports/saved/" + id + "/coach-share"), participant, Map.of())).get("shared").asBoolean()).isFalse();
    }

    private long finalReport(String token) throws Exception {
        PlanFixture.branch(mockMvc, objectMapper, token);
        long id = created(send(post("/api/reports/saved"), token, Map.of())).get("id").asLong();
        send(post("/api/reports/saved/" + id + "/finalize"), token, Map.of()).andExpect(status().isOk());
        return id;
    }

    private record Cohort(long id, String code, String coachToken) {
    }

    private Cohort cohortWithCoach() throws Exception {
        String adminEmail = email("coach-share-admin");
        String admin = register(adminEmail, null);
        jdbcTemplate.update("update app_users set role = 'ADMIN' where email = ?", adminEmail);
        String coachEmail = email("coach-share-coach");
        String coachToken = register(coachEmail, null);
        jdbcTemplate.update("update app_users set full_name = 'Coach' where email = ?", coachEmail);
        JsonNode created = read(send(post("/api/admin/cohorts"), admin, Map.of("name", "Cohort", "coachEmail", coachEmail)));
        return new Cohort(created.get("id").asLong(), created.get("joinCode").asString(), coachToken);
    }

    private long userId(String email) {
        return jdbcTemplate.queryForObject("select id from app_users where email = ?", Long.class, email);
    }

    private static String email(String prefix) {
        return prefix + "-" + System.nanoTime() + "@example.com";
    }

    private JsonNode created(ResultActions result) throws Exception {
        return read(result.andExpect(status().isCreated()));
    }

    private ResultActions send(MockHttpServletRequestBuilder request, String token, Object body) throws Exception {
        return mockMvc.perform(request.header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON).content(objectMapper.writeValueAsString(body)));
    }

    private JsonNode read(ResultActions result) throws Exception {
        return objectMapper.readTree(result.andReturn().getResponse().getContentAsString());
    }

    private String register(String email, String joinCode) throws Exception {
        Map<String, Object> body = new HashMap<>(Map.of("fullName", "V19 Coach Share", "email", email, "password", PASSWORD));
        if (joinCode != null) {
            body.put("joinCode", joinCode);
        }
        String content = mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(content).get("token").asString();
    }
}
