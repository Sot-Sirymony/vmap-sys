package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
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

/** V106 (BRD 106): "They answered", one request one line, and one date on every page. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class RequestAnswerFlowTests {

    private static final LocalDate TODAY = LocalDate.now();

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private JdbcTemplate jdbc;

    // ---------- how one request is counted (BRD 106 section 7) ----------

    @Test
    void askedSevenDaysAgoWithNoAnswerIsOneLine() throws Exception {
        String token = register();
        Conversation chat = sent(token, Map.of());
        daysAgo(chat, 7);
        JsonNode due = due(token);
        assertThat(due).hasSize(1);
        assertThat(due.at("/0/type").asString()).isEqualTo("MESSAGE");
        assertThat(due.at("/0/obstacleTitle").asString()).isEqualTo("No statistics skills");
        assertThat(nextStep(token, chat)).isEqualTo("FOLLOW_UP");
    }

    @Test
    void aDateAfterFourteenDaysIsWaitingOnDayEight() throws Exception {
        String token = register();
        Conversation chat = sent(token, Map.of("followUpDate", TODAY.plusDays(6).toString()));
        jdbc.update("update obstacle_helpers set asked_on = ? where obstacle_id = ?", TODAY.minusDays(8), chat.obstacleId);
        assertThat(due(token)).isEmpty();
        assertThat(nextStep(token, chat)).isEqualTo("WAITING");
        JsonNode waiting = read(mockMvc.perform(get("/api/v1/follow-ups-due/waiting").header("Authorization", bearer(token))));
        assertThat(waiting).hasSize(1);
        assertThat(waiting.at("/0/dueOn").asString()).isEqualTo(TODAY.plusDays(6).toString());
    }

    @Test
    void aSentFollowUpTakesTheFirstMessageOffTheList() throws Exception {
        String token = register();
        Conversation chat = sent(token, Map.of("followUpDate", TODAY.toString()));
        assertThat(due(token)).hasSize(1);
        long followUp = read(send(post("/api/v1/communication-messages/" + chat.messageId + "/follow-up-draft"), token, Map.of()))
                .get("id").asLong();
        send(post("/api/v1/communication-messages/" + followUp + "/sent"), token, Map.of()).andExpect(status().isOk());
        assertThat(due(token)).isEmpty();
        mockMvc.perform(get("/api/v1/communication-messages/" + chat.messageId).header("Authorization", bearer(token)))
                .andExpect(jsonPath("$.status").value("SENT")).andExpect(jsonPath("$.followUpDate").value(TODAY.toString()));
    }

    @Test
    void noFollowUpIsNeverDue() throws Exception {
        String token = register();
        Conversation chat = sent(token, Map.of("noFollowUp", true));
        daysAgo(chat, 30);
        assertThat(due(token)).isEmpty();
        assertThat(nextStep(token, chat)).isEqualTo("WAITING");
    }

    @Test
    void aMessageMarkedSentByItsStatusGetsADateOfSevenDays() throws Exception {
        String token = register();
        Conversation chat = conversation(token);
        send(patch("/api/v1/communication-messages/" + chat.messageId + "/status"), token, Map.of("status", "SENT"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.followUpDate").value(TODAY.plusDays(7).toString()));
    }

    // ---------- the three answers ----------

    @Test
    void willHelpUpdatesMessagePersonAndPartnerAndUndoPutsAllBack() throws Exception {
        String token = register();
        Conversation chat = sent(token, Map.of("followUpDate", TODAY.toString()));
        daysAgo(chat, 3);
        JsonNode answered = answer(token, chat, Map.of("answer", "WILL_HELP", "note", "Friday works"));
        assertThat(answered.get("changes")).hasSize(3);
        mockMvc.perform(get("/api/v1/communication-messages/" + chat.messageId).header("Authorization", bearer(token)))
                .andExpect(jsonPath("$.status").value("REPLIED")).andExpect(jsonPath("$.result").value("Friday works"));
        assertThat(helpStatus(chat)).isEqualTo("HELPING");
        assertThat(partnerStatus(token, chat)).isEqualTo("AGREED");
        assertThat(due(token)).isEmpty();
        assertThat(nextStep(token, chat)).isEqualTo("WAITING");
        mockMvc.perform(get("/api/v1/obstacles/" + chat.obstacleId).header("Authorization", bearer(token)))
                .andExpect(jsonPath("$.status").value("OPEN"));

        send(post("/api/v1/communication-messages/" + chat.messageId + "/answer/undo"), token,
                objectMapper.convertValue(answered.get("undo"), Map.class)).andExpect(status().isNoContent());
        mockMvc.perform(get("/api/v1/communication-messages/" + chat.messageId).header("Authorization", bearer(token)))
                .andExpect(jsonPath("$.status").value("SENT")).andExpect(jsonPath("$.result").doesNotExist())
                .andExpect(jsonPath("$.followUpDate").value(TODAY.plusDays(4).toString()));
        assertThat(helpStatus(chat)).isEqualTo("ASKED");
        assertThat(partnerStatus(token, chat)).isEqualTo("CONTACTED");
        assertThat(jdbc.queryForObject("select asked_on from obstacle_helpers where obstacle_id = ?", LocalDate.class,
                chat.obstacleId)).isEqualTo(TODAY.minusDays(3));
    }

    @Test
    void notNowNeedsANewDateAndNothingRemindsBeforeIt() throws Exception {
        String token = register();
        Conversation chat = sent(token, Map.of("followUpDate", TODAY.toString()));
        daysAgo(chat, 10);
        send(post("/api/v1/communication-messages/" + chat.messageId + "/answer"), token, Map.of("answer", "NOT_NOW"))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.message").value("Choose a date after today, within a year."));
        assertThat(helpStatus(chat)).isEqualTo("ASKED");
        answer(token, chat, Map.of("answer", "NOT_NOW", "followUpDate", TODAY.plusDays(14).toString()));
        assertThat(due(token)).isEmpty();
        assertThat(nextStep(token, chat)).isEqualTo("WAITING");
    }

    @Test
    void cannotHelpClosesTheMessageAndProposesTheNextPerson() throws Exception {
        String token = register();
        Conversation chat = sent(token, Map.of());
        answer(token, chat, Map.of("answer", "CANNOT_HELP"));
        assertThat(helpStatus(chat)).isEqualTo("CANNOT_HELP");
        assertThat(partnerStatus(token, chat)).isEqualTo("CONTACTED");
        assertThat(nextStep(token, chat)).isEqualTo("FIND_HELP");
        assertThat(due(token)).isEmpty();
    }

    @Test
    void aPersonAskedWithoutAMessageCanAnswerAndUndo() throws Exception {
        String token = register();
        Conversation chat = conversation(token);
        jdbc.update("update obstacle_helpers set help_status = 'ASKED', asked_on = ? where obstacle_id = ?",
                TODAY.minusDays(9), chat.obstacleId);
        assertThat(due(token).at("/0/type").asString()).isEqualTo("HELPER_LINK");
        String path = "/api/v1/obstacles/" + chat.obstacleId + "/helpers/" + chat.helperId + "/answer";
        JsonNode notNow = read(send(post(path), token, Map.of("answer", "NOT_NOW", "followUpDate", TODAY.plusDays(7).toString(),
                "note", "After exams")).andExpect(status().isOk()));
        assertThat(due(token)).isEmpty();
        send(post(path + "/undo"), token, objectMapper.convertValue(notNow.get("undo"), Map.class)).andExpect(status().isNoContent());
        assertThat(due(token)).hasSize(1);
    }

    @Test
    void anOldAnsweredMessageAsksForTheAnswerToBeWrittenDown() throws Exception {
        String token = register();
        Conversation chat = sent(token, Map.of());
        send(patch("/api/v1/communication-messages/" + chat.messageId + "/status"), token, Map.of("status", "REPLIED"))
                .andExpect(status().isOk());
        assertThat(helpStatus(chat)).isEqualTo("ASKED");
        assertThat(nextStep(token, chat)).isEqualTo("WRITE_ANSWER");
        assertThat(due(token)).isEmpty();
        answer(token, chat, Map.of("answer", "WILL_HELP"));
        assertThat(helpStatus(chat)).isEqualTo("HELPING");
    }

    @Test
    void aDraftHasNoAnswerAndAnotherPersonCannotAnswerOrUndo() throws Exception {
        String token = register();
        Conversation draft = conversation(token);
        send(post("/api/v1/communication-messages/" + draft.messageId + "/answer"), token, Map.of("answer", "WILL_HELP"))
                .andExpect(status().isBadRequest());
        Conversation chat = sent(token, Map.of());
        String other = register();
        send(post("/api/v1/communication-messages/" + chat.messageId + "/answer"), other, Map.of("answer", "WILL_HELP"))
                .andExpect(status().isNotFound());
        send(post("/api/v1/obstacles/" + chat.obstacleId + "/helpers/" + chat.helperId + "/answer"), other,
                Map.of("answer", "WILL_HELP")).andExpect(status().isNotFound());
        JsonNode answered = answer(token, chat, Map.of("answer", "WILL_HELP"));
        send(post("/api/v1/communication-messages/" + chat.messageId + "/answer/undo"), other,
                objectMapper.convertValue(answered.get("undo"), Map.class)).andExpect(status().isNotFound());
        assertThat(helpStatus(chat)).isEqualTo("HELPING");
    }

    // ---------- fixtures ----------

    private Conversation sent(String token, Map<String, Object> how) throws Exception {
        Conversation chat = conversation(token);
        send(post("/api/v1/communication-messages/" + chat.messageId + "/sent"), token, how).andExpect(status().isOk());
        return chat;
    }

    private void daysAgo(Conversation chat, int days) {
        LocalDate then = TODAY.minusDays(days);
        jdbc.update("update obstacle_helpers set asked_on = ? where obstacle_id = ?", then, chat.obstacleId);
        jdbc.update("update communication_messages set sent_on = ?, follow_up_date = ? where id = ?", then, then.plusDays(7),
                chat.messageId);
    }

    private JsonNode answer(String token, Conversation chat, Map<String, Object> answer) throws Exception {
        return read(send(post("/api/v1/communication-messages/" + chat.messageId + "/answer"), token, answer)
                .andExpect(status().isOk()));
    }

    private JsonNode due(String token) throws Exception {
        return read(mockMvc.perform(get("/api/v1/follow-ups-due").header("Authorization", bearer(token))).andExpect(status().isOk()));
    }

    private String nextStep(String token, Conversation chat) throws Exception {
        return read(mockMvc.perform(get("/api/v1/obstacles/" + chat.obstacleId).header("Authorization", bearer(token))))
                .get("nextStep").asString();
    }

    private String helpStatus(Conversation chat) {
        return jdbc.queryForObject("select help_status from obstacle_helpers where obstacle_id = ?", String.class, chat.obstacleId);
    }

    private String partnerStatus(String token, Conversation chat) throws Exception {
        return read(mockMvc.perform(get("/api/v1/partners/" + chat.partnerId).header("Authorization", bearer(token))))
                .get("status").asString();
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
                                "email", "answer-" + System.nanoTime() + "@example.com", "password", "Steady-Harbor-Lamp-42"))))
                .andExpect(status().isCreated()).andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString()).get("token").asString();
    }
}
