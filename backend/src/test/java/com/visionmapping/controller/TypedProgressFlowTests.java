package com.visionmapping.controller;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.visionmapping.support.PlanFixture;
import com.visionmapping.support.PlanFixture.Branch;
import java.time.LocalDate;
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

/**
 * V38.6: a dream, goal or step with nothing under it takes a typed progress;
 * one with children has its progress worked out from them.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class TypedProgressFlowTests {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;

    @Test
    void aStepWithoutTasksIsTypedAndItsGoalFollows() throws Exception {
        String token = register();
        Branch plan = PlanFixture.branch(mockMvc, objectMapper, token);

        setProgress(token, "steps", plan.stepId(), 60).andExpect(status().isOk()).andExpect(jsonPath("$.progressPercent").value(60.0));
        read(token, "/api/v1/goals/" + plan.goalId()).andExpect(jsonPath("$.progressPercent").value(60.0));

        // The goal has a step, so its own progress cannot be typed.
        setProgress(token, "goals", plan.goalId(), 10).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("This goal's progress is worked out from its steps. Change the progress of its steps instead."));
        // Nor the dream's, which has a goal.
        setProgress(token, "dreams", plan.dreamId(), 10).andExpect(status().isBadRequest());

        // A task makes the step follow its task.
        long task = PlanFixture.createdId(mockMvc, objectMapper, token, "/api/tasks", Map.of("stepId", plan.stepId(), "title", "Call",
                "owner", "Me", "priority", "MEDIUM", "dueDate", LocalDate.now().plusDays(7).toString(), "status", "NOT_STARTED",
                "progressPercent", 20));
        read(token, "/api/v1/steps/" + plan.stepId()).andExpect(jsonPath("$.progressPercent").value(20.0));
        setProgress(token, "steps", plan.stepId(), 90).andExpect(status().isBadRequest());

        // Archiving the only task leaves the step with nothing under it: it keeps its value and can be typed again.
        mockMvc.perform(delete("/api/v1/tasks/" + task).header("Authorization", bearer(token))).andExpect(status().isNoContent());
        read(token, "/api/v1/steps/" + plan.stepId()).andExpect(jsonPath("$.progressPercent").value(20.0));
        setProgress(token, "steps", plan.stepId(), 75).andExpect(status().isOk());
        read(token, "/api/v1/goals/" + plan.goalId()).andExpect(jsonPath("$.progressPercent").value(75.0));
    }

    @Test
    void aGoalAndADreamWithNothingUnderThemAreTyped() throws Exception {
        String token = register();
        Branch plan = PlanFixture.branch(mockMvc, objectMapper, token);
        mockMvc.perform(delete("/api/v1/steps/" + plan.stepId()).header("Authorization", bearer(token))).andExpect(status().isNoContent());
        setProgress(token, "goals", plan.goalId(), 45.5).andExpect(status().isOk()).andExpect(jsonPath("$.progressPercent").value(45.5));

        mockMvc.perform(delete("/api/v1/goals/" + plan.goalId()).header("Authorization", bearer(token))).andExpect(status().isNoContent());
        setProgress(token, "dreams", plan.dreamId(), 30).andExpect(status().isOk()).andExpect(jsonPath("$.progressPercent").value(30.0));
        read(token, "/api/v1/dreams/" + plan.dreamId()).andExpect(jsonPath("$.progressPercent").value(30.0));

        setProgress(token, "dreams", plan.dreamId(), 101).andExpect(status().isBadRequest());
        setProgress(token, "dreams", plan.dreamId(), -1).andExpect(status().isBadRequest());
        // Another user's dream is not found.
        setProgress(register(), "dreams", plan.dreamId(), 50).andExpect(status().isNotFound());
    }

    private ResultActions setProgress(String token, String resource, long id, double percent) throws Exception {
        return mockMvc.perform(patch("/api/v1/" + resource + "/" + id + "/progress").header("Authorization", bearer(token))
                .contentType(MediaType.APPLICATION_JSON).content(objectMapper.writeValueAsString(Map.of("progressPercent", percent))));
    }

    private ResultActions read(String token, String path) throws Exception {
        return mockMvc.perform(get(path).header("Authorization", bearer(token))).andExpect(status().isOk());
    }

    private static String bearer(String token) {
        return "Bearer " + token;
    }

    private String register() throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("fullName", "Progress Test",
                                "email", "typed-progress-" + System.nanoTime() + "@example.com", "password", "Steady-Harbor-Lamp-42"))))
                .andExpect(status().isCreated()).andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString()).get("token").asText();
    }
}
