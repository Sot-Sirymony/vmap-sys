package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.visionmapping.support.PlanFixture;
import com.visionmapping.support.PlanFixture.Branch;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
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

/** V38.9: a task or step that acts on a helper of an obstacle, and a help status that follows it. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class HelperActionFlowTests {

    private static final String DUE = LocalDate.now().plusDays(10).toString();

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;

    @Test
    void aTaskForAHelperGoesOnTheObstaclesStepAndTheHelpStatusFollowsIt() throws Exception {
        String token = register();
        Branch plan = PlanFixture.branch(mockMvc, objectMapper, token);
        long course = helper(token, "COURSE", "Agile Crash Course");
        long obstacleId = obstacle(token, plan.stepId(), course);

        JsonNode response = read(action(token, obstacleId, course, "TASK", "Complete Agile Crash Course").andExpect(status().isOk()));
        JsonNode link = response.get("helpers").get(0);
        assertThat(link.get("helpStatus").asText()).isEqualTo("ASKED");
        JsonNode action = link.get("action");
        assertThat(action.get("kind").asText()).isEqualTo("TASK");
        assertThat(action.get("title").asText()).isEqualTo("Complete Agile Crash Course");
        assertThat(action.get("stepId").asLong()).isEqualTo(plan.stepId());
        assertThat(action.get("dreamId").asLong()).isEqualTo(plan.dreamId());
        long taskId = action.get("id").asLong();
        mockMvc.perform(get("/api/v1/tasks/" + taskId).header("Authorization", bearer(token)))
                .andExpect(jsonPath("$.stepId").value(plan.stepId()))
                .andExpect(jsonPath("$.description").value("Acts on helper Agile Crash Course for the obstacle \"Never ran a sprint\"."));

        // Only one live action per helper.
        action(token, obstacleId, course, "STEP", "Another").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("This helper already has an action: Complete Agile Crash Course."));

        taskStatus(token, taskId, "IN_PROGRESS");
        helpStatus(token, obstacleId, "HELPING");

        // A help status set by hand stays until the action moves again.
        setHelpStatus(token, obstacleId, course, "ASKED");
        PlanFixture.createdId(mockMvc, objectMapper, token, "/api/tasks", Map.of("stepId", plan.stepId(), "title", "Other work",
                "owner", "Me", "priority", "LOW", "dueDate", DUE, "status", "IN_PROGRESS", "progressPercent", 10));
        helpStatus(token, obstacleId, "ASKED");

        taskStatus(token, taskId, "COMPLETED");
        helpStatus(token, obstacleId, "DONE");

        // The Helpers page shows the action too.
        mockMvc.perform(get("/api/v1/helpers/" + course).header("Authorization", bearer(token)))
                .andExpect(jsonPath("$.obstacles[0].action.title").value("Complete Agile Crash Course"))
                .andExpect(jsonPath("$.obstacles[0].action.status").value("COMPLETED"));
    }

    @Test
    void aStepForAHelperGoesJustBeforeTheBlockedStepAndFollowsItsStatus() throws Exception {
        String token = register();
        Branch plan = PlanFixture.branch(mockMvc, objectMapper, token);
        long mentor = helper(token, "PERSON", "Dr Sok");
        long obstacleId = obstacle(token, plan.stepId(), mentor);

        JsonNode action = read(action(token, obstacleId, mentor, "STEP", "Ask Dr Sok for a review").andExpect(status().isOk()))
                .get("helpers").get(0).get("action");
        assertThat(action.get("kind").asText()).isEqualTo("STEP");
        assertThat(action.get("goalId").asLong()).isEqualTo(plan.goalId());
        long stepId = action.get("id").asLong();
        mockMvc.perform(get("/api/v1/steps/" + stepId).header("Authorization", bearer(token))).andExpect(jsonPath("$.sequenceNumber").value(1));
        mockMvc.perform(get("/api/v1/steps/" + plan.stepId()).header("Authorization", bearer(token))).andExpect(jsonPath("$.sequenceNumber").value(2));

        mockMvc.perform(patch("/api/v1/steps/" + stepId + "/status").header("Authorization", bearer(token))
                .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"IN_PROGRESS\",\"manualOverride\":false}")).andExpect(status().isOk());
        helpStatus(token, obstacleId, "HELPING");
    }

    @Test
    void anActionNeedsTheHelperOnASavedOpenPlacedObstacleOfTheUser() throws Exception {
        String token = register();
        Branch plan = PlanFixture.branch(mockMvc, objectMapper, token);
        long book = helper(token, "BOOK", "Scrum guide");
        long other = helper(token, "TOOL", "Jira");
        long obstacleId = obstacle(token, plan.stepId(), book);

        action(token, obstacleId, other, "TASK", "Set up Jira").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("This helper is not on this obstacle. Save the obstacle with the helper first."));
        action(register(), obstacleId, book, "TASK", "Read it").andExpect(status().isNotFound());

        // With its step archived, the obstacle has no place for a task.
        long spare = PlanFixture.createdId(mockMvc, objectMapper, token, "/api/steps", Map.of("owner", "Me", "goalId", plan.goalId(),
                "title", "Spare step", "sequenceNumber", 5, "complex", false, "priority", "LOW", "targetDate", DUE, "status", "NOT_STARTED"));
        long offStep = obstacle(token, spare, book);
        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete("/api/v1/steps/" + spare)
                .header("Authorization", bearer(token))).andExpect(status().isNoContent());
        action(token, offStep, book, "TASK", "Read it").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Put this obstacle on a step first, so the action has a place in your plan."));

        Map<String, Object> closed = new HashMap<>(Map.of("title", "Old problem", "obstacleType", "SKILL", "severity", "LOW",
                "status", "RESOLVED", "rootCause", "Never practised", "relatedStepId", plan.stepId()));
        closed.put("helpers", List.of(Map.of("helperId", book, "helpStatus", "DONE")));
        long closedId = PlanFixture.createdId(mockMvc, objectMapper, token, "/api/v1/obstacles", closed);
        action(token, closedId, book, "TASK", "Read it").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("This obstacle is closed, so it needs no new action."));
    }

    private ResultActions action(String token, long obstacleId, long helperId, String kind, String title) throws Exception {
        return mockMvc.perform(post("/api/v1/obstacles/" + obstacleId + "/helpers/" + helperId + "/action")
                .header("Authorization", bearer(token)).contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of("kind", kind, "title", title, "owner", "Me", "priority", "HIGH", "date", DUE))));
    }

    private void taskStatus(String token, long taskId, String status) throws Exception {
        mockMvc.perform(patch("/api/v1/tasks/" + taskId + "/status").header("Authorization", bearer(token))
                .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"" + status + "\"}")).andExpect(status().isOk());
    }

    private void helpStatus(String token, long obstacleId, String expected) throws Exception {
        mockMvc.perform(get("/api/v1/obstacles/" + obstacleId).header("Authorization", bearer(token)))
                .andExpect(jsonPath("$.helpers[0].helpStatus").value(expected));
    }

    private void setHelpStatus(String token, long obstacleId, long helperId, String status) throws Exception {
        JsonNode current = read(mockMvc.perform(get("/api/v1/obstacles/" + obstacleId).header("Authorization", bearer(token))));
        Map<String, Object> body = new HashMap<>(Map.of("title", current.get("title").asText(), "obstacleType", current.get("obstacleType").asText(),
                "severity", current.get("severity").asText(), "status", current.get("status").asText(),
                "relatedStepId", current.get("relatedStepId").asLong()));
        body.put("helpers", List.of(Map.of("helperId", helperId, "helpStatus", status)));
        mockMvc.perform(put("/api/v1/obstacles/" + obstacleId).header("Authorization", bearer(token))
                .contentType(MediaType.APPLICATION_JSON).content(objectMapper.writeValueAsString(body))).andExpect(status().isOk());
    }

    private long helper(String token, String kind, String name) throws Exception {
        return PlanFixture.createdId(mockMvc, objectMapper, token, "/api/v1/helpers", Map.of("category", "SKILL", "kind", kind, "name", name));
    }

    private long obstacle(String token, long stepId, long helperId) throws Exception {
        Map<String, Object> body = new HashMap<>(Map.of("title", "Never ran a sprint", "obstacleType", "SKILL", "severity", "HIGH",
                "status", "OPEN", "relatedStepId", stepId));
        body.put("helpers", List.of(Map.of("helperId", helperId, "helpStatus", "TO_ASK")));
        return PlanFixture.createdId(mockMvc, objectMapper, token, "/api/v1/obstacles", body);
    }

    private JsonNode read(ResultActions result) throws Exception {
        return objectMapper.readTree(result.andReturn().getResponse().getContentAsString());
    }

    private static String bearer(String token) {
        return "Bearer " + token;
    }

    private String register() throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("fullName", "Action Test",
                                "email", "helper-action-" + System.nanoTime() + "@example.com", "password", "Steady-Harbor-Lamp-42"))))
                .andExpect(status().isCreated()).andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString()).get("token").asText();
    }
}
