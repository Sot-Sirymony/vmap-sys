package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.visionmapping.support.FlowClient;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/** V134 phase 5 (FR-134-34, FR-134-35, AC-134-10, AC-134-11): My situation shared with a coach, and what they never see. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class SituationShareFlowTests {

    private static final String SHARE = "/api/current-situation/share";

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private ObjectMapper objectMapper;
    @Autowired
    private JdbcTemplate jdbc;

    private FlowClient client;
    private String coach;
    private String token;
    private String joinCode;
    private String situation;
    private String participant;

    @BeforeEach
    void aParticipantWithACoach() throws Exception {
        client = new FlowClient(mockMvc, objectMapper);
        long run = System.nanoTime();
        String admin = client.register("Admin", "share-admin-" + run + "@example.com");
        jdbc.update("update app_users set role = 'ADMIN' where email = ?", "share-admin-" + run + "@example.com");
        coach = client.register("Coach", "share-coach-" + run + "@example.com");
        joinCode = client.read(client.send(post("/api/admin/cohorts"), admin, Map.of("name", "Cohort", "coachEmail", "share-coach-" + run + "@example.com")))
                .get("joinCode").asString();
        String email = "share-person-" + run + "@example.com";
        token = client.register("Person", email);
        client.send(post("/api/cohort/join"), token, Map.of("joinCode", joinCode)).andExpect(status().isOk());
        participant = "/api/coach/participants/" + jdbc.queryForObject("select id from app_users where email = ?", Long.class, email);
        situation = participant + "/situation";
        part("WORK", Map.of("roleTitle", "Clerk", "duties", "Weekly stock reports", "entries", List.of()));
        part("BACKGROUND", Map.of("background", "Family matters", "keepPrivate", true,
                "entries", List.of(Map.of("kind", "EDUCATION", "title", "Hidden school"))));
        part("SKILLS", Map.of("entries", List.of(Map.of("kind", "SKILL", "title", "Excel tables", "evidence", "Words of my resume"))));
        client.send(put("/api/current-situation/fields"), token, Map.of("fields", List.of(
                Map.of("name", "Laptop", "type", "YES_NO", "value", "YES", "effect", "HELPS"),
                Map.of("name", "Reason", "type", "TEXT", "value", "Hidden reason", "effect", "INFO", "keepPrivate", true),
                Map.of("name", "Money I can use", "type", "MONEY", "value", "98765", "currency", "USD", "effect", "HELPS"))))
                .andExpect(status().isOk());
    }

    @Test
    void itIsOffUntilTurnedOnAndThenShowsExactlyWhatWasPreviewed() throws Exception {
        long dream = dreamWithItems();
        JsonNode before = client.read(client.send(get(SHARE), token, null).andExpect(status().isOk()));
        assertThat(before.get("available").asBoolean()).isTrue();
        assertThat(before.get("coachName").asString()).isEqualTo("Coach");
        assertThat(before.get("shared").asBoolean()).isFalse();
        client.send(get(situation), coach, null).andExpect(status().isNotFound());
        client.send(get(participant), coach, null).andExpect(jsonPath("$.situationShared").value(false));

        JsonNode shared = client.read(share(true));
        assertThat(shared.get("shared").asBoolean()).isTrue();
        assertThat(client.read(share(true)).get("sharedOn")).as("sharing twice changes nothing").isEqualTo(shared.get("sharedOn"));
        JsonNode seen = client.read(client.send(get(situation), coach, null).andExpect(status().isOk()));

        assertThat(seen).isEqualTo(before.get("preview"));
        assertThat(seen.toString()).contains("Clerk", "Weekly stock reports", "Excel tables", "Laptop", "Statistics", "My own example")
                .doesNotContain("Family matters", "Hidden school", "Hidden reason", "98765", "Money I can use", "Words of my resume",
                        "Copied words", "My sister", "4321");
        assertThat(seen.get("dreams").get(0).get("dreamId").asLong()).isEqualTo(dream);
        client.send(get(participant), coach, null).andExpect(jsonPath("$.situationShared").value(true))
                .andExpect(jsonPath("$.steps[0].title").value("Buy books"));
        assertThat(client.read(client.send(get(participant), coach, null)).toString()).doesNotContain("4321", "stimatedCost", "moneyLeft");
        client.send(get("/api/shared-by-me"), token, null).andExpect(jsonPath("$[0].kind").value("SITUATION"))
                .andExpect(jsonPath("$[0].sharedFor").value("Coach"));
    }

    @Test
    void stoppingOrLeavingTheCohortEndsItAtOnce() throws Exception {
        share(true);
        client.send(get(situation), coach, null).andExpect(status().isOk());
        share(false).andExpect(jsonPath("$.shared").value(false));
        client.send(get(situation), coach, null).andExpect(status().isNotFound());
        client.send(get("/api/shared-by-me"), token, null).andExpect(jsonPath("$.length()").value(0));

        share(true);
        client.send(post("/api/cohort/leave"), token, Map.of()).andExpect(status().isOk());
        share(true).andExpect(status().isBadRequest()).andExpect(jsonPath("$.message").value(containsString("Join a cohort")));
        client.send(get(SHARE), token, null).andExpect(jsonPath("$.available").value(false)).andExpect(jsonPath("$.coachName").isEmpty());
        client.send(post("/api/cohort/join"), token, Map.of("joinCode", joinCode)).andExpect(status().isOk());
        client.send(get(situation), coach, null).andExpect(status().isNotFound());
    }

    @Test
    void nobodyElseOpensIt() throws Exception {
        share(true);
        client.send(get(situation), token, null).andExpect(status().isForbidden());
        String otherEmail = "share-other-" + System.nanoTime() + "@example.com";
        String other = client.register("Other coach", otherEmail);
        jdbc.update("update app_users set role = 'COACH' where email = ?", otherEmail);
        client.send(get(situation), other, null).andExpect(status().isNotFound());
        // An admin has no page or API that shows it either (BR-134-1).
        jdbc.update("update app_users set role = 'ADMIN' where email = ?", otherEmail);
        client.send(get(situation), other, null).andExpect(status().isNotFound());
        // A new coach of the same cohort starts with nothing.
        jdbc.update("update cohorts set coach_id = (select id from app_users where email = ?) where join_code = ?", otherEmail, joinCode);
        client.send(get(situation), other, null).andExpect(status().isNotFound());
        client.send(get(situation), coach, null).andExpect(status().isNotFound());
        client.send(get(SHARE), token, null).andExpect(jsonPath("$.shared").value(false));
    }

    private long dreamWithItems() throws Exception {
        long area = id(post("/api/vision-areas"), Map.of("name", "Career", "priority", "HIGH", "status", "ACTIVE"));
        long dream = id(post("/api/dreams"), Map.of("visionAreaId", area, "title", "Work as a data analyst", "whyImportant", "A better job",
                "successDefinition", "Hired", "dreamType", "LONG_TERM", "priority", "HIGH", "status", "ACTIVE",
                "moonshot", false, "scheduleMode", "BOTTOM_UP"));
        id(post("/api/self-assessment-items"), Map.of("dreamId", dream, "kind", "WEAKNESS", "description", "Statistics", "evidence", "Copied words",
                "source", "CURRENT_SITUATION", "level", "PARTLY", "outsideView", "Too slow", "outsideBy", "My sister"));
        id(post("/api/self-assessment-items"), Map.of("dreamId", dream, "kind", "STRENGTH", "description", "Patience", "evidence", "My own example"));
        long goal = id(post("/api/goals"), Map.of("dreamId", dream, "title", "Find work", "priority", "MEDIUM", "status", "NOT_STARTED",
                "moonshot", false, "scheduleMode", "BOTTOM_UP"));
        long step = id(post("/api/steps"), Map.of("goalId", goal, "title", "Buy books", "owner", "Me", "sequenceNumber", 1, "complex", false,
                "priority", "MEDIUM", "status", "NOT_STARTED"));
        client.send(put("/api/steps/" + step + "/cost"), token, Map.of("estimatedCost", 4321)).andExpect(status().isOk());
        return dream;
    }

    private org.springframework.test.web.servlet.ResultActions share(boolean on) throws Exception {
        return client.send(put(SHARE), token, Map.of("shared", on));
    }

    private void part(String part, Map<String, Object> body) throws Exception {
        client.send(put("/api/current-situation/parts/" + part), token, body).andExpect(status().isOk());
    }

    private long id(org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder request, Object body) throws Exception {
        return client.read(client.send(request, token, body).andExpect(status().isCreated())).get("id").asLong();
    }
}
