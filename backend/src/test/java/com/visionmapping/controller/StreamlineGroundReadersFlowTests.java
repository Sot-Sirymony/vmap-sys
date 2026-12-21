package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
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

/**
 * V82 (BRD 82, Phase 4, FR-82-20 to FR-82-27): Boil it down carried into stage
 * 1, the 90-day results, the export, the report and the connector's record.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class StreamlineGroundReadersFlowTests {

    private static final String PASSWORD = "Steady-Harbor-Lamp-42";
    private static final String FULL_NAME = "Dara Kim";
    private static final String BASE = "/api/streamline-reviews";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbc;

    private record Plan(String token, long goalId, List<Long> stepIds, List<Long> taskIds) {
    }

    @Test
    void ac82_03_anInheritedBeliefLinkedToATaskStartsItAtNotSureInQuestion() throws Exception {
        Plan plan = plan();
        JsonNode review = start(plan, true);
        long reviewId = review.get("id").asLong();
        long linked = itemOf(review, plan.taskIds().get(0));
        long checked = itemOf(review, plan.taskIds().get(1));
        boilDown(plan, reviewId, linked, checked);

        JsonNode question = read(mockMvc.perform(get(BASE + "/" + reviewId).header("Authorization", "Bearer " + plan.token()))
                .andExpect(status().isOk()));
        JsonNode item = find(question.get("items"), linked);
        assertThat(item.get("verdict").asString()).isEqualTo("NOT_SURE");
        assertThat(item.get("whyNeeded").asString()).isEqualTo("The bank needs three meetings");
        assertThat(item.get("fromGround").asBoolean()).isTrue();
        // A checked belief linked to an item leaves it unanswered.
        assertThat(find(question.get("items"), checked).get("verdict").isNull()).isTrue();

        JsonNode answered = read(send(put(BASE + "/" + reviewId + "/items/" + linked), plan.token(), Map.of("verdict", "NEEDED"))
                .andExpect(status().isOk()));
        assertThat(find(answered.get("items"), linked).get("fromGround").asBoolean()).isFalse();
    }

    @Test
    void ac82_05_theResultsCountTheNewAnswersTriedAndTheTestsFinished() throws Exception {
        Plan plan = plan();
        JsonNode review = start(plan, true);
        long reviewId = review.get("id").asLong();
        long option = boilDown(plan, reviewId, itemOf(review, plan.taskIds().get(0)), null);
        JsonNode tested = read(send(post(BASE + "/" + reviewId + "/options/" + option + "/test"), plan.token(),
                Map.of("dueDate", LocalDate.now().plusDays(3).toString(), "stepId", plan.stepIds().get(0))).andExpect(status().isOk()));
        long testTask = tested.get("ground").get("options").get(0).get("testTaskId").asLong();
        for (int stage = 1; stage <= 5; stage++) {
            send(post(BASE + "/" + reviewId + "/stages/" + stage + "/not-needed"), plan.token(), Map.of("reason", "Not needed for this test"))
                    .andExpect(status().isOk());
        }
        JsonNode results = results(plan);
        assertThat(results.get("optionsTried").asLong()).isEqualTo(1);
        assertThat(results.get("testsFinished").asLong()).isZero();
        jdbc.update("update task_items set status = 'COMPLETED', progress_percent = 100 where id = ?", testTask);
        assertThat(results(plan).get("testsFinished").asLong()).isEqualTo(1);
    }

    @Test
    void theExportHasTheBeliefsSheetAndTheTwoNewColumns() throws Exception {
        Plan plan = plan();
        JsonNode review = start(plan, true);
        long reviewId = review.get("id").asLong();
        boilDown(plan, reviewId, itemOf(review, plan.taskIds().get(0)), null);
        Map<String, Object> person = new HashMap<>(Map.of("text", "The manager signs every form", "basis", "CHECKED", "limit", true,
                "limitSource", "PERSON", "ownerName", "Vanna"));
        send(post(BASE + "/" + reviewId + "/beliefs"), plan.token(), person).andExpect(status().isOk());

        byte[] file = mockMvc.perform(post("/api/excel/export").header("Authorization", "Bearer " + plan.token()))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsByteArray();
        try (Workbook workbook = new XSSFWorkbook(new java.io.ByteArrayInputStream(file))) {
            Sheet beliefs = workbook.getSheet("Streamline Beliefs");
            assertThat(beliefs).isNotNull();
            assertThat(beliefs.getRow(0).getCell(1).getStringCellValue()).isEqualTo("Belief");
            List<String> rows = new ArrayList<>();
            for (int index = 1; index <= beliefs.getLastRowNum(); index++) {
                StringBuilder line = new StringBuilder();
                for (int cell = 0; cell < 5; cell++) {
                    line.append(beliefs.getRow(index).getCell(cell) == null ? "" : beliefs.getRow(index).getCell(cell).toString()).append('|');
                }
                rows.add(line.toString());
            }
            assertThat(rows).anyMatch(row -> row.contains("The bank needs three meetings|INHERITED||T-"));
            assertThat(rows).anyMatch(row -> row.contains("The manager signs every form|CHECKED|PERSON (Vanna)|"));

            Sheet streamline = workbook.getSheet("Streamline");
            int columns = streamline.getRow(0).getLastCellNum();
            assertThat(streamline.getRow(0).getCell(columns - 2).getStringCellValue()).isEqualTo("Real Goal");
            assertThat(streamline.getRow(0).getCell(columns - 1).getStringCellValue()).isEqualTo("New Options");
            assertThat(streamline.getRow(1).getCell(columns - 2).getStringCellValue()).isEqualTo("Get the deposit saved by June");
            assertThat(streamline.getRow(1).getCell(columns - 1).getStringCellValue()).isEqualTo("Ask for a smaller deposit");
        }
    }

    @Test
    void theReportCountsBoilItDownOnlyForFiveUsersOrMore() throws Exception {
        for (int user = 0; user < 5; user++) {
            Plan plan = plan();
            JsonNode review = start(plan, true);
            boilDown(plan, review.get("id").asLong(), itemOf(review, plan.taskIds().get(0)), null);
        }
        String adminEmail = "streamline-ground-admin-" + UUID.randomUUID() + "@example.com";
        String admin = register(adminEmail);
        jdbc.update("update app_users set role = 'ADMIN' where email = ?", adminEmail);
        String body = mockMvc.perform(get("/api/admin/streamline-report?days=30").header("Authorization", "Bearer " + admin))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        assertThat(body).doesNotContain("The bank needs three meetings");
        JsonNode report = objectMapper.readTree(body);
        assertThat(report.get("groundHidden").asBoolean()).isFalse();
        assertThat(report.get("reviewsWithGround").asLong()).isGreaterThanOrEqualTo(5);
        assertThat(report.get("beliefsInherited").asLong()).isGreaterThanOrEqualTo(5);
        assertThat(report.get("testsCreated").asLong()).isGreaterThanOrEqualTo(0);
    }

    // ---------- Fixtures ----------

    /** Boil it down done: a real goal, an inherited belief linked to one item, two more beliefs and one new answer. */
    private long boilDown(Plan plan, long reviewId, long inheritedItem, Long checkedItem) throws Exception {
        send(put(BASE + "/" + reviewId + "/ground"), plan.token(), Map.of("realGoal", "Get the deposit saved by June")).andExpect(status().isOk());
        send(post(BASE + "/" + reviewId + "/beliefs"), plan.token(), belief("The bank needs three meetings", "INHERITED", inheritedItem))
                .andExpect(status().isOk());
        send(post(BASE + "/" + reviewId + "/beliefs"), plan.token(), belief("Rent cannot go down", "CHECKED", checkedItem)).andExpect(status().isOk());
        send(post(BASE + "/" + reviewId + "/beliefs"), plan.token(), belief("I must save every month", "NOT_SURE", null)).andExpect(status().isOk());
        long option = read(send(post(BASE + "/" + reviewId + "/options"), plan.token(), Map.of("text", "Ask for a smaller deposit", "nobodyUses", true))
                .andExpect(status().isOk())).get("ground").get("options").get(0).get("id").asLong();
        send(post(BASE + "/" + reviewId + "/ground/complete"), plan.token(), Map.of()).andExpect(status().isOk());
        return option;
    }

    private JsonNode results(Plan plan) throws Exception {
        return read(mockMvc.perform(get("/api/streamline-results").header("Authorization", "Bearer " + plan.token())).andExpect(status().isOk()));
    }

    private static long itemOf(JsonNode review, long taskId) {
        for (JsonNode item : review.get("items")) {
            if (item.get("taskId").asLong() == taskId) {
                return item.get("id").asLong();
            }
        }
        throw new AssertionError("No item for task " + taskId);
    }

    private static JsonNode find(JsonNode items, long itemId) {
        for (JsonNode item : items) {
            if (item.get("id").asLong() == itemId) {
                return item;
            }
        }
        throw new AssertionError("No item " + itemId);
    }

    // ---------- Helpers ----------

    private static Map<String, Object> belief(String text, String basis, Long itemId) {
        Map<String, Object> body = new HashMap<>(Map.of("text", text, "basis", basis, "limit", false));
        if (itemId != null) {
            body.put("itemId", itemId);
        }
        return body;
    }

    private JsonNode start(Plan plan, boolean boilItDown) throws Exception {
        Map<String, Object> body = new HashMap<>(Map.of("goalId", plan.goalId(), "origin", "PLAN"));
        if (boilItDown) {
            body.put("boilItDown", true);
        }
        return read(send(post(BASE), plan.token(), body).andExpect(status().isCreated()));
    }

    private Plan plan() throws Exception {
        String email = "streamline-ground-" + UUID.randomUUID() + "@example.com";
        String token = register(email);
        long area = id(send(post("/api/vision-areas"), token, Map.of("name", "Finance", "priority", "HIGH", "status", "ACTIVE")));
        long dream = id(send(post("/api/dreams"), token, Map.of("visionAreaId", area, "title", "Own a home", "whyImportant", "It matters",
                "successDefinition", "Keys in hand", "dreamType", "LONG_TERM", "priority", "HIGH",
                "targetDate", LocalDate.now().plusMonths(6).toString(), "status", "ACTIVE", "scheduleMode", "BOTTOM_UP")));
        long goal = id(send(post("/api/goals"), token, Map.of("dreamId", dream, "title", "Save a deposit", "priority", "HIGH",
                "status", "IN_PROGRESS", "moonshot", false, "scheduleMode", "BOTTOM_UP")));
        List<Long> stepIds = new ArrayList<>();
        List<Long> taskIds = new ArrayList<>();
        for (int index = 1; index <= 2; index++) {
            stepIds.add(step(token, goal, index));
        }
        for (long stepId : stepIds) {
            Map<String, Object> task = new HashMap<>(Map.of("stepId", stepId, "title", "Task", "owner", "Me",
                    "priority", "MEDIUM", "estimatedHours", 2, "dueDate", LocalDate.now().plusDays(10).toString(),
                    "status", "NOT_STARTED", "progressPercent", 0));
            taskIds.add(id(send(post("/api/tasks"), token, task)));
        }
        return new Plan(token, goal, stepIds, taskIds);
    }

    /** A second goal under the same dream as the given goal. */
    private long goal(String token, long sameDreamAs) throws Exception {
        Long dream = jdbc.queryForObject("select dream_id from goals where id = ?", Long.class, sameDreamAs);
        return id(send(post("/api/goals"), token, Map.of("dreamId", dream, "title", "Raise income", "priority", "MEDIUM",
                "status", "IN_PROGRESS", "moonshot", false, "scheduleMode", "BOTTOM_UP")));
    }

    private long step(String token, long goal, int sequence) throws Exception {
        return id(send(post("/api/steps"), token, Map.of("goalId", goal, "title", "Step " + sequence, "owner", "Me",
                "sequenceNumber", sequence, "complex", false, "priority", "MEDIUM",
                "targetDate", LocalDate.now().plusDays(30).toString(), "status", "NOT_STARTED")));
    }

    private long id(ResultActions result) throws Exception {
        return read(result.andExpect(status().isCreated())).get("id").asLong();
    }

    private String register(String email) throws Exception {
        return read(mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("fullName", FULL_NAME, "email", email, "password", PASSWORD))))
                .andExpect(status().isCreated())).get("token").asString();
    }

    private ResultActions send(MockHttpServletRequestBuilder request, String token, Object body) throws Exception {
        return mockMvc.perform(request.header("Authorization", "Bearer " + token).contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(body)));
    }

    private JsonNode read(ResultActions result) throws Exception {
        return objectMapper.readTree(result.andReturn().getResponse().getContentAsString());
    }
}
