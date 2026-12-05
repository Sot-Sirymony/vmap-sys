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
 * one with children has its progress worked out from them, unless the user
 * gives it a custom progress (V38.13).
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

        // A task makes the step follow its task: a value typed with no children is not custom.
        long task = PlanFixture.createdId(mockMvc, objectMapper, token, "/api/tasks", Map.of("stepId", plan.stepId(), "title", "Call",
                "owner", "Me", "priority", "MEDIUM", "dueDate", LocalDate.now().plusDays(7).toString(), "status", "NOT_STARTED",
                "progressPercent", 20));
        read(token, "/api/v1/steps/" + plan.stepId()).andExpect(jsonPath("$.progressPercent").value(20.0))
                .andExpect(jsonPath("$.progressCustom").value(false));

        // Archiving the only task leaves the step with nothing under it: it keeps its value and can be typed again.
        mockMvc.perform(delete("/api/v1/tasks/" + task).header("Authorization", bearer(token))).andExpect(status().isNoContent());
        read(token, "/api/v1/steps/" + plan.stepId()).andExpect(jsonPath("$.progressPercent").value(20.0));
        setProgress(token, "steps", plan.stepId(), 75).andExpect(status().isOk());
        read(token, "/api/v1/goals/" + plan.goalId()).andExpect(jsonPath("$.progressPercent").value(75.0));
    }

    /** V38.13: a dream, goal or step with children may keep a custom progress until it is removed. */
    @Test
    void parentsTakeACustomProgressUntilItIsRemoved() throws Exception {
        String token = register();
        Branch plan = PlanFixture.branch(mockMvc, objectMapper, token);
        PlanFixture.createdId(mockMvc, objectMapper, token, "/api/tasks", Map.of("stepId", plan.stepId(), "title", "Call",
                "owner", "Me", "priority", "MEDIUM", "dueDate", LocalDate.now().plusDays(7).toString(), "status", "NOT_STARTED",
                "progressPercent", 20));

        // Step: the custom value replaces its tasks' average, and its goal averages the custom value.
        setProgress(token, "steps", plan.stepId(), 90).andExpect(status().isOk())
                .andExpect(jsonPath("$.progressPercent").value(90.0)).andExpect(jsonPath("$.progressCustom").value(true));
        read(token, "/api/v1/goals/" + plan.goalId()).andExpect(jsonPath("$.progressPercent").value(90.0));

        // A task change no longer moves a custom step.
        long second = PlanFixture.createdId(mockMvc, objectMapper, token, "/api/tasks", Map.of("stepId", plan.stepId(), "title", "Write",
                "owner", "Me", "priority", "MEDIUM", "dueDate", LocalDate.now().plusDays(7).toString(), "status", "NOT_STARTED",
                "progressPercent", 40));
        read(token, "/api/v1/steps/" + plan.stepId()).andExpect(jsonPath("$.progressPercent").value(90.0));

        // Goal and dream take a custom value too.
        setProgress(token, "goals", plan.goalId(), 10).andExpect(status().isOk())
                .andExpect(jsonPath("$.progressPercent").value(10.0)).andExpect(jsonPath("$.progressCustom").value(true));
        setProgress(token, "dreams", plan.dreamId(), 55).andExpect(status().isOk())
                .andExpect(jsonPath("$.progressPercent").value(55.0)).andExpect(jsonPath("$.progressCustom").value(true));

        // Removing the step's custom value: back to its tasks' average (20 and 40); the custom goal stays at 10.
        clearProgress(token, "steps", plan.stepId()).andExpect(status().isOk())
                .andExpect(jsonPath("$.progressPercent").value(30.0)).andExpect(jsonPath("$.progressCustom").value(false));
        read(token, "/api/v1/goals/" + plan.goalId()).andExpect(jsonPath("$.progressPercent").value(10.0));

        // Removing the goal's custom value: back to its step's average.
        clearProgress(token, "goals", plan.goalId()).andExpect(status().isOk())
                .andExpect(jsonPath("$.progressPercent").value(30.0)).andExpect(jsonPath("$.progressCustom").value(false));
        clearProgress(token, "dreams", plan.dreamId()).andExpect(status().isOk()).andExpect(jsonPath("$.progressCustom").value(false));

        // Another user's items are not found.
        clearProgress(register(), "steps", plan.stepId()).andExpect(status().isNotFound());
        mockMvc.perform(delete("/api/v1/tasks/" + second).header("Authorization", bearer(token))).andExpect(status().isNoContent());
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

    private ResultActions clearProgress(String token, String resource, long id) throws Exception {
        return mockMvc.perform(delete("/api/v1/" + resource + "/" + id + "/progress").header("Authorization", bearer(token)));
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
