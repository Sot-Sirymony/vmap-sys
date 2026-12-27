package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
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
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/**
 * CLAUDE.md Rule 11, the other way round: a Completed step is In progress again
 * once unfinished work arrives in it, and its goal with it. A step or goal that
 * was completed on purpose, with other work still open, stays Completed.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class StepReopensFlowTests {

    private static final String DUE = LocalDate.now().plusMonths(2).toString();

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void anUnfinishedTaskOpensTheStepAndItsGoalAgain() throws Exception {
        String token = register("reopen-add");
        PlanFixture.Branch plan = PlanFixture.branch(mockMvc, objectMapper, token);
        task(token, plan.stepId(), "COMPLETED");
        assertThat(statusOf(token, "steps", plan.stepId())).isEqualTo("COMPLETED");
        assertThat(statusOf(token, "goals", plan.goalId())).isEqualTo("COMPLETED");

        // Finished work changes nothing.
        task(token, plan.stepId(), "COMPLETED");
        assertThat(statusOf(token, "steps", plan.stepId())).isEqualTo("COMPLETED");

        long open = task(token, plan.stepId(), "NOT_STARTED");
        assertThat(statusOf(token, "steps", plan.stepId())).isEqualTo("IN_PROGRESS");
        assertThat(statusOf(token, "goals", plan.goalId())).isEqualTo("IN_PROGRESS");

        changeStatus(token, "tasks", open, "COMPLETED");
        assertThat(statusOf(token, "steps", plan.stepId())).isEqualTo("COMPLETED");
        assertThat(statusOf(token, "goals", plan.goalId())).isEqualTo("COMPLETED");
    }

    @Test
    void aTaskThatIsNoLongerDoneOpensItsStep() throws Exception {
        String token = register("reopen-untick");
        PlanFixture.Branch plan = PlanFixture.branch(mockMvc, objectMapper, token);
        long done = task(token, plan.stepId(), "COMPLETED");

        changeStatus(token, "tasks", done, "IN_PROGRESS");

        assertThat(statusOf(token, "steps", plan.stepId())).isEqualTo("IN_PROGRESS");
        assertThat(statusOf(token, "goals", plan.goalId())).isEqualTo("IN_PROGRESS");
    }

    @Test
    void anUnfinishedTaskThatIsMovedInOpensTheStep() throws Exception {
        String token = register("reopen-move");
        PlanFixture.Branch plan = PlanFixture.branch(mockMvc, objectMapper, token);
        long other = step(token, plan.goalId(), "NOT_STARTED");
        task(token, plan.stepId(), "COMPLETED");
        long moved = task(token, other, "NOT_STARTED");

        send(put("/api/tasks/" + moved), token, taskBody(plan.stepId(), "NOT_STARTED"));

        assertThat(statusOf(token, "steps", plan.stepId())).isEqualTo("IN_PROGRESS");
    }

    @Test
    void breakingDownADoneTaskOpensTheStep() throws Exception {
        String token = register("reopen-split");
        PlanFixture.Branch plan = PlanFixture.branch(mockMvc, objectMapper, token);
        long done = task(token, plan.stepId(), "COMPLETED");

        send(post("/api/tasks/" + done + "/split"), token, Map.of("originalOutcome", "KEEP",
                "rows", List.of(Map.of("title", "One", "dueDate", DUE), Map.of("title", "Two", "dueDate", DUE))));

        assertThat(statusOf(token, "steps", plan.stepId())).isEqualTo("IN_PROGRESS");
    }

    @Test
    void anUnfinishedStepOpensTheGoalAgain() throws Exception {
        String token = register("reopen-goal");
        PlanFixture.Branch plan = PlanFixture.branch(mockMvc, objectMapper, token);
        changeStatus(token, "steps", plan.stepId(), "COMPLETED");
        assertThat(statusOf(token, "goals", plan.goalId())).isEqualTo("COMPLETED");
        step(token, plan.goalId(), "COMPLETED");
        assertThat(statusOf(token, "goals", plan.goalId())).isEqualTo("COMPLETED");

        // Added.
        long added = step(token, plan.goalId(), "NOT_STARTED");
        assertThat(statusOf(token, "goals", plan.goalId())).isEqualTo("IN_PROGRESS");

        // Reopened by hand.
        changeStatus(token, "steps", added, "COMPLETED");
        assertThat(statusOf(token, "goals", plan.goalId())).isEqualTo("COMPLETED");
        changeStatus(token, "steps", added, "WAITING");
        assertThat(statusOf(token, "goals", plan.goalId())).isEqualTo("IN_PROGRESS");

        // Moved in from another goal.
        changeStatus(token, "steps", added, "COMPLETED");
        long otherGoal = PlanFixture.createdId(mockMvc, objectMapper, token, "/api/goals", Map.of("dreamId", plan.dreamId(), "title", "Other goal",
                "priority", "HIGH", "status", "IN_PROGRESS", "scheduleMode", "BOTTOM_UP"));
        long moved = step(token, otherGoal, "NOT_STARTED");
        send(put("/api/steps/" + moved), token, stepBody(plan.goalId(), "NOT_STARTED"));
        assertThat(statusOf(token, "goals", plan.goalId())).isEqualTo("IN_PROGRESS");
    }

    @Test
    void aGoalCompletedOnPurposeStaysWhenAStepIsAdded() throws Exception {
        String token = register("reopen-goal-purpose");
        PlanFixture.Branch plan = PlanFixture.branch(mockMvc, objectMapper, token);
        changeStatus(token, "goals", plan.goalId(), "COMPLETED");
        step(token, plan.goalId(), "NOT_STARTED");
        assertThat(statusOf(token, "goals", plan.goalId())).isEqualTo("COMPLETED");
    }

    @Test
    void whatWasCompletedOnPurposeStaysCompleted() throws Exception {
        String token = register("reopen-purpose");
        PlanFixture.Branch plan = PlanFixture.branch(mockMvc, objectMapper, token);
        long open = task(token, plan.stepId(), "NOT_STARTED");
        changeStatus(token, "steps", plan.stepId(), "COMPLETED");
        // Editing the task that was open, or adding another, does not undo that choice.
        changeStatus(token, "tasks", open, "IN_PROGRESS");
        task(token, plan.stepId(), "NOT_STARTED");
        assertThat(statusOf(token, "steps", plan.stepId())).isEqualTo("COMPLETED");

        // A goal completed with another step still open stays too, when a done step under it opens.
        long finished = step(token, plan.goalId(), "NOT_STARTED");
        task(token, finished, "COMPLETED");
        step(token, plan.goalId(), "NOT_STARTED");
        changeStatus(token, "goals", plan.goalId(), "COMPLETED");
        task(token, finished, "NOT_STARTED");
        assertThat(statusOf(token, "steps", finished)).isEqualTo("IN_PROGRESS");
        assertThat(statusOf(token, "goals", plan.goalId())).isEqualTo("COMPLETED");
    }

    @Test
    void aWorkbookKeepsWhatItSaysIsCompleted() throws Exception {
        String author = register("reopen-export");
        PlanFixture.Branch plan = PlanFixture.branch(mockMvc, objectMapper, author);
        task(author, plan.stepId(), "NOT_STARTED");
        changeStatus(author, "steps", plan.stepId(), "COMPLETED");
        long underway = step(author, plan.goalId(), "WAITING");
        task(author, underway, "COMPLETED");
        task(author, underway, "NOT_STARTED");
        changeStatus(author, "goals", plan.goalId(), "COMPLETED");
        byte[] workbook = mockMvc.perform(post("/api/excel/export").header("Authorization", "Bearer " + author))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsByteArray();

        String importer = register("reopen-import");
        mockMvc.perform(multipart("/api/excel/import").file(new MockMultipartFile("file", "plan.xlsx",
                        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", workbook))
                .header("Authorization", "Bearer " + importer)).andExpect(status().isOk());

        assertThat(json(get("/api/goals"), importer).get(0).get("status").asString()).isEqualTo("COMPLETED");
        JsonNode steps = json(get("/api/steps"), importer);
        assertThat(steps).hasSize(2);
        for (JsonNode step : steps) {
            assertThat(step.get("status").asString())
                    .isEqualTo("Fixture step".equals(step.get("title").asString()) ? "COMPLETED" : "IN_PROGRESS");
        }
    }

    private long step(String token, long goal, String status) throws Exception {
        return PlanFixture.createdId(mockMvc, objectMapper, token, "/api/steps", stepBody(goal, status));
    }

    private static Map<String, Object> stepBody(long goal, String status) {
        return Map.of("owner", "Me", "goalId", goal, "title", "Another step", "sequenceNumber", 2, "complex", false,
                "priority", "HIGH", "targetDate", DUE, "status", status);
    }

    private long task(String token, long step, String status) throws Exception {
        return PlanFixture.createdId(mockMvc, objectMapper, token, "/api/tasks", taskBody(step, status));
    }

    private static Map<String, Object> taskBody(long step, String status) {
        Map<String, Object> body = new HashMap<>(Map.of("stepId", step, "title", "A task", "owner", "Me", "priority", "HIGH", "dueDate", DUE));
        body.put("status", status);
        body.put("progressPercent", "COMPLETED".equals(status) ? 100 : 0);
        return body;
    }

    private void changeStatus(String token, String kind, long id, String status) throws Exception {
        send(patch("/api/" + kind + "/" + id + "/status"), token, Map.of("status", status, "manualOverride", "goals".equals(kind)));
    }

    private String statusOf(String token, String kind, long id) throws Exception {
        return read(token, kind, id).get("status").asString();
    }

    private JsonNode read(String token, String kind, long id) throws Exception {
        return json(get("/api/" + kind + "/" + id), token);
    }

    private JsonNode json(MockHttpServletRequestBuilder request, String token) throws Exception {
        return objectMapper.readTree(mockMvc.perform(request.header("Authorization", "Bearer " + token))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
    }

    private void send(MockHttpServletRequestBuilder request, String token, Object body) throws Exception {
        mockMvc.perform(request.header("Authorization", "Bearer " + token).contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(body))).andExpect(status().is2xxSuccessful());
    }

    private String register(String prefix) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("fullName", "V17 Test",
                                "email", prefix + "-" + System.nanoTime() + "@example.com",
                                "password", "Steady-Harbor-Lamp-42"))))
                .andExpect(status().isCreated()).andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString()).get("token").asString();
    }
}
