package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.lowagie.text.pdf.PdfReader;
import com.visionmapping.entity.AppUser;
import com.visionmapping.repository.AppUserRepository;
import com.visionmapping.security.ConnectorAuthentication;
import com.visionmapping.service.connector.ConnectorScopes;
import com.visionmapping.service.connector.OAuthServerService;
import com.visionmapping.service.connector.mcp.McpServer;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.Map;
import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.DataFormatter;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.xssf.usermodel.XSSFSheet;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.core.io.support.PathMatchingResourcePatternResolver;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.node.ArrayNode;
import tools.jackson.databind.node.ObjectNode;

/**
 * V75 (BRD V75.0.0, FR-75-01, FR-75-06, FR-75-07, FR-75-17, FR-75-26): what a
 * client sees must not change when the framework underneath does. Each test
 * compares a live answer with the file recorded under
 * {@code src/test/resources/upgrade-baseline/} on Spring Boot 3.5: the OpenAPI
 * document, the MCP answers Claude reads, the exported workbook's sheets,
 * columns and formatting, and the plan PDF's page count. Version strings are
 * left out, as NFR-75-01 allows.
 *
 * <p>To record the files again after an intended change, run
 * {@code mvn test -Dtest=UpgradeBaselineFlowTests -Dupgrade.baseline.write=true}
 * and explain the difference in the changelog.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class UpgradeBaselineFlowTests {

    private static final Path BASELINE = Path.of("src", "test", "resources", "upgrade-baseline");
    private static final String PASSWORD = "Steady-Harbor-Lamp-42";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private McpServer mcpServer;

    @Autowired
    private AppUserRepository users;

    /** FR-75-06: a missing Flyway starter would leave the schema behind without failing the start. */
    @Test
    void flywayRanEveryMigrationOnStart() throws IOException {
        int files = new PathMatchingResourcePatternResolver().getResources("classpath:db/migration/V*.sql").length;
        Integer applied = jdbcTemplate.queryForObject(
                "select count(*) from flyway_schema_history where success = true and version is not null", Integer.class);
        assertThat(files).isGreaterThanOrEqualTo(157);
        assertThat(applied).isEqualTo(files);
    }

    /** FR-75-07: same paths, operations, schemas and security on the OpenAPI document. */
    @Test
    void theOpenApiDocumentMatchesTheBaseline() throws Exception {
        String body = mockMvc.perform(get("/v3/api-docs")).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
        ObjectNode document = (ObjectNode) objectMapper.readTree(body);
        ((ObjectNode) document.path("info")).remove("version");
        matchesBaseline("openapi.json", document);
    }

    /** FR-75-26: Claude sees the same server, tools, prompts and resources (AC-75-11). */
    @Test
    void theMcpAnswersMatchTheBaseline() throws Exception {
        String email = "mcp-baseline-" + System.nanoTime() + "@example.com";
        register(email);
        ConnectorAuthentication caller = everyScope(email);
        ObjectNode answers = objectMapper.createObjectNode();
        JsonNode initialize = rpc("initialize", Map.of("protocolVersion", McpServer.LATEST_PROTOCOL), caller);
        ((ObjectNode) initialize.path("result").path("serverInfo")).remove("version");
        answers.set("initialize", initialize);
        for (String method : new String[] {"tools/list", "prompts/list", "resources/list", "resources/templates/list"}) {
            answers.set(method, rpc(method, Map.of(), caller));
        }
        assertThat(answers.at("/tools~1list/result/tools").size()).isEqualTo(58);
        matchesBaseline("mcp.json", answers);
    }

    /** FR-75-26, AC-75-07: same sheets, header rows, dropdowns, highlight rules and frozen panes. */
    @Test
    void theExportedWorkbookMatchesTheBaseline() throws Exception {
        String token = register("excel-baseline");
        planWithOneTask(token);
        byte[] file = mockMvc.perform(post("/api/v1/excel/export").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsByteArray();
        ObjectNode shape = objectMapper.createObjectNode();
        DataFormatter formatter = new DataFormatter();
        try (XSSFWorkbook workbook = new XSSFWorkbook(new ByteArrayInputStream(file))) {
            ArrayNode sheets = shape.putArray("sheets");
            for (int index = 0; index < workbook.getNumberOfSheets(); index++) {
                XSSFSheet sheet = workbook.getSheetAt(index);
                ObjectNode item = sheets.addObject();
                item.put("name", sheet.getSheetName());
                ArrayNode header = item.putArray("firstRow");
                Row first = sheet.getRow(sheet.getFirstRowNum());
                if (first != null) {
                    for (Cell cell : first) {
                        header.add(formatter.formatCellValue(cell));
                    }
                }
                item.put("dataValidations", sheet.getDataValidations().size());
                item.put("conditionalFormats", sheet.getSheetConditionalFormatting().getNumConditionalFormattings());
                item.put("frozen", sheet.getPaneInformation() != null && sheet.getPaneInformation().isFreezePane());
            }
        }
        matchesBaseline("workbook.json", shape);
    }

    /** FR-75-26, AC-75-08: the plan PDF keeps its pages. */
    @Test
    void thePlanPdfKeepsItsPageCount() throws Exception {
        String token = register("pdf-baseline");
        long dreamId = planWithOneTask(token);
        byte[] pdf = mockMvc.perform(get("/api/v1/dreams/" + dreamId + "/plan.pdf").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsByteArray();
        ObjectNode shape = objectMapper.createObjectNode();
        shape.put("planPdfPages", new PdfReader(pdf).getNumberOfPages());
        matchesBaseline("pdf.json", shape);
    }

    // ------------------------------------------------------------------ helpers

    private void matchesBaseline(String name, JsonNode actual) throws IOException {
        Path file = BASELINE.resolve(name);
        String pretty = objectMapper.writerWithDefaultPrettyPrinter().writeValueAsString(actual) + "\n";
        if (Boolean.getBoolean("upgrade.baseline.write")) {
            Files.createDirectories(BASELINE);
            Files.writeString(file, pretty, StandardCharsets.UTF_8);
            return;
        }
        assertThat(file).as("record it with -Dupgrade.baseline.write=true").exists();
        JsonNode expected = objectMapper.readTree(Files.readString(file, StandardCharsets.UTF_8));
        if (!expected.equals(actual)) {
            // Show the whole document, so the difference can be read in the report.
            assertThat(pretty).isEqualTo(objectMapper.writerWithDefaultPrettyPrinter().writeValueAsString(expected) + "\n");
        }
    }

    private JsonNode rpc(String method, Map<String, Object> params, ConnectorAuthentication caller) throws IOException {
        Map<String, Object> message = new LinkedHashMap<>();
        message.put("jsonrpc", "2.0");
        message.put("id", 1);
        message.put("method", method);
        message.put("params", params);
        return mcpServer.handle(objectMapper.writeValueAsString(message), caller).orElseThrow();
    }

    private ConnectorAuthentication everyScope(String email) {
        AppUser user = users.findByEmail(email).orElseThrow();
        return new ConnectorAuthentication(new OAuthServerService.Access(user, null, new HashSet<>(ConnectorScopes.SUPPORTED)));
    }

    private long planWithOneTask(String token) throws Exception {
        long areaId = idOf(send(post("/api/v1/vision-areas"), token,
                Map.of("name", "Life", "priority", "HIGH", "status", "ACTIVE")));
        long dreamId = idOf(send(post("/api/v1/dreams"), token, Map.of("visionAreaId", areaId, "title", "Run a marathon",
                "dreamType", "LONG_TERM", "priority", "MEDIUM", "status", "IDEA", "moonshot", false, "scheduleMode", "BOTTOM_UP")));
        long goalId = idOf(send(post("/api/v1/goals"), token, Map.of("dreamId", dreamId, "title", "Build endurance",
                "priority", "MEDIUM", "status", "NOT_STARTED", "moonshot", false, "scheduleMode", "BOTTOM_UP")));
        long stepId = idOf(send(post("/api/v1/steps"), token, Map.of("goalId", goalId, "title", "Run three times a week",
                "owner", "Me", "sequenceNumber", 1, "complex", false, "priority", "MEDIUM", "status", "NOT_STARTED")));
        idOf(send(post("/api/v1/tasks"), token, Map.of("stepId", stepId, "title", "Run 5 km on Saturday", "owner", "Me",
                "priority", "MEDIUM", "dueDate", "2027-03-06", "status", "NOT_STARTED", "progressPercent", 0)));
        return dreamId;
    }

    private ResultActions send(MockHttpServletRequestBuilder request, String token, Object body) throws Exception {
        return mockMvc.perform(request.header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON).content(objectMapper.writeValueAsString(body)));
    }

    private long idOf(ResultActions result) throws Exception {
        String content = result.andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(content).get("id").asLong();
    }

    private String register(String prefixOrEmail) throws Exception {
        String email = prefixOrEmail.contains("@") ? prefixOrEmail : prefixOrEmail + "-" + System.nanoTime() + "@example.com";
        String content = mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("fullName", "V75 Baseline", "email", email,
                                "password", PASSWORD))))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(content).get("token").asString();
    }
}
