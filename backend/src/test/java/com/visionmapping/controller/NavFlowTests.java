package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.visionmapping.support.PlanFixture;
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
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/** V77 (BRD V77.0.0): Customise sidebar choices (FR-77-12) and the sidebar's attention counts (FR-77-13). */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class NavFlowTests {

    private static final String PASSWORD = "Steady-Harbor-Lamp-42";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbc;

    @Test
    void sidebarChoicesAreSavedToTheAccountAndStayTheUsersOwn() throws Exception {
        String token = register("prefs");
        // A new account has the default sidebar.
        JsonNode empty = read(send(get("/api/v1/nav/preferences"), token, null).andExpect(status().isOk()));
        assertThat(empty.get("hiddenGroups").size()).isZero();
        assertThat(empty.get("pinned").size()).isZero();

        // D-77-4: the Wisdom switch is Hide the wisdom tools, so "wisdom" is not stored here; repeats are dropped.
        JsonNode saved = read(send(put("/api/v1/nav/preferences"), token, Map.of(
                "hiddenGroups", List.of("achiever", "wisdom", "achiever"),
                "hiddenLinks", List.of("/journal"),
                "pinned", List.of("/vision-map", "/obstacles"),
                "signalsOff", List.of("today"))).andExpect(status().isOk()));
        assertThat(saved.get("hiddenGroups").toString()).isEqualTo("[\"achiever\"]");
        JsonNode again = read(send(get("/api/v1/nav/preferences"), token, null).andExpect(status().isOk()));
        assertThat(again.get("pinned").toString()).isEqualTo("[\"/vision-map\",\"/obstacles\"]");
        assertThat(again.get("hiddenLinks").toString()).isEqualTo("[\"/journal\"]");
        assertThat(again.get("signalsOff").toString()).isEqualTo("[\"today\"]");

        // NFR-77-03: another user still has the default sidebar.
        String other = register("prefs-other");
        send(get("/api/v1/nav/preferences"), other, null).andExpect(jsonPath("$.pinned.length()").value(0));

        // NFR-77-04: at most five pins.
        send(put("/api/v1/nav/preferences"), token, Map.of("pinned", List.of("/a", "/b", "/c", "/d", "/e", "/f")))
                .andExpect(status().isBadRequest());
        // Lists left out mean "nothing hidden or pinned".
        send(put("/api/v1/nav/preferences"), token, Map.of()).andExpect(status().isOk())
                .andExpect(jsonPath("$.hiddenGroups.length()").value(0));
    }

    @Test
    void anUnreadableStoredValueMeansTheDefaultSidebar() throws Exception {
        String email = "v77-broken-" + System.nanoTime() + "@example.com";
        String token = registerAs(email);
        jdbc.update("update app_users set sidebar_preferences = ? where email = ?", "{not json", email);
        send(get("/api/v1/nav/preferences"), token, null).andExpect(status().isOk())
                .andExpect(jsonPath("$.hiddenLinks.length()").value(0));
        // A value saved before a list existed: the missing lists come back empty.
        jdbc.update("update app_users set sidebar_preferences = ? where email = ?", "{\"pinned\":[\"/goals\"]}", email);
        send(get("/api/v1/nav/preferences"), token, null).andExpect(status().isOk())
                .andExpect(jsonPath("$.pinned[0]").value("/goals"))
                .andExpect(jsonPath("$.hiddenGroups.length()").value(0))
                .andExpect(jsonPath("$.hiddenLinks.length()").value(0))
                .andExpect(jsonPath("$.signalsOff.length()").value(0));
    }

    /** V98 (FR-98-30, AC-98-14): only an account made before V77 knew the old order. */
    @Test
    void theNoteAboutTheNewOrderIsOnlyForAccountsMadeBeforeV77() throws Exception {
        String email = "v98-order-" + System.nanoTime() + "@example.com";
        String token = registerAs(email);
        jdbc.update("update app_users set created_at = ? where email = ?", java.sql.Timestamp.valueOf("2026-12-24 08:00:00"), email);
        send(get("/api/v1/nav/preferences"), token, null).andExpect(jsonPath("$.knewOldOrder").value(false));

        jdbc.update("update app_users set created_at = ? where email = ?", java.sql.Timestamp.valueOf("2026-11-01 08:00:00"), email);
        send(get("/api/v1/nav/preferences"), token, null).andExpect(jsonPath("$.knewOldOrder").value(true));
        send(put("/api/v1/nav/preferences"), token, Map.of("pinned", List.of("/goals"))).andExpect(status().isOk())
                .andExpect(jsonPath("$.knewOldOrder").value(true));
        send(get("/api/v1/nav/preferences"), token, null).andExpect(jsonPath("$.knewOldOrder").value(true));
    }

    @Test
    void attentionCountsDueWorkBlockingObstaclesAndTheWeeklyReview() throws Exception {
        String token = register("attention");
        // V99 (BR-99-3): nothing is due before there is a dream.
        send(get("/api/v1/nav/attention"), token, null).andExpect(status().isOk())
                .andExpect(jsonPath("$.today").value(0))
                .andExpect(jsonPath("$.blockingObstacles").value(0))
                .andExpect(jsonPath("$.followUpsDue").value(0))
                .andExpect(jsonPath("$.weeklyReviewDue").value(false))
                .andExpect(jsonPath("$.monthlyReviewDue").value(false));

        PlanFixture.Branch plan = PlanFixture.branch(mockMvc, objectMapper, token);
        task(token, plan.stepId(), Map.of("title", "Due today", "dueDate", LocalDate.now().toString()));
        task(token, plan.stepId(), Map.of("title", "Late", "dueDate", LocalDate.now().minusDays(3).toString()));
        task(token, plan.stepId(), Map.of("title", "Later", "dueDate", LocalDate.now().plusDays(10).toString()));
        long blocked = task(token, plan.stepId(), Map.of("title", "Waiting for data", "status", "BLOCKED",
                "blockerReason", "No data yet", "dueDate", LocalDate.now().plusDays(10).toString()));
        PlanFixture.createdId(mockMvc, objectMapper, token, "/api/obstacles", Map.of("title", "No data", "obstacleType",
                "PARTNER", "severity", "HIGH", "status", "OPEN", "relatedTaskId", blocked));
        // An obstacle on a step that is not blocked does not count.
        PlanFixture.createdId(mockMvc, objectMapper, token, "/api/obstacles", Map.of("title", "Slow", "obstacleType",
                "TIME", "severity", "MEDIUM", "status", "OPEN", "relatedStepId", plan.stepId()));

        JsonNode attention = read(send(get("/api/v1/nav/attention"), token, null).andExpect(status().isOk()));
        assertThat(attention.get("today").asInt()).isEqualTo(2);
        assertThat(attention.get("blockingObstacles").asInt()).isEqualTo(1);

        // Another user's work never shows in these counts.
        send(get("/api/v1/nav/attention"), register("attention-other"), null)
                .andExpect(jsonPath("$.today").value(0))
                .andExpect(jsonPath("$.blockingObstacles").value(0));
    }

    /** V126 (FR-126-10 to 12, FR-126-17): the show or hide choice, saved and sent with every session. */
    @Test
    void showOrHideIsSavedToTheAccountAndTravelsWithTheSession() throws Exception {
        String email = "v126-hide-" + System.nanoTime() + "@example.com";
        String token = registerAs(email);
        // V126.1: never chosen, so the session says nothing and the screen's width decides.
        assertThat(signIn(email).has("sidebarHidden")).isFalse();

        send(put("/api/v1/nav/visibility"), token, Map.of("hidden", true)).andExpect(status().isOk())
                .andExpect(jsonPath("$.hidden").value(true));
        assertThat(hiddenAfterSignIn(email)).isTrue();
        // Another account is not touched.
        String other = "v126-other-" + System.nanoTime() + "@example.com";
        registerAs(other);
        assertThat(signIn(other).has("sidebarHidden")).isFalse();

        // Saving Customise sidebar choices leaves it alone.
        send(put("/api/v1/nav/preferences"), token, Map.of()).andExpect(status().isOk());
        JsonNode session = signIn(email);
        assertThat(session.get("sidebarHidden").asBoolean()).isTrue();
        JsonNode renewed = read(mockMvc.perform(post("/api/auth/refresh").contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of("refreshToken", session.get("refreshToken").asString()))))
                .andExpect(status().isOk()));
        assertThat(renewed.get("sidebarHidden").asBoolean()).isTrue();

        send(put("/api/v1/nav/visibility"), token, Map.of("hidden", false)).andExpect(status().isOk());
        assertThat(hiddenAfterSignIn(email)).isFalse();
    }

    @Test
    void showOrHideAcceptsOnlyTrueOrFalse() throws Exception {
        String token = register("v126-strict");
        for (Object wrong : List.of("true", 1, "yes")) {
            send(put("/api/v1/nav/visibility"), token, Map.of("hidden", wrong)).andExpect(status().isBadRequest());
        }
        send(put("/api/v1/nav/visibility"), token, Map.of()).andExpect(status().isBadRequest());
        mockMvc.perform(put("/api/v1/nav/visibility").contentType(MediaType.APPLICATION_JSON).content("{\"hidden\":true}"))
                .andExpect(status().isUnauthorized());
    }

    private JsonNode signIn(String email) throws Exception {
        return read(mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of("email", email, "password", PASSWORD))))
                .andExpect(status().isOk()));
    }

    private boolean hiddenAfterSignIn(String email) throws Exception {
        return signIn(email).get("sidebarHidden").asBoolean();
    }

    @Test
    void theSidebarEndpointsNeedASignedInUser() throws Exception {
        mockMvc.perform(get("/api/v1/nav/attention")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/v1/nav/preferences")).andExpect(status().isUnauthorized());
    }

    private long task(String token, long stepId, Map<String, Object> fields) throws Exception {
        Map<String, Object> body = new HashMap<>(Map.of("stepId", stepId, "description", "d", "owner", "Me",
                "priority", "MEDIUM", "status", "NOT_STARTED", "progressPercent", 0));
        body.putAll(fields);
        return read(send(post("/api/tasks"), token, body).andExpect(status().isCreated())).get("id").asLong();
    }

    private String register(String prefix) throws Exception {
        return registerAs("v77-" + prefix + "-" + System.nanoTime() + "@example.com");
    }

    private String registerAs(String email) throws Exception {
        return objectMapper.readTree(mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("fullName", "V77 User", "email", email,
                                "password", PASSWORD))))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString()).get("token").asString();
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
