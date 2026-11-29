package com.visionmapping.excel;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assumptions.assumeTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

/**
 * Writes the Excel import/export template to {@code data/import/}, using the
 * app's own export, so its sheets, columns, dropdowns and Instructions always
 * match the current version. It fills one small example plan (CLAUDE.md "Ideal
 * User Flow"), exports it, then imports the file into a fresh account and
 * checks nothing was skipped.
 *
 * <p>Skipped in a normal build. Run it after any change to the workbook:
 * {@code mvn test -Dtest=ExcelTemplateWriter -Dvms.template.write=true}.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ExcelTemplateWriter {

    static final Path TEMPLATE = Path.of("../data/import/Vision_Mapping_Import_Template.xlsx");
    private static final String PASSWORD = "Steady-Harbor-Lamp-42";
    private static final LocalDate TODAY = LocalDate.now();

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void writeTheTemplate() throws Exception {
        assumeTrue(Boolean.getBoolean("vms.template.write"), "set -Dvms.template.write=true to write the template");
        String author = register("template-author");
        examplePlan(author);

        byte[] workbook = mockMvc.perform(post("/api/excel/export").header("Authorization", "Bearer " + author))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsByteArray();

        // The template must import cleanly before it is written.
        String importer = register("template-importer");
        MockMultipartFile upload = new MockMultipartFile("file", TEMPLATE.getFileName().toString(),
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", workbook);
        JsonNode summary = objectMapper.readTree(mockMvc.perform(multipart("/api/excel/import").file(upload)
                        .header("Authorization", "Bearer " + importer))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
        assertThat(summary.get("skippedRecords").asInt()).as(summary.toString()).isZero();
        assertThat(summary.path("validationErrors")).as(summary.toString()).isEmpty();

        Files.createDirectories(TEMPLATE.getParent());
        Path temporary = Files.createTempFile(TEMPLATE.getParent(), "template-", ".xlsx");
        Files.write(temporary, workbook);
        Files.move(temporary, TEMPLATE, StandardCopyOption.REPLACE_EXISTING);
    }

    /** One row (or two) on every sheet, so each sheet shows its shape and allowed values. */
    private void examplePlan(String token) throws Exception {
        long area = id(token, "/api/vision-areas", Map.of("name", "Career Development",
                "description", "Grow as a public health researcher", "priority", "HIGH", "status", "ACTIVE"));
        long dream = id(token, "/api/dreams", Map.of("visionAreaId", area,
                "title", "Become a strong AI-assisted public health researcher",
                "whyImportant", "Better evidence for health decisions in my country",
                "successDefinition", "One concept note approved by my mentor", "dreamType", "LONG_TERM",
                "priority", "HIGH", "targetDate", TODAY.plusMonths(12).toString(), "status", "ACTIVE", "scheduleMode", "BOTTOM_UP"));
        long goal = id(token, "/api/goals", Map.of("dreamId", dream, "title", "Prepare one concept note",
                "successCriteria", "A complete draft with objectives and methods", "priority", "HIGH",
                "targetDate", TODAY.plusMonths(4).toString(), "status", "IN_PROGRESS", "scheduleMode", "BOTTOM_UP"));
        long selectTopic = id(token, "/api/steps", Map.of("goalId", goal, "title", "Select topic", "owner", "Me",
                "sequenceNumber", 1, "complex", false, "priority", "MEDIUM",
                "targetDate", TODAY.plusWeeks(2).toString(), "status", "IN_PROGRESS"));
        long search = id(token, "/api/steps", Map.of("goalId", goal, "title", "Search literature", "owner", "Me",
                "sequenceNumber", 2, "complex", true, "priority", "HIGH",
                "targetDate", TODAY.plusWeeks(6).toString(), "status", "NOT_STARTED"));
        long pubmed = id(token, "/api/tasks", task(search, "Search PubMed", "IN_PROGRESS", 40, null));
        id(token, "/api/tasks", task(selectTopic, "List three possible topics", "NOT_STARTED", 0, null));
        long articles = id(token, "/api/tasks", task(search, "Save 15 articles", "BLOCKED", 0,
                "No access to paid journals"));

        long mentor = id(token, "/api/partners", Map.of("name", "Dr Sok", "role", "Research mentor",
                "organization", "National Institute of Public Health", "supportType", "MENTOR", "status", "CONTACTED"));
        id(token, "/api/communication-messages", Map.of("partnerId", mentor, "audience", "Dr Sok",
                "purpose", "Get feedback on my topic", "subject", "Feedback on a concept note topic",
                "request", "A 20-minute call next week", "status", "DRAFT"));
        id(token, "/api/reviews", Map.of("reviewType", "WEEKLY", "reviewDate", LocalDateTime.now().withNano(0).toString(),
                "summary", "Topic list started; journal access is the main blocker"));
        id(token, "/api/progress-logs", Map.of("relatedTaskId", pubmed, "progressPercentBefore", 0, "progressPercentAfter", 40,
                "note", "Ran the first two searches"));

        // V38: helpers, and the obstacle they help with. V38.2: the first shows a
        // Reference Code (provider "University library" gives U01); Dr Sok shows it can be blank.
        long library = id(token, "/api/v1/helpers", Map.of("category", "SYSTEM", "kind", "ACCESS",
                "name", "University library login", "details", "University library | Ask the desk for a reader account",
                "linkUrl", "https://example.org/library", "referenceCode", "U01"));
        long sok = id(token, "/api/v1/helpers", Map.of("category", "KNOWLEDGE", "kind", "PERSON", "name", "Dr Sok",
                "partnerId", mentor));
        Map<String, Object> obstacle = new HashMap<>(Map.of("title", "No access to paid journals", "obstacleType", "SYSTEM",
                "severity", "HIGH", "status", "OPEN", "relatedTaskId", articles,
                "solution", "Get a library reader account, or ask my mentor to share articles"));
        obstacle.put("helpers", List.of(
                Map.of("helperId", library, "helpStatus", "TO_ASK", "note", "Library desk opens at 8am"),
                Map.of("helperId", sok, "helpStatus", "ASKED", "note", "Emailed on Monday")));
        id(token, "/api/v1/obstacles", obstacle);
    }

    private static Map<String, Object> task(long stepId, String title, String status, int progress, String blocker) {
        Map<String, Object> body = new HashMap<>(Map.of("stepId", stepId, "title", title, "owner", "Me", "priority", "HIGH",
                "startDate", TODAY.toString(), "dueDate", TODAY.plusWeeks(3).toString(), "status", status,
                "progressPercent", progress, "nextAction", "Block one hour on Monday morning"));
        body.put("blockerReason", blocker);
        return body;
    }

    private long id(String token, String path, Map<String, Object> body) throws Exception {
        String content = mockMvc.perform(post(path).header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON).content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(content).get("id").asLong();
    }

    private String register(String prefix) throws Exception {
        String email = prefix + "-" + System.nanoTime() + "@example.com";
        String content = mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("fullName", "Template User", "email", email, "password", PASSWORD))))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(content).get("token").asText();
    }
}
