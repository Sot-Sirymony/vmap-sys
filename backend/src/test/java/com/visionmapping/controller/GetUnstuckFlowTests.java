package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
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

/** V80 (BRD 80): get unstuck made easy. One-line obstacles, a person entered once, the next step and Ask for help. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class GetUnstuckFlowTests {

    private static final String PASSWORD = "Steady-Harbor-Lamp-42";
    private static final String OBSTACLES = "/api/v1/obstacles";
    private static final String HELPERS = "/api/v1/helpers";
    private static final String PARTNERS = "/api/v1/partners";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Test
    void anObstacleNeedsOnlyALineAndAStepAndGuessesItsType() throws Exception {
        String user = register("quick");
        long stepId = PlanFixture.step(mockMvc, objectMapper, user);

        JsonNode money = read(send(post(OBSTACLES), user, Map.of("title", "I can't afford the course fee", "relatedStepId", stepId))
                .andExpect(status().isCreated()));
        assertThat(money.get("obstacleType").asString()).isEqualTo("MONEY");
        assertThat(money.get("severity").asString()).isEqualTo("MEDIUM");
        assertThat(money.get("status").asString()).isEqualTo("OPEN");
        assertThat(money.get("nextStep").asString()).isEqualTo("FIND_HELP");

        JsonNode knowledge = read(send(post(OBSTACLES), user, Map.of("title", "I don't know how to file taxes", "relatedStepId", stepId)));
        assertThat(knowledge.get("obstacleType").asString()).isEqualTo("KNOWLEDGE");
        JsonNode other = read(send(post(OBSTACLES), user, Map.of("title", "Rain", "relatedStepId", stepId)));
        assertThat(other.get("obstacleType").asString()).isEqualTo("OTHER");

        // An edit that leaves type, severity and status out keeps them.
        send(put(OBSTACLES + "/" + money.get("id").asLong()), user, Map.of("title", "The course fee is too high", "relatedStepId", stepId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("The course fee is too high"))
                .andExpect(jsonPath("$.obstacleType").value("MONEY"))
                .andExpect(jsonPath("$.status").value("OPEN"));

        // Still placed on a step, and the closing rules still hold.
        send(post(OBSTACLES), user, Map.of("title", "Nowhere")).andExpect(status().isBadRequest());
        send(patch(OBSTACLES + "/" + money.get("id").asLong() + "/status"), user, Map.of("status", "RESOLVED"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void aPersonHelperIsAlwaysOnePartnerMatchedByName() throws Exception {
        String user = register("once");
        long partnerId = read(send(post(PARTNERS), user, Map.of("name", "Dara Sok", "supportType", "MENTOR", "status", "TO_CONTACT"))
                .andExpect(status().isCreated())).get("id").asLong();

        JsonNode matched = read(send(post(HELPERS), user, helper("KNOWLEDGE", "PERSON", "  dara   SOK ")).andExpect(status().isCreated()));
        assertThat(matched.get("partnerId").asLong()).isEqualTo(partnerId);
        assertThat(matched.get("partnerMatched").asBoolean()).isTrue();
        assertThat(matched.get("name").asString()).isEqualTo("Dara Sok");

        JsonNode fresh = read(send(post(HELPERS), user, helper("MONEY", "ORGANIZATION", "Village Bank")).andExpect(status().isCreated()));
        assertThat(fresh.get("partnerMatched").asBoolean()).isFalse();
        long bankPartner = fresh.get("partnerId").asLong();
        assertThat(bankPartner).isNotEqualTo(partnerId);

        // Renaming keeps the same partner and renames it (V48).
        send(put(HELPERS + "/" + fresh.get("id").asLong()), user, helper("MONEY", "ORGANIZATION", "Village Bank Ltd"))
                .andExpect(jsonPath("$.partnerId").value(bankPartner))
                .andExpect(jsonPath("$.partnerMatched").value(false));
        mockMvc.perform(get(PARTNERS + "/" + bankPartner).header("Authorization", bearer(user)))
                .andExpect(jsonPath("$.name").value("Village Bank Ltd"));

        // A book is a resource, never a partner.
        JsonNode book = read(send(post(HELPERS), user, helper("KNOWLEDGE", "BOOK", "Dara Sok")));
        assertThat(book.get("partnerId").isNull()).isTrue();
        assertThat(jdbcTemplate.queryForObject("select count(*) from partners where name ilike 'dara sok'", Long.class)).isEqualTo(1);
    }

    @Test
    void askingForHelpAddsThePersonSavesTheMessageAndSetsAFollowUp() throws Exception {
        String user = register("ask");
        long stepId = PlanFixture.step(mockMvc, objectMapper, user);
        long obstacleId = read(send(post(OBSTACLES), user, Map.of("title", "I don't know how to file taxes", "relatedStepId", stepId)))
                .get("id").asLong();

        // A draft only: the person is added To ask, nothing is marked sent.
        JsonNode draft = read(send(post(OBSTACLES + "/" + obstacleId + "/ask-for-help"), user,
                Map.of("personName", "Sophea", "messageBody", "Could you show me how you file yours?", "markSent", false))
                .andExpect(status().isOk()));
        assertThat(draft.get("message").get("status").asString()).isEqualTo("DRAFT");
        assertThat(draft.get("message").get("subject").asString()).isEqualTo("Help with: I don't know how to file taxes");
        assertThat(draft.get("obstacle").get("helpers").get(0).get("helpStatus").asString()).isEqualTo("TO_ASK");
        assertThat(draft.get("obstacle").get("nextStep").asString()).isEqualTo("ASK");
        long helperId = draft.get("obstacle").get("nextStepHelperId").asLong();

        // Marked sent: Asked, a follow-up 7 days ahead, and the partner Contacted.
        JsonNode sent = read(send(post(OBSTACLES + "/" + obstacleId + "/ask-for-help"), user,
                Map.of("helperId", helperId, "subject", "Taxes", "messageBody", "Could you show me?", "markSent", true))
                .andExpect(status().isOk()));
        assertThat(sent.get("message").get("status").asString()).isEqualTo("SENT");
        assertThat(sent.get("message").get("followUpDate").asString()).isEqualTo(LocalDate.now().plusDays(7).toString());
        assertThat(sent.get("obstacle").get("helpers")).hasSize(1);
        assertThat(sent.get("obstacle").get("helpers").get(0).get("helpStatus").asString()).isEqualTo("ASKED");
        assertThat(sent.get("obstacle").get("nextStep").asString()).isEqualTo("WAITING");
        long partnerId = sent.get("obstacle").get("helpers").get(0).get("partnerId").asLong();
        mockMvc.perform(get(PARTNERS + "/" + partnerId).header("Authorization", bearer(user)))
                .andExpect(jsonPath("$.status").value("CONTACTED"));
        // V80 (FR-80-14): Who can help shows the day they were asked.
        mockMvc.perform(get(HELPERS + "/" + helperId).header("Authorization", bearer(user)))
                .andExpect(jsonPath("$.lastAskedOn").value(LocalDate.now().toString()));

        // Asked 7 days ago: Follow up with them.
        jdbcTemplate.update("update obstacle_helpers set asked_on = ? where obstacle_id = ?", LocalDate.now().minusDays(7), obstacleId);
        jdbcTemplate.update("update communication_messages set follow_up_date = ? where related_obstacle_id = ?", LocalDate.now(), obstacleId);
        mockMvc.perform(get(OBSTACLES + "/" + obstacleId).header("Authorization", bearer(user)))
                .andExpect(jsonPath("$.nextStep").value("FOLLOW_UP"))
                .andExpect(jsonPath("$.nextStepHelperId").value(helperId));

        // Following up starts the wait again.
        send(post(OBSTACLES + "/" + obstacleId + "/ask-for-help"), user,
                Map.of("helperId", helperId, "messageBody", "Just checking in.", "markSent", true))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.obstacle.nextStep").value("WAITING"))
                .andExpect(jsonPath("$.obstacle.helpers[0].helpStatus").value("ASKED"));

        // Help done: Close.
        send(put(OBSTACLES + "/" + obstacleId), user, Map.of("title", "I don't know how to file taxes", "relatedStepId", stepId,
                "helpers", List.of(Map.of("helperId", helperId, "helpStatus", "DONE"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nextStep").value("CLOSE"));
    }

    @Test
    void askingNeedsAPersonAndAnOpenObstacle() throws Exception {
        String user = register("refuse");
        long stepId = PlanFixture.step(mockMvc, objectMapper, user);
        long obstacleId = read(send(post(OBSTACLES), user, Map.of("title", "Rain", "relatedStepId", stepId))).get("id").asLong();
        long bookId = read(send(post(HELPERS), user, helper("KNOWLEDGE", "BOOK", "Tax guide"))).get("id").asLong();

        send(post(OBSTACLES + "/" + obstacleId + "/ask-for-help"), user, Map.of("messageBody", "Hi", "markSent", false))
                .andExpect(status().isBadRequest());
        send(post(OBSTACLES + "/" + obstacleId + "/ask-for-help"), user, Map.of("helperId", bookId, "messageBody", "Hi", "markSent", false))
                .andExpect(status().isBadRequest());
        send(post(OBSTACLES + "/" + obstacleId + "/ask-for-help"), user, Map.of("personName", "Vanna", "messageBody", " ", "markSent", false))
                .andExpect(status().isBadRequest());

        Map<String, Object> accepted = new HashMap<>(Map.of("title", "Rain", "relatedStepId", stepId, "status", "ACCEPTED",
                "creativeAlternatives", "Work indoors\nWait a day\nUse a tent"));
        send(put(OBSTACLES + "/" + obstacleId), user, accepted).andExpect(status().isOk())
                .andExpect(jsonPath("$.nextStep").doesNotExist());
        send(post(OBSTACLES + "/" + obstacleId + "/ask-for-help"), user, Map.of("personName", "Vanna", "messageBody", "Hi", "markSent", true))
                .andExpect(status().isBadRequest());

        // Someone else's helper is not found.
        String other = register("other");
        long theirs = read(send(post(HELPERS), other, helper("KNOWLEDGE", "PERSON", "Not yours"))).get("id").asLong();
        long open = read(send(post(OBSTACLES), user, Map.of("title", "Still stuck", "relatedStepId", stepId))).get("id").asLong();
        send(post(OBSTACLES + "/" + open + "/ask-for-help"), user, Map.of("helperId", theirs, "messageBody", "Hi", "markSent", false))
                .andExpect(status().isNotFound());
    }

    private static Map<String, Object> helper(String category, String kind, String name) {
        return new HashMap<>(Map.of("category", category, "kind", kind, "name", name));
    }

    private static String bearer(String token) {
        return "Bearer " + token;
    }

    private ResultActions send(MockHttpServletRequestBuilder request, String token, Object body) throws Exception {
        return mockMvc.perform(request.header("Authorization", bearer(token))
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(body)));
    }

    private JsonNode read(ResultActions result) throws Exception {
        return objectMapper.readTree(result.andReturn().getResponse().getContentAsString());
    }

    private String register(String prefix) throws Exception {
        String email = "v80-" + prefix + "-" + System.nanoTime() + "@example.com";
        String content = mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("fullName", "V80 Test User", "email", email, "password", PASSWORD))))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(content).get("token").asString();
    }
}
