package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.visionmapping.support.PlanFixture.Branch;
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
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/** V48 (BRD 48) — getting unstuck: story, I sent it, follow-ups due, snooze, follow-up draft, one person. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class GettingUnstuckFlowTests {

    private static final LocalDate TODAY = LocalDate.now();

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private JdbcTemplate jdbc;

    // ---------- FR-48-12 / AC-48-02: I sent it, and Undo ----------

    @Test
    void iSentItMovesTheMessageHelperAndPartnerAndUndoPutsThemBack() throws Exception {
        String token = register();
        Conversation chat = conversation(token);

        JsonNode sent = read(send(post("/api/v1/communication-messages/" + chat.messageId + "/sent"), token, Map.of())
                .andExpect(status().isOk()));
        assertThat(sent.at("/message/status").asString()).isEqualTo("SENT");
        assertThat(sent.at("/message/sentOn").asString()).isEqualTo(TODAY.toString());
        assertThat(sent.at("/message/followUpDate").asString()).isEqualTo(TODAY.plusDays(7).toString());
        assertThat(sent.get("changes")).hasSize(3);
        assertThat(sent.at("/changes/1/kind").asString()).isEqualTo("HELPER");
        assertThat(sent.at("/changes/1/to").asString()).isEqualTo("ASKED");
        assertThat(sent.at("/changes/2/name").asString()).isEqualTo("Dr Lina Chan");
        assertThat(sent.at("/changes/2/to").asString()).isEqualTo("CONTACTED");
        mockMvc.perform(get("/api/v1/partners/" + chat.partnerId).header("Authorization", bearer(token)))
                .andExpect(jsonPath("$.status").value("CONTACTED"));
        assertThat(jdbc.queryForObject("select help_status from obstacle_helpers where obstacle_id = ?", String.class, chat.obstacleId))
                .isEqualTo("ASKED");

        // Only a draft can be sent.
        send(post("/api/v1/communication-messages/" + chat.messageId + "/sent"), token, Map.of())
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.message").value("Only a draft can be marked sent."));

        send(post("/api/v1/communication-messages/" + chat.messageId + "/sent/undo"), token,
                objectMapper.convertValue(sent.get("undo"), Map.class))
                .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("DRAFT")).andExpect(jsonPath("$.sentOn").doesNotExist());
        mockMvc.perform(get("/api/v1/partners/" + chat.partnerId).header("Authorization", bearer(token)))
                .andExpect(jsonPath("$.status").value("TO_CONTACT"));
        assertThat(jdbc.queryForObject("select help_status from obstacle_helpers where obstacle_id = ?", String.class, chat.obstacleId))
                .isEqualTo("TO_ASK");
        send(post("/api/v1/communication-messages/" + chat.messageId + "/sent/undo"), token, Map.of())
                .andExpect(status().isBadRequest());
    }

    @Test
    void iSentItTakesAChosenDateRefusesAPastOneAndIsTheOwnersOnly() throws Exception {
        String token = register();
        Conversation chat = conversation(token);
        String other = register();
        send(post("/api/v1/communication-messages/" + chat.messageId + "/sent"), other, Map.of()).andExpect(status().isNotFound());
        send(post("/api/v1/communication-messages/" + chat.messageId + "/sent"), token, Map.of("followUpDate", TODAY.minusDays(1).toString()))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.message").value("Choose a follow-up date from today on."));
        send(post("/api/v1/communication-messages/" + chat.messageId + "/sent"), token, Map.of("followUpDate", TODAY.plusDays(5).toString()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.message.followUpDate").value(TODAY.plusDays(5).toString()));
        send(post("/api/v1/communication-messages/" + chat.messageId + "/sent/undo"), other, Map.of()).andExpect(status().isNotFound());
    }

    // ---------- FR-48-02, FR-48-03 / AC-48-04, AC-48-05: the story ----------

    @Test
    void theStoryShowsTheSameConversationFromEachRecord() throws Exception {
        String token = register();
        Conversation chat = conversation(token);
        send(post("/api/v1/communication-messages/" + chat.messageId + "/sent"), token, Map.of()).andExpect(status().isOk());
        send(post("/api/v1/contact-logs"), token, Map.of("partnerId", chat.partnerId, "channel", "CALL",
                "occurredOn", TODAY.toString(), "summary", "Talked")).andExpect(status().isCreated());

        for (String path : List.of("/api/v1/obstacles/" + chat.obstacleId, "/api/v1/helpers/" + chat.helperId,
                "/api/v1/partners/" + chat.partnerId, "/api/v1/communication-messages/" + chat.messageId)) {
            JsonNode story = read(mockMvc.perform(get(path + "/story").header("Authorization", bearer(token))).andExpect(status().isOk()));
            assertThat(story.at("/obstacles/0/id").asLong()).as(path).isEqualTo(chat.obstacleId);
            assertThat(story.at("/helpers/0/name").asString()).as(path).isEqualTo("Dr Lina Chan");
            assertThat(story.at("/helpers/0/helpStatus").asString()).as(path).isEqualTo("ASKED");
            assertThat(story.at("/helpers/0/askedOn").asString()).as(path).isEqualTo(TODAY.toString());
            assertThat(story.at("/partners/0/status").asString()).as(path).isEqualTo("CONTACTED");
            assertThat(story.at("/messages/0/sentOn").asString()).as(path).isEqualTo(TODAY.toString());
            assertThat(story.at("/contacts/0/summary").asString()).as(path).isEqualTo("Talked");
            assertThat(story.has("conflictPrivateNote")).isFalse();
        }
        mockMvc.perform(get("/api/v1/obstacles/" + chat.obstacleId + "/story").header("Authorization", bearer(register())))
                .andExpect(status().isNotFound());
    }

    // ---------- FR-48-13 / AC-48-06 to AC-48-08: follow-ups due, write follow-up, snooze ----------

    @Test
    void followUpsDueListsMessagesHelpersAndPartnersAndSnoozeHidesThem() throws Exception {
        String token = register();
        Conversation chat = conversation(token);
        send(post("/api/v1/communication-messages/" + chat.messageId + "/sent"), token, Map.of("followUpDate", TODAY.toString()))
                .andExpect(status().isOk());
        // The helper was asked 8 days ago; a second partner waits with no next action.
        jdbc.update("update obstacle_helpers set asked_on = ? where obstacle_id = ?", TODAY.minusDays(8), chat.obstacleId);
        long waiting = PlanFixture.createdId(mockMvc, objectMapper, token, "/api/v1/partners",
                Map.of("name", "Sok Dara", "supportType", "ADVISOR", "status", "WAITING"));

        JsonNode due = read(mockMvc.perform(get("/api/v1/follow-ups-due").header("Authorization", bearer(token))).andExpect(status().isOk()));
        assertThat(due).hasSize(2);
        assertThat(due.findValuesAsString("type")).containsExactlyInAnyOrder("MESSAGE", "PARTNER");
        JsonNode message = rowOf(due, "MESSAGE");
        assertThat(message.get("who").asString()).isEqualTo("Dr Lina Chan");
        assertThat(message.get("partnerEmail").asString()).isEqualTo("lina@example.org");
        assertThat(message.get("obstacleId").asLong()).isEqualTo(chat.obstacleId);

        // Write follow-up: a new draft, linked to the first.
        JsonNode followUp = read(send(post("/api/v1/communication-messages/" + chat.messageId + "/follow-up-draft"), token,
                Map.of("messageBody", "Just checking in")).andExpect(status().isCreated()));
        assertThat(followUp.get("status").asString()).isEqualTo("DRAFT");
        assertThat(followUp.get("subject").asString()).isEqualTo("Following up on Help with statistics");
        assertThat(followUp.get("replyToMessageId").asLong()).isEqualTo(chat.messageId);
        assertThat(followUp.get("partnerId").asLong()).isEqualTo(chat.partnerId);
        assertThat(followUp.get("relatedObstacleId").asLong()).isEqualTo(chat.obstacleId);
        send(post("/api/v1/communication-messages/" + chat.messageId + "/follow-up-draft"), register(), Map.of())
                .andExpect(status().isNotFound());

        // Snooze each kind; the list empties; waking one brings it back.
        long linkId = jdbc.queryForObject("select id from obstacle_helpers where obstacle_id = ?", Long.class, chat.obstacleId);
        for (Map.Entry<String, Long> row : Map.of("MESSAGE", chat.messageId, "HELPER_LINK", linkId, "PARTNER", waiting).entrySet()) {
            send(post("/api/v1/follow-ups-due/snoozes"), token, Map.of("type", row.getKey(), "recordId", row.getValue(),
                    "until", TODAY.plusDays(3).toString())).andExpect(status().isNoContent());
        }
        mockMvc.perform(get("/api/v1/follow-ups-due").header("Authorization", bearer(token))).andExpect(jsonPath("$.length()").value(0));
        mockMvc.perform(delete("/api/v1/follow-ups-due/snoozes").param("type", "PARTNER").param("recordId", String.valueOf(waiting))
                .header("Authorization", bearer(token))).andExpect(status().isNoContent());
        mockMvc.perform(get("/api/v1/follow-ups-due").header("Authorization", bearer(token)))
                .andExpect(jsonPath("$.length()").value(1)).andExpect(jsonPath("$[0].type").value("PARTNER"));

        // A snooze must be in the future, and only on the caller's own records.
        send(post("/api/v1/follow-ups-due/snoozes"), token, Map.of("type", "PARTNER", "recordId", waiting, "until", TODAY.toString()))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.message").value("Choose a date after today, within a year."));
        String other = register();
        for (Map.Entry<String, Long> row : Map.of("MESSAGE", chat.messageId, "HELPER_LINK", linkId, "PARTNER", waiting).entrySet()) {
            send(post("/api/v1/follow-ups-due/snoozes"), other, Map.of("type", row.getKey(), "recordId", row.getValue(),
                    "until", TODAY.plusDays(3).toString())).andExpect(status().isNotFound());
            mockMvc.perform(delete("/api/v1/follow-ups-due/snoozes").param("type", row.getKey()).param("recordId", String.valueOf(row.getValue()))
                    .header("Authorization", bearer(other))).andExpect(status().isNotFound());
        }
        mockMvc.perform(get("/api/v1/follow-ups-due").header("Authorization", bearer(other))).andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void aHelperAskedLessThanAWeekAgoOrOnAResolvedObstacleIsNotDue() throws Exception {
        String token = register();
        Conversation chat = conversation(token);
        send(post("/api/v1/communication-messages/" + chat.messageId + "/sent"), token, Map.of()).andExpect(status().isOk());
        jdbc.update("update obstacle_helpers set asked_on = ? where obstacle_id = ?", TODAY.minusDays(6), chat.obstacleId);
        mockMvc.perform(get("/api/v1/follow-ups-due").header("Authorization", bearer(token))).andExpect(jsonPath("$.length()").value(0));
        jdbc.update("update obstacle_helpers set asked_on = ? where obstacle_id = ?", TODAY.minusDays(9), chat.obstacleId);
        jdbc.update("update obstacles set status = 'RESOLVED' where id = ?", chat.obstacleId);
        jdbc.update("update communication_messages set status = 'CLOSED' where id = ?", chat.messageId);
        mockMvc.perform(get("/api/v1/follow-ups-due").header("Authorization", bearer(token))).andExpect(jsonPath("$.length()").value(0));
    }

    // ---------- FR-48-08 / AC-48-13, AC-48-14: one person, one name ----------

    @Test
    void aHelperAndItsPartnerShareOneName() throws Exception {
        String token = register();
        Conversation chat = conversation(token);
        // Renaming the partner renames the helper.
        send(put("/api/v1/partners/" + chat.partnerId), token, Map.of("name", "Prof Lina Chan", "supportType", "MENTOR",
                "status", "TO_CONTACT", "email", "lina@example.org")).andExpect(status().isOk());
        mockMvc.perform(get("/api/v1/helpers/" + chat.helperId).header("Authorization", bearer(token)))
                .andExpect(jsonPath("$.name").value("Prof Lina Chan"))
                .andExpect(jsonPath("$.partnerEmail").value("lina@example.org"))
                .andExpect(jsonPath("$.partnerStatus").value("TO_CONTACT"));
        mockMvc.perform(get("/api/v1/obstacles/" + chat.obstacleId).header("Authorization", bearer(token)))
                .andExpect(jsonPath("$.helpers[0].name").value("Prof Lina Chan"));

        // Renaming the helper renames the partner.
        send(put("/api/v1/helpers/" + chat.helperId), token, Map.of("category", "KNOWLEDGE", "kind", "PERSON", "name", "Lina",
                "partnerId", chat.partnerId)).andExpect(status().isOk()).andExpect(jsonPath("$.name").value("Lina"));
        mockMvc.perform(get("/api/v1/partners/" + chat.partnerId).header("Authorization", bearer(token)))
                .andExpect(jsonPath("$.name").value("Lina"));

        // A helper newly linked to a partner takes the partner's name.
        long unlinked = PlanFixture.createdId(mockMvc, objectMapper, token, "/api/v1/helpers",
                Map.of("category", "SKILL", "kind", "PERSON", "name", "Dara"));
        send(put("/api/v1/helpers/" + unlinked), token, Map.of("category", "SKILL", "kind", "PERSON", "name", "Dara S",
                "partnerId", chat.partnerId)).andExpect(status().isOk()).andExpect(jsonPath("$.name").value("Lina"));
        mockMvc.perform(get("/api/v1/partners/" + chat.partnerId).header("Authorization", bearer(token)))
                .andExpect(jsonPath("$.name").value("Lina"));
    }

    @Test
    void linkToAPartnerMakesOrChoosesOneForAPersonHelperOnly() throws Exception {
        String token = register();
        long person = PlanFixture.createdId(mockMvc, objectMapper, token, "/api/v1/helpers",
                Map.of("category", "MONEY", "kind", "PERSON", "name", "Bopha Kim"));
        JsonNode linked = read(send(post("/api/v1/helpers/" + person + "/partner"), token, Map.of()).andExpect(status().isOk()));
        assertThat(linked.get("partnerId").isNull()).isFalse();
        assertThat(linked.get("partnerName").asString()).isEqualTo("Bopha Kim");
        mockMvc.perform(get("/api/v1/partners/" + linked.get("partnerId").asLong()).header("Authorization", bearer(token)))
                .andExpect(jsonPath("$.supportType").value("FINANCIAL")).andExpect(jsonPath("$.status").value("TO_CONTACT"));

        long chosen = PlanFixture.createdId(mockMvc, objectMapper, token, "/api/v1/partners",
                Map.of("name", "Vanna", "supportType", "ADVISOR", "status", "ACTIVE"));
        send(post("/api/v1/helpers/" + person + "/partner"), token, Map.of("partnerId", chosen))
                .andExpect(status().isOk()).andExpect(jsonPath("$.name").value("Vanna"));

        long book = PlanFixture.createdId(mockMvc, objectMapper, token, "/api/v1/helpers",
                Map.of("category", "KNOWLEDGE", "kind", "BOOK", "name", "Statistics for beginners"));
        send(post("/api/v1/helpers/" + book + "/partner"), token, Map.of()).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Only a person or an organization can be linked to a partner."));
        send(post("/api/v1/helpers/" + person + "/partner"), register(), Map.of()).andExpect(status().isNotFound());
        send(post("/api/v1/helpers/" + person + "/partner"), token, Map.of("partnerId", PlanFixture.createdId(mockMvc, objectMapper,
                register(), "/api/v1/partners", Map.of("name", "Not mine", "supportType", "OTHER", "status", "ACTIVE"))))
                .andExpect(status().isNotFound());
    }

    // ---------- helpers ----------

    /** An obstacle on a step, a person helper standing for a partner with an email, and a draft message to them. */
    private Conversation conversation(String token) throws Exception {
        Branch plan = PlanFixture.branch(mockMvc, objectMapper, token);
        long partnerId = PlanFixture.createdId(mockMvc, objectMapper, token, "/api/v1/partners",
                Map.of("name", "Dr Lina Chan", "supportType", "MENTOR", "status", "TO_CONTACT", "email", "lina@example.org"));
        long helperId = PlanFixture.createdId(mockMvc, objectMapper, token, "/api/v1/helpers",
                Map.of("category", "KNOWLEDGE", "kind", "PERSON", "name", "Lina", "partnerId", partnerId));
        Map<String, Object> obstacle = new HashMap<>(Map.of("title", "No statistics skills", "obstacleType", "KNOWLEDGE",
                "severity", "HIGH", "status", "OPEN", "relatedStepId", plan.stepId()));
        obstacle.put("helpers", List.of(Map.of("helperId", helperId, "helpStatus", "TO_ASK")));
        long obstacleId = PlanFixture.createdId(mockMvc, objectMapper, token, "/api/v1/obstacles", obstacle);
        long messageId = PlanFixture.createdId(mockMvc, objectMapper, token, "/api/v1/communication-messages",
                Map.of("partnerId", partnerId, "subject", "Help with statistics", "request", "An hour of your time",
                        "status", "DRAFT", "relatedObstacleId", obstacleId, "relatedHelperId", helperId));
        return new Conversation(obstacleId, helperId, partnerId, messageId);
    }

    private record Conversation(long obstacleId, long helperId, long partnerId, long messageId) {
    }

    private static JsonNode rowOf(JsonNode rows, String type) {
        for (JsonNode row : rows) {
            if (row.get("type").asString().equals(type)) {
                return row;
            }
        }
        throw new AssertionError("No " + type + " row in " + rows);
    }

    private ResultActions send(MockHttpServletRequestBuilder request, String token, Map<?, ?> body) throws Exception {
        return mockMvc.perform(request.header("Authorization", bearer(token)).contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(body)));
    }

    private JsonNode read(ResultActions result) throws Exception {
        return objectMapper.readTree(result.andReturn().getResponse().getContentAsString());
    }

    private static String bearer(String token) {
        return "Bearer " + token;
    }

    private String register() throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("fullName", "Unstuck Test",
                                "email", "unstuck-" + System.nanoTime() + "@example.com", "password", "Steady-Harbor-Lamp-42"))))
                .andExpect(status().isCreated()).andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString()).get("token").asString();
    }
}
