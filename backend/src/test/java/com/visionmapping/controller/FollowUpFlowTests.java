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
import com.visionmapping.service.support.FollowUpRecorder;
import com.visionmapping.support.PlanFixture;
import com.visionmapping.support.PlanFixture.Branch;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;

/** V42 — follow-up actions for obstacles, helpers, partners and messages (FUC-01 to FUC-07). */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class FollowUpFlowTests {

    private static final String DUE = LocalDate.now().plusDays(10).toString();

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private JdbcTemplate jdbc;

    // ---------- FUC-01: an obstacle itself ----------

    @Test
    void anObstacleGetsATaskOnItsStepMovesToInProgressAndIsNeverResolvedByIt() throws Exception {
        String token = register();
        Branch plan = PlanFixture.branch(mockMvc, objectMapper, token);
        long obstacle = obstacle(token, plan.stepId());

        JsonNode created = read(followUp(token, Map.of("sourceType", "OBSTACLE", "sourceId", obstacle, "kind", "TASK",
                "title", "Ask the ethics office for access", "owner", "Me", "priority", "HIGH", "date", DUE))
                .andExpect(status().isCreated()));
        assertThat(created.get("kind").asText()).isEqualTo("TASK");
        assertThat(created.get("sourceLabel").asText()).isEqualTo("No access to the survey data");
        assertThat(created.get("open").asBoolean()).isTrue();
        long taskId = created.get("recordId").asLong();
        mockMvc.perform(get("/api/v1/tasks/" + taskId).header("Authorization", bearer(token)))
                .andExpect(jsonPath("$.stepId").value(plan.stepId()))
                .andExpect(jsonPath("$.description").value("Acts on the obstacle \"No access to the survey data\"."));
        obstacleStatus(token, obstacle, "IN_PROGRESS");
        mockMvc.perform(get("/api/v1/obstacles/" + obstacle).header("Authorization", bearer(token)))
                .andExpect(jsonPath("$.action.id").value(taskId));

        taskStatus(token, taskId, "COMPLETED");
        // D-42-4: completing the action suggests Resolve in the app; it never resolves on its own.
        obstacleStatus(token, obstacle, "IN_PROGRESS");
    }

    @Test
    void anObstacleStepJoinsItsGoalAndAClosedObstacleTakesNoAction() throws Exception {
        String token = register();
        Branch plan = PlanFixture.branch(mockMvc, objectMapper, token);
        long obstacle = obstacle(token, plan.stepId());
        JsonNode created = read(followUp(token, Map.of("sourceType", "OBSTACLE", "sourceId", obstacle, "kind", "STEP",
                "title", "Get data access", "owner", "Me", "priority", "MEDIUM", "date", DUE)).andExpect(status().isCreated()));
        mockMvc.perform(get("/api/v1/steps/" + created.get("recordId").asLong()).header("Authorization", bearer(token)))
                .andExpect(jsonPath("$.goalId").value(plan.goalId()));

        // Resolving needs a root cause (V19), so the closed obstacle is made resolved.
        long closed = PlanFixture.createdId(mockMvc, objectMapper, token, "/api/v1/obstacles", Map.of("title", "Old problem",
                "obstacleType", "SYSTEM", "severity", "LOW", "status", "RESOLVED", "rootCause", "No account", "relatedStepId", plan.stepId()));
        followUp(token, Map.of("sourceType", "OBSTACLE", "sourceId", closed, "kind", "TASK", "title", "x", "owner", "Me",
                "priority", "LOW", "date", DUE)).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("This obstacle is closed, so it needs no new action."));
    }

    // ---------- FUC-02: second follow-up, one open at a time ----------

    @Test
    void aMessageGetsASecondFollowUpOnceTheFirstIsDoneButNeverTwoOpen() throws Exception {
        String token = register();
        Branch plan = PlanFixture.branch(mockMvc, objectMapper, token);
        long message = PlanFixture.createdId(mockMvc, objectMapper, token, "/api/v1/communication-messages",
                Map.of("subject", "Ask Dr Lim for the dataset", "status", "DRAFT"));

        long first = read(followUp(token, task("MESSAGE", message, "Send the request", plan.stepId())).andExpect(status().isCreated()))
                .get("recordId").asLong();
        followUp(token, task("MESSAGE", message, "Too early", plan.stepId())).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("It already has an open action: Send the request. Add the next one when it is done."));
        taskStatus(token, first, "COMPLETED");
        messageStatus(token, message, "SENT");

        long second = read(followUp(token, task("MESSAGE", message, "Second follow-up with Dr Lim", plan.stepId()))
                .andExpect(status().isCreated())).get("recordId").asLong();
        taskStatus(token, second, "COMPLETED");
        messageStatus(token, message, "FOLLOWED_UP");

        JsonNode history = read(mockMvc.perform(get("/api/v1/follow-ups").param("sourceType", "MESSAGE").param("sourceId", String.valueOf(message))
                .header("Authorization", bearer(token))).andExpect(status().isOk()));
        List<String> titles = new ArrayList<>();
        history.forEach(row -> titles.add(row.get("title").asText()));
        assertThat(titles).containsExactly("Second follow-up with Dr Lim", "Send the request");
    }

    @Test
    void aSourceTakesAtMostTenFollowUps() throws Exception {
        String token = register();
        Branch plan = PlanFixture.branch(mockMvc, objectMapper, token);
        long partner = PlanFixture.createdId(mockMvc, objectMapper, token, "/api/v1/partners",
                Map.of("name", "Dr Sok", "supportType", "MENTOR", "status", "TO_CONTACT"));
        for (int i = 0; i < FollowUpRecorder.MAX_PER_SOURCE; i++) {
            long id = read(followUp(token, task("PARTNER", partner, "Contact " + i, plan.stepId())).andExpect(status().isCreated()))
                    .get("recordId").asLong();
            taskStatus(token, id, "COMPLETED");
        }
        followUp(token, task("PARTNER", partner, "One too many", plan.stepId())).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("This already has 10 follow-up actions, the most it can have."));
    }

    // ---------- FUC-03 / D-42-7: helpers, the full list, and labels ----------

    @Test
    void aHelperFollowUpIsListedWithItsObstacleAndAllFollowUpsCarryTheirSource() throws Exception {
        String token = register();
        Branch plan = PlanFixture.branch(mockMvc, objectMapper, token);
        long helper = PlanFixture.createdId(mockMvc, objectMapper, token, "/api/v1/helpers",
                Map.of("category", "KNOWLEDGE", "kind", "BOOK", "name", "Survey Methods"));
        Map<String, Object> body = new HashMap<>(Map.of("title", "Weak on sampling", "obstacleType", "KNOWLEDGE", "severity", "MEDIUM",
                "status", "OPEN", "relatedStepId", plan.stepId()));
        body.put("helpers", List.of(Map.of("helperId", helper, "helpStatus", "TO_ASK")));
        long obstacle = PlanFixture.createdId(mockMvc, objectMapper, token, "/api/v1/obstacles", body);

        Map<String, Object> request = new HashMap<>(Map.of("sourceType", "OBSTACLE_HELPER", "sourceId", helper, "kind", "TASK",
                "title", "Read chapter 3", "owner", "Me", "priority", "MEDIUM", "date", DUE));
        followUp(token, request).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Say which obstacle this helper is on."));
        request.put("parentId", obstacle);
        JsonNode created = read(followUp(token, request).andExpect(status().isCreated()));
        assertThat(created.get("sourceLabel").asText()).isEqualTo("Survey Methods · Weak on sampling");

        JsonNode all = read(mockMvc.perform(get("/api/v1/follow-ups").header("Authorization", bearer(token))).andExpect(status().isOk()));
        assertThat(all).hasSize(1);
        assertThat(all.get(0).get("sourceType").asText()).isEqualTo("OBSTACLE_HELPER");
        assertThat(all.get(0).get("parentId").asLong()).isEqualTo(obstacle);
    }

    // ---------- FUC-06 / FUC-07: archiving and ownership ----------

    @Test
    void archivingTheTaskFreesTheSourceAndAnotherUserCannotSeeOrAct() throws Exception {
        String token = register();
        Branch plan = PlanFixture.branch(mockMvc, objectMapper, token);
        long obstacle = obstacle(token, plan.stepId());
        long first = read(followUp(token, task("OBSTACLE", obstacle, "First try", plan.stepId())).andExpect(status().isCreated()))
                .get("recordId").asLong();
        mockMvc.perform(delete("/api/v1/tasks/" + first).header("Authorization", bearer(token))).andExpect(status().isNoContent());
        followUp(token, task("OBSTACLE", obstacle, "Second try", plan.stepId())).andExpect(status().isCreated());

        String stranger = register();
        followUp(stranger, task("OBSTACLE", obstacle, "Not mine", plan.stepId())).andExpect(status().isNotFound());
        mockMvc.perform(get("/api/v1/follow-ups").param("sourceType", "OBSTACLE").param("sourceId", String.valueOf(obstacle))
                .header("Authorization", bearer(stranger))).andExpect(status().isNotFound());
        JsonNode theirs = read(mockMvc.perform(get("/api/v1/follow-ups").header("Authorization", bearer(stranger))).andExpect(status().isOk()));
        assertThat(theirs).isEmpty();
    }

    @Test
    void theMigrationTableHoldsOneRowPerAction() throws Exception {
        String token = register();
        Branch plan = PlanFixture.branch(mockMvc, objectMapper, token);
        long obstacle = obstacle(token, plan.stepId());
        followUp(token, task("OBSTACLE", obstacle, "Do it", plan.stepId())).andExpect(status().isCreated());
        Integer rows = jdbc.queryForObject("select count(*) from follow_up_actions where source_type = 'OBSTACLE' and source_id = ?",
                Integer.class, obstacle);
        assertThat(rows).isEqualTo(1);
    }

    // ---------- FUC-08: the Excel Source column ----------

    @Test
    void theExcelExportShowsWhatEachFollowUpActsOn() throws Exception {
        String token = register();
        Branch plan = PlanFixture.branch(mockMvc, objectMapper, token);
        long obstacle = obstacle(token, plan.stepId());
        long taskId = read(followUp(token, task("OBSTACLE", obstacle, "Ask the ethics office", plan.stepId())).andExpect(status().isCreated()))
                .get("recordId").asLong();
        byte[] bytes = mockMvc.perform(post("/api/excel/export").header("Authorization", bearer(token)))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsByteArray();
        try (org.apache.poi.ss.usermodel.Workbook workbook = org.apache.poi.ss.usermodel.WorkbookFactory.create(new java.io.ByteArrayInputStream(bytes))) {
            org.apache.poi.ss.usermodel.Sheet sheet = workbook.getSheet("Tasks");
            org.apache.poi.ss.usermodel.Row header = sheet.getRow(0);
            // V68 added Planned Week after Source, so the column is found by its name.
            int source = -1;
            for (int cell = 0; cell < header.getLastCellNum(); cell++) {
                if ("Source".equals(header.getCell(cell).getStringCellValue())) {
                    source = cell;
                }
            }
            assertThat(source).as("Source column").isNotNegative();
            // Cells are read as shown, so a text cell in the ID column (any row) cannot break the lookup.
            org.apache.poi.ss.usermodel.DataFormatter cells = new org.apache.poi.ss.usermodel.DataFormatter();
            String found = null;
            for (int i = 1; i <= sheet.getLastRowNum(); i++) {
                org.apache.poi.ss.usermodel.Row row = sheet.getRow(i);
                if (row != null && cells.formatCellValue(row.getCell(0)).equals(String.valueOf(taskId))) {
                    found = cells.formatCellValue(row.getCell(source));
                }
            }
            assertThat(found).isEqualTo("Obstacle: No access to the survey data");
        }
    }

    private static Map<String, Object> task(String type, long sourceId, String title, long stepId) {
        return new HashMap<>(Map.of("sourceType", type, "sourceId", sourceId, "kind", "TASK", "title", title, "owner", "Me",
                "priority", "HIGH", "date", DUE, "stepId", stepId));
    }

    private long obstacle(String token, long stepId) throws Exception {
        return PlanFixture.createdId(mockMvc, objectMapper, token, "/api/v1/obstacles", Map.of("title", "No access to the survey data",
                "obstacleType", "SYSTEM", "severity", "HIGH", "status", "OPEN", "relatedStepId", stepId,
                "solution", "Ask the ethics office"));
    }

    private ResultActions followUp(String token, Map<String, Object> body) throws Exception {
        return mockMvc.perform(post("/api/v1/follow-ups").header("Authorization", bearer(token))
                .contentType(MediaType.APPLICATION_JSON).content(objectMapper.writeValueAsString(body)));
    }

    private void taskStatus(String token, long taskId, String status) throws Exception {
        mockMvc.perform(patch("/api/v1/tasks/" + taskId + "/status").header("Authorization", bearer(token))
                .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"" + status + "\"}")).andExpect(status().isOk());
    }

    private void obstacleStatus(String token, long id, String expected) throws Exception {
        mockMvc.perform(get("/api/v1/obstacles/" + id).header("Authorization", bearer(token))).andExpect(jsonPath("$.status").value(expected));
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
                        .content(objectMapper.writeValueAsString(Map.of("fullName", "Follow Up Test",
                                "email", "follow-up-" + System.nanoTime() + "@example.com", "password", "Steady-Harbor-Lamp-42"))))
                .andExpect(status().isCreated()).andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString()).get("token").asText();
    }
}
