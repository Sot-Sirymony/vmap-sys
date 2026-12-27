package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assumptions.assumeTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.visionmapping.entity.ExcelImport;
import com.visionmapping.repository.ExcelImportRepository;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.time.Duration;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Consumer;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.AbstractMockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.MockMultipartHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/** V108 phase 5 (FR-108-31 to FR-108-35, FR-110-06 to FR-110-10): check, leave out, undo, and the Reviews sheet. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ExcelImportV108FlowTests {

    private static final int TITLE = 3;

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private ObjectMapper objectMapper;
    @Autowired
    private ExcelImportRepository imports;
    @Autowired
    private org.springframework.jdbc.core.JdbcTemplate jdbc;

    private String token;
    private long dreamId;
    private long stepId;
    private long taskId;

    @BeforeEach
    void aSmallPlan() throws Exception {
        token = register();
        String soon = LocalDate.now().plusMonths(2).toString();
        long areaId = create("/vision-areas", Map.of("name", "Career", "priority", "HIGH", "status", "ACTIVE"));
        dreamId = create("/dreams", Map.of("visionAreaId", areaId, "title", "Become a researcher", "whyImportant", "Impact",
                "dreamType", "LONG_TERM", "priority", "HIGH", "targetDate", soon, "status", "ACTIVE", "scheduleMode", "BOTTOM_UP"));
        long goalId = create("/goals", Map.of("dreamId", dreamId, "title", "Learn AI tools", "priority", "HIGH", "targetDate", soon,
                "status", "NOT_STARTED", "scheduleMode", "BOTTOM_UP"));
        stepId = create("/steps", Map.of("owner", "Me", "goalId", goalId, "title", "Search literature", "sequenceNumber", 1, "complex", true,
                "priority", "HIGH", "targetDate", soon, "status", "NOT_STARTED"));
        taskId = createTask("Search PubMed");
    }

    // --- FR-108-31, FR-108-32 ---------------------------------------------------

    @Test
    void theSameFileAddsNothingWhenExistingRowsAreLeftOutAndTheCheckSaidSo() throws Exception {
        long helperId = create("/helpers", Map.of("category", "KNOWLEDGE", "kind", "BOOK", "name", "Research methods"));
        create("/obstacles", Map.of("relatedStepId", stepId, "title", "No library card", "obstacleType", "KNOWLEDGE", "severity", "LOW",
                "status", "OPEN", "helpers", List.of(Map.of("helperId", helperId, "helpStatus", "ASKED"))));
        create("/obstacles", Map.of("relatedTaskId", taskId, "title", "Slow internet", "obstacleType", "SYSTEM", "severity", "LOW",
                "status", "RESOLVED", "rootCause", "Old router"));
        byte[] file = export();

        JsonNode check = check(file);
        assertThat(check.at("/leaveOut/toAdd").asInt()).isZero();
        assertThat(check.at("/leaveOut/skipped").asInt()).isZero();
        assertThat(check.at("/leaveOut/alreadyThere").asInt()).isEqualTo(9);
        assertThat(check.at("/leaveOut/alreadyThereBySheet/Obstacles").asInt()).isEqualTo(2);
        // Added again, the resolved obstacle needs more than the file holds.
        assertThat(check.at("/addAgain/toAdd").asInt()).isEqualTo(8);
        assertThat(check.at("/addAgain/skipped").asInt()).isEqualTo(1);
        assertThat(list("/tasks")).hasSize(1);
        assertThat(undoable()).isEmpty();

        JsonNode summary = importFile(file, "LEAVE_OUT");
        assertThat(summary.get("createdRecords").asInt()).isZero();
        assertThat(summary.get("alreadyThere").asInt()).isEqualTo(9);
        assertThat(summary.get("importId").isNull()).isTrue();
        assertThat(list("/tasks")).hasSize(1);
        assertThat(list("/vision-areas")).hasSize(1);
    }

    @Test
    void oneNewRowGoesUnderTheRecordThatIsThere() throws Exception {
        byte[] file = edit(export(), book -> {
            Sheet tasks = book.getSheet("Tasks");
            copyTask(tasks, 2, "Read ten articles");
            // Case and spaces do not make a title another one.
            tasks.getRow(1).getCell(TITLE).setCellValue("  search   PUBMED ");
        });

        JsonNode summary = importFile(file, "LEAVE_OUT");

        assertThat(summary.get("createdRecords").asInt()).isEqualTo(1);
        assertThat(summary.at("/rowsBySheet/Tasks").asInt()).isEqualTo(1);
        List<JsonNode> tasks = list("/tasks");
        assertThat(tasks).hasSize(2).allSatisfy(task -> assertThat(task.get("stepId").asLong()).isEqualTo(stepId));
        assertThat(tasks).extracting(task -> task.get("title").asString()).contains("Read ten articles");
    }

    @Test
    void twoItemsWithOneTitleAreBothThere() throws Exception {
        createTask("Search PubMed");
        byte[] file = export();
        // Without IDs, as in a file typed by hand.
        byte[] typed = edit(file, book -> {
            book.getSheet("Tasks").getRow(1).getCell(0).setBlank();
            book.getSheet("Tasks").getRow(2).getCell(0).setBlank();
        });
        assertThat(check(file).at("/leaveOut/toAdd").asInt()).isZero();
        assertThat(check(typed).at("/leaveOut/toAdd").asInt()).isZero();
    }

    @Test
    void withoutAChoiceEverythingIsAddedAsBefore() throws Exception {
        JsonNode summary = importFile(export(), null);
        assertThat(summary.get("createdRecords").asInt()).isEqualTo(5);
        assertThat(list("/vision-areas")).hasSize(2);
    }

    @Test
    void anArchivedItemIsNotThereAndAnotherPersonsPlanNeverCounts() throws Exception {
        byte[] file = export();
        perform(patchArchive("/tasks/" + taskId));
        assertThat(check(file).at("/leaveOut/toAdd").asInt()).isEqualTo(1);
        token = register();
        assertThat(check(file).at("/leaveOut/toAdd").asInt()).isEqualTo(5);
    }

    // --- FR-108-34 --------------------------------------------------------------

    @Test
    void eachSkippedRowHasAReasonWithSheetRowAndValues() throws Exception {
        byte[] file = edit(export(), book -> {
            Sheet tasks = book.getSheet("Tasks");
            copyTask(tasks, 2, "x".repeat(221));
            copyTask(tasks, 3, "No date").getCell(7).setCellValue("soon");
            copyTask(tasks, 4, "Blocked").getCell(8).setCellValue("BLOCKED");
            copyTask(tasks, 5, "Nowhere").getCell(2).setCellValue("S-999");
            copyTask(tasks, 6, "").getCell(5).setCellValue("URGENT");
            copyTask(tasks, 7, "Urgent").getCell(5).setCellValue("URGENT");
            copyTask(tasks, 8, "Too far").getCell(9).setCellValue("150");
            Sheet dreams = book.getSheet("Dreams");
            Row dream = copyRow(dreams, 2);
            dream.getCell(TITLE).setCellValue("No reason");
            dream.getCell(4).setBlank();
            Row late = copyRow(dreams, 3);
            late.getCell(TITLE).setCellValue("Backwards");
            late.createCell(10).setCellValue("2199-01-01");
        });

        JsonNode outcome = check(file).get("leaveOut");

        assertThat(outcome.get("problems").valueStream().map(ExcelImportV108FlowTests::inWords).toList()).containsExactly(
                "Dreams 3: A dream that is more than an idea needs a text in \"Why Important\". {}",
                "Dreams 4: The start date is after the target date. {}",
                "Tasks 3: \"{column}\" is too long. It can have at most {max} characters. {column=Title, max=220}",
                "Tasks 4: \"{value}\" in \"{column}\" is not a date. Write it as 2026-12-31. {column=Due Date, value=soon}",
                "Tasks 5: A blocked task needs a blocker: write what it is waiting for. {}",
                "Tasks 6: {key} on the {sheet} sheet was not added, so this row has no place. Use the ID or Code of a row on that sheet. {key=S-999, sheet=Steps}",
                "Tasks 7: \"{column}\" is empty. {column=Title}",
                "Tasks 8: \"{value}\" is not one of the choices for \"{column}\". {column=Priority, value=URGENT}",
                "Tasks 9: The progress must be between 0 and 100. {}");

        JsonNode summary = importFile(file, "LEAVE_OUT");
        assertThat(summary.get("skippedRecords").asInt()).isEqualTo(9);
        assertThat(summary.get("validationErrors").get(3).asString())
                .isEqualTo("Tasks row 4: \"soon\" in \"Due Date\" is not a date. Write it as 2026-12-31.");
    }

    private static String inWords(JsonNode problem) {
        Map<String, String> values = new java.util.TreeMap<>();
        problem.get("values").properties().forEach(entry -> values.put(entry.getKey(), entry.getValue().asString()));
        return problem.get("sheet").asString() + " " + problem.get("row").asInt() + ": " + problem.get("message").asString() + " " + values;
    }

    @Test
    void aFileThatCannotBeImportedSaysWhyInTheCheck() throws Exception {
        JsonNode check = check("not a workbook".getBytes());
        assertThat(check.at("/leaveOut/toAdd").asInt()).isZero();
        assertThat(check.at("/leaveOut/problems/0/message").asString()).isEqualTo("This file is not a readable .xlsx workbook.");
        assertThat(check.at("/leaveOut/problems/0/sheet").isNull()).isTrue();
    }

    @Test
    void aWorkbookFromBeforeTheOwnerColumnGivesTheStepsToThePerson() throws Exception {
        byte[] file = edit(export(), book -> {
            for (int row = 0; row < 2; row++) {
                for (int column = 10; column < 13; column++) {
                    book.getSheet("Steps").getRow(row).getCell(column).setBlank();
                }
            }
        });
        token = register();
        assertThat(importFile(file, "LEAVE_OUT").get("createdRecords").asInt()).isEqualTo(5);
        assertThat(list("/steps").get(0).get("owner").asString()).isEqualTo("Excel Test User");
    }

    // --- FR-108-33 --------------------------------------------------------------

    @Test
    void anImportCanBeUndoneForSevenDaysAndTakesOnlyWhatItAdded() throws Exception {
        long obstacleId = create("/obstacles", Map.of("relatedStepId", stepId, "title", "No time", "obstacleType", "TIME", "severity", "LOW", "status", "OPEN"));
        byte[] file = edit(export(), book -> {
            copyTask(book.getSheet("Tasks"), 2, "Read ten articles");
            Row helper = book.getSheet("Helpers").createRow(1);
            List<String> cells = List.of("90", "H-090", "TIME", "PERSON", "Dara Kim");
            for (int column = 0; column < cells.size(); column++) {
                helper.createCell(column).setCellValue(cells.get(column));
            }
            Row link = book.getSheet("Obstacle Helpers").createRow(1);
            link.createCell(0).setCellValue(String.valueOf(obstacleId));
            link.createCell(1).setCellValue("H-090");
        });
        long importId = importFile(file, "LEAVE_OUT").get("importId").asLong();
        assertThat(list("/tasks")).hasSize(2);
        assertThat(list("/partners")).hasSize(1);

        age(importId, Duration.ofDays(6));
        JsonNode undo = undoable().get(0);
        assertThat(undo.get("fileName").asString()).isEqualTo("plan.xlsx");
        assertThat(undo.get("records").asInt()).isEqualTo(3);
        assertThat(undo.get("addedSince").asInt()).isZero();
        assertThat(undo(importId, false)).isEqualTo(204);

        assertThat(list("/tasks")).extracting(task -> task.get("title").asString()).containsExactly("Search PubMed");
        assertThat(list("/partners")).isEmpty();
        assertThat(list("/obstacles")).hasSize(1);
        assertThat(list("/obstacles").get(0).get("helpers")).isEmpty();
        assertThat(undoable()).isEmpty();
        assertThat(undo(importId, false)).isEqualTo(404);
    }

    @Test
    void whatWasAddedUnderItSinceIsAskedAboutFirst() throws Exception {
        long importId = importFile(export(), "ADD").get("importId").asLong();
        long newStep = list("/steps").stream().mapToLong(step -> step.get("id").asLong()).filter(id -> id != stepId).findFirst().orElseThrow();
        stepId = newStep;
        createTask("Added later");

        assertThat(undoable().get(0).get("addedSince").asInt()).isEqualTo(1);
        assertThat(undo(importId, false)).isEqualTo(409);
        assertThat(list("/tasks")).hasSize(3);
        assertThat(undo(importId, true)).isEqualTo(204);
        assertThat(list("/tasks")).hasSize(1);
        assertThat(list("/vision-areas")).hasSize(1);
        assertThat(list("/dreams")).extracting(dream -> dream.get("id").asLong()).containsExactly(dreamId);
    }

    @Test
    void afterSevenDaysOrForAnotherPersonThereIsNoUndo() throws Exception {
        long importId = importFile(export(), "ADD").get("importId").asLong();
        String owner = token;
        token = register();
        assertThat(undoable()).isEmpty();
        assertThat(undo(importId, true)).isEqualTo(404);
        token = owner;
        age(importId, Duration.ofDays(8));
        assertThat(undoable()).isEmpty();
        assertThat(undo(importId, true)).isEqualTo(404);
        // The next import clears the old record.
        importFile(export(), "LEAVE_OUT");
        assertThat(imports.findById(importId)).isEmpty();
    }

    // --- FR-108-35 --------------------------------------------------------------

    @Test
    void theReviewsSheetHoldsWhatWasWrittenInNewLastColumns() throws Exception {
        Map<String, Object> review = new HashMap<>(Map.of("reviewType", "WEEKLY", "reviewDate", "2026-12-28T08:00:00", "weekStart", "2026-12-21",
                "completedTasks", "Read a lot", "blockedTasks", "The printer", "lessonsLearned", "Ask earlier", "nextWeekFocus", "Writing"));
        review.put("topItems", List.of(Map.of("kind", "TASK", "id", taskId)));
        create("/reviews", review);
        byte[] file = export();
        try (XSSFWorkbook book = new XSSFWorkbook(new ByteArrayInputStream(file))) {
            Sheet reviews = book.getSheet("Reviews");
            assertThat(texts(reviews.getRow(0))).containsExactly("ID", "Type", "Date", "Vision Area ID", "Dream ID", "Summary", "Next Actions",
                    "Time Reviewed", "What Moved", "What Is Stuck", "Lessons", "Top 3", "Next Week's Focus");
            List<String> row = texts(reviews.getRow(1));
            assertThat(row.subList(7, 11)).containsExactly("2026-12-21 to 2026-12-27", "Read a lot", "The printer", "Ask earlier");
            assertThat(row.get(11)).endsWith("Search PubMed (NOT_STARTED)");
            assertThat(row.get(12)).isEqualTo("Writing");
        }
        byte[] older = edit(file, book -> {
            for (int row = 0; row < 2; row++) {
                for (int column = 7; column < 13; column++) {
                    Row cells = book.getSheet("Reviews").getRow(row);
                    cells.removeCell(cells.getCell(column));
                }
            }
        });
        token = register();
        assertThat(importFile(older, "LEAVE_OUT").get("createdRecords").asInt()).isEqualTo(5);
    }

    // --- NFR-108-09 -------------------------------------------------------------

    /** Not run in a normal build: {@code mvn test -Dtest=ExcelImportV108FlowTests#timeOfTheLargestFile -Dvms.import.measure=true}. */
    @Test
    void timeOfTheLargestFile() throws Exception {
        assumeTrue(Boolean.getBoolean("vms.import.measure"));
        byte[] file = edit(export(), book -> {
            for (int row = 2; row <= 5_000; row++) {
                copyTask(book.getSheet("Tasks"), row, "Task " + row).getCell(0).setCellValue("x" + row);
            }
        });
        long start = System.nanoTime();
        assertThat(check(file).at("/leaveOut/toAdd").asInt()).isEqualTo(4_999);
        long noneThere = System.nanoTime();
        List<String> columns = jdbc.queryForList("SELECT column_name FROM information_schema.columns WHERE lower(table_name) = 'task_items'", String.class)
                .stream().filter(column -> !"id".equalsIgnoreCase(column)).toList();
        String copied = columns.stream().map(column -> switch (column.toLowerCase(java.util.Locale.ROOT)) {
            case "code" -> "'T-C' || x";
            case "title" -> "'Task ' || x";
            default -> column;
        }).collect(java.util.stream.Collectors.joining(", "));
        assertThat(jdbc.update("INSERT INTO task_items (" + String.join(", ", columns) + ") SELECT " + copied
                + " FROM task_items, SYSTEM_RANGE(2, 5000) AS numbers(x) WHERE id = ?", taskId)).isEqualTo(4_999);
        create("/tasks", Map.of("stepId", stepId, "title", "Clears the cached list", "owner", "Mony", "priority", "LOW",
                "dueDate", LocalDate.now().plusDays(10).toString(), "status", "NOT_STARTED", "progressPercent", 0));
        long ready = System.nanoTime();
        assertThat(check(file).at("/leaveOut/toAdd").asInt()).isZero();
        System.out.printf("MEASURED check: none there %d ms, all 5000 there %d ms%n", (noneThere - start) / 1_000_000,
                (System.nanoTime() - ready) / 1_000_000);
    }

    // --- helpers ----------------------------------------------------------------

    private static Row copyTask(Sheet tasks, int index, String title) {
        Row row = copyRow(tasks, index);
        row.getCell(0).setBlank();
        row.getCell(1).setBlank();
        row.getCell(TITLE).setCellValue(title);
        return row;
    }

    private static Row copyRow(Sheet sheet, int index) {
        Row row = sheet.createRow(index);
        for (int column = 0; column < sheet.getRow(1).getLastCellNum(); column++) {
            row.createCell(column).setCellValue(sheet.getRow(1).getCell(column).getStringCellValue());
        }
        return row;
    }

    private static List<String> texts(Row row) {
        List<String> texts = new ArrayList<>();
        row.forEach(cell -> texts.add(cell.getStringCellValue()));
        return texts;
    }

    private static byte[] edit(byte[] file, Consumer<XSSFWorkbook> change) throws Exception {
        try (XSSFWorkbook book = new XSSFWorkbook(new ByteArrayInputStream(file)); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            change.accept(book);
            book.write(out);
            return out.toByteArray();
        }
    }

    private void age(long importId, Duration age) {
        ExcelImport item = imports.findById(importId).orElseThrow();
        item.setImportedAt(item.getImportedAt().minus(age));
        imports.save(item);
    }

    private long createTask(String title) throws Exception {
        return create("/tasks", Map.of("stepId", stepId, "title", title, "owner", "Mony", "priority", "HIGH",
                "dueDate", LocalDate.now().plusDays(10).toString(), "status", "NOT_STARTED", "progressPercent", 0));
    }

    private byte[] export() throws Exception {
        return perform(post("/api/v1/excel/export"));
    }

    private JsonNode check(byte[] file) throws Exception {
        return objectMapper.readTree(perform(multipart("/api/v1/excel/import/check").file(upload(file))));
    }

    private JsonNode importFile(byte[] file, String existing) throws Exception {
        MockMultipartHttpServletRequestBuilder request = multipart("/api/v1/excel/import").file(upload(file));
        if (existing != null) {
            request.param("existing", existing);
        }
        return objectMapper.readTree(perform(request));
    }

    private static MockMultipartFile upload(byte[] file) {
        return new MockMultipartFile("file", "plan.xlsx", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", file);
    }

    private JsonNode undoable() throws Exception {
        return objectMapper.readTree(perform(get("/api/v1/excel/imports")));
    }

    private int undo(long importId, boolean includeNewer) throws Exception {
        return mockMvc.perform(post("/api/v1/excel/imports/" + importId + "/undo").param("includeNewer", String.valueOf(includeNewer))
                .header("Authorization", "Bearer " + token)).andReturn().getResponse().getStatus();
    }

    private static MockHttpServletRequestBuilder patchArchive(String path) {
        return org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete("/api/v1" + path);
    }

    private byte[] perform(AbstractMockHttpServletRequestBuilder<?> request) throws Exception {
        return mockMvc.perform(request.header("Authorization", "Bearer " + token)).andExpect(status().is2xxSuccessful())
                .andReturn().getResponse().getContentAsByteArray();
    }

    private List<JsonNode> list(String path) throws Exception {
        JsonNode body = objectMapper.readTree(perform(get("/api/v1" + path)));
        return (body.isArray() ? body : body.get("content")).valueStream().toList();
    }

    private long create(String path, Map<String, Object> body) throws Exception {
        return objectMapper.readTree(perform(post("/api/v1" + path).contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(body)))).get("id").asLong();
    }

    private String register() throws Exception {
        String body = mockMvc.perform(post("/api/v1/auth/register").contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of("fullName", "Excel Test User",
                        "email", "import-v108-" + System.nanoTime() + "@example.com", "password", "Steady-Harbor-Lamp-42"))))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(body).get("token").asString();
    }
}
