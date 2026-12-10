package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.visionmapping.support.PlanFixture;
import com.visionmapping.support.PlanFixture.Branch;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;

/** V38.10: a task or step that acts on a partner or a message, and a status that follows it. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class PlanActionFlowTests {

    private static final String DUE = LocalDate.now().plusDays(10).toString();

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;

    @Test
    void aPartnersTaskMovesItFromToContactToContactedThenActive() throws Exception {
        String token = register();
        Branch plan = PlanFixture.branch(mockMvc, objectMapper, token);
        long partner = PlanFixture.createdId(mockMvc, objectMapper, token, "/api/v1/partners", Map.of("name", "Dr Sok",
                "supportType", "MENTOR", "status", "TO_CONTACT", "relatedStepId", plan.stepId()));

        JsonNode action = read(action(token, "partners", partner, task("Contact Dr Sok", plan.stepId())).andExpect(status().isOk())).get("action");
        assertThat(action.get("kind").asText()).isEqualTo("TASK");
        assertThat(action.get("stepId").asLong()).isEqualTo(plan.stepId());
        long taskId = action.get("id").asLong();
        mockMvc.perform(get("/api/v1/tasks/" + taskId).header("Authorization", bearer(token)))
                .andExpect(jsonPath("$.description").value("Acts on partner Dr Sok."));
        partnerStatus(token, partner, "TO_CONTACT");

        action(token, "partners", partner, task("Again", plan.stepId())).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("It already has an open action: Contact Dr Sok. Add the next one when it is done."));

        taskStatus(token, taskId, "IN_PROGRESS");
        partnerStatus(token, partner, "CONTACTED");
        taskStatus(token, taskId, "COMPLETED");
        partnerStatus(token, partner, "ACTIVE");
        mockMvc.perform(get("/api/v1/partners/" + partner).header("Authorization", bearer(token)))
                .andExpect(jsonPath("$.action.status").value("COMPLETED"));
    }

    @Test
    void aPartnersStepGoesBeforeTheStepItIsAboutAndAnotherGoalGetsItLast() throws Exception {
        String token = register();
        Branch plan = PlanFixture.branch(mockMvc, objectMapper, token);
        long partner = PlanFixture.createdId(mockMvc, objectMapper, token, "/api/v1/partners", Map.of("name", "Bank",
                "supportType", "FINANCIAL", "status", "TO_CONTACT", "relatedStepId", plan.stepId()));
        JsonNode action = read(action(token, "partners", partner, step("Meet the bank", plan.goalId())).andExpect(status().isOk())).get("action");
        mockMvc.perform(get("/api/v1/steps/" + action.get("id").asLong()).header("Authorization", bearer(token)))
                .andExpect(jsonPath("$.sequenceNumber").value(1));
        mockMvc.perform(get("/api/v1/steps/" + plan.stepId()).header("Authorization", bearer(token)))
                .andExpect(jsonPath("$.sequenceNumber").value(2));
    }

    @Test
    void aMessagesTaskSendsItThenFollowsItUp() throws Exception {
        String token = register();
        Branch plan = PlanFixture.branch(mockMvc, objectMapper, token);
        long message = PlanFixture.createdId(mockMvc, objectMapper, token, "/api/v1/communication-messages",
                Map.of("subject", "Review request", "status", "DRAFT"));
        long taskId = read(action(token, "communication-messages", message, task("Send the review request", plan.stepId()))
                .andExpect(status().isOk())).get("action").get("id").asLong();
        mockMvc.perform(get("/api/v1/tasks/" + taskId).header("Authorization", bearer(token)))
                .andExpect(jsonPath("$.description").value("Acts on the message \"Review request\"."));
        taskStatus(token, taskId, "IN_PROGRESS");
        messageStatus(token, message, "DRAFT");
        taskStatus(token, taskId, "COMPLETED");
        messageStatus(token, message, "SENT");

        // A step's own status reaches the message too: archive the done task, add a follow-up step.
        mockMvc.perform(delete("/api/v1/tasks/" + taskId).header("Authorization", bearer(token))).andExpect(status().isNoContent());
        long stepId = read(action(token, "communication-messages", message, step("Follow up", plan.goalId())).andExpect(status().isOk()))
                .get("action").get("id").asLong();
        mockMvc.perform(patch("/api/v1/steps/" + stepId + "/status").header("Authorization", bearer(token))
                .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"COMPLETED\",\"manualOverride\":true}")).andExpect(status().isOk());
        messageStatus(token, message, "FOLLOWED_UP");
    }

    @Test
    void anActionNeedsAPlaceAnOpenItemAndTheOwner() throws Exception {
        String token = register();
        Branch plan = PlanFixture.branch(mockMvc, objectMapper, token);
        long partner = PlanFixture.createdId(mockMvc, objectMapper, token, "/api/v1/partners", Map.of("name", "Ana",
                "supportType", "OTHER", "status", "TO_CONTACT"));
        action(token, "partners", partner, task("Call Ana", null)).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Choose the step this task goes on."));
        action(token, "partners", partner, step("Meet Ana", null)).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Choose the goal this step joins."));
        action(register(), "partners", partner, task("Call Ana", plan.stepId())).andExpect(status().isNotFound());

        mockMvc.perform(delete("/api/v1/partners/" + partner).header("Authorization", bearer(token))).andExpect(status().isNoContent());
        action(token, "partners", partner, task("Call Ana", plan.stepId())).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Restore it first, then add an action."));
    }

    private static Map<String, Object> task(String title, Long stepId) {
        Map<String, Object> body = new HashMap<>(Map.of("kind", "TASK", "title", title, "owner", "Me", "priority", "HIGH", "date", DUE));
        body.put("stepId", stepId);
        return body;
    }

    private static Map<String, Object> step(String title, Long goalId) {
        Map<String, Object> body = new HashMap<>(Map.of("kind", "STEP", "title", title, "owner", "Me", "priority", "HIGH", "date", DUE));
        body.put("goalId", goalId);
        return body;
    }

    private ResultActions action(String token, String resource, long id, Map<String, Object> body) throws Exception {
        return mockMvc.perform(post("/api/v1/" + resource + "/" + id + "/action").header("Authorization", bearer(token))
                .contentType(MediaType.APPLICATION_JSON).content(objectMapper.writeValueAsString(body)));
    }

    private void taskStatus(String token, long taskId, String status) throws Exception {
        mockMvc.perform(patch("/api/v1/tasks/" + taskId + "/status").header("Authorization", bearer(token))
                .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"" + status + "\"}")).andExpect(status().isOk());
    }

    private void partnerStatus(String token, long id, String expected) throws Exception {
        mockMvc.perform(get("/api/v1/partners/" + id).header("Authorization", bearer(token))).andExpect(jsonPath("$.status").value(expected));
    }

    private void messageStatus(String token, long id, String expected) throws Exception {
        mockMvc.perform(get("/api/v1/communication-messages/" + id).header("Authorization", bearer(token)))
                .andExpect(jsonPath("$.status").value(expected));
    }

    private JsonNode read(ResultActions result) throws Exception {
        return objectMapper.readTree(result.andReturn().getResponse().getContentAsString());
    }

    private static String bearer(String token) {
        return "Bearer " + token;
    }

    private String register() throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("fullName", "Plan Action Test",
                                "email", "plan-action-" + System.nanoTime() + "@example.com", "password", "Steady-Harbor-Lamp-42"))))
                .andExpect(status().isCreated()).andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString()).get("token").asText();
    }
}
