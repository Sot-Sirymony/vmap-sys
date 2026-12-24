package com.visionmapping.service.batch;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.reset;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.visionmapping.service.ai.ClaudeClient;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/** V90: people with a plan, a stand-in for Claude and the batch calls, for the batch tests. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
abstract class PlanBatchTestSupport {

    protected static final LocalDate TODAY = LocalDate.now();
    protected static final String BATCHES = "/api/v1/assistant/batches/";

    @Autowired
    protected MockMvc mockMvc;
    @Autowired
    protected ObjectMapper objectMapper;
    @Autowired
    protected JdbcTemplate jdbcTemplate;
    @Autowired
    protected PlanBatchWorker worker;
    @MockitoBean
    protected ClaudeClient claudeClient;

    protected ClaudeClient.ToolSession session;
    protected String admin;

    protected record Person(String token, String email, String step, String goal, long stepId) {
    }

    @BeforeEach
    void toolsOn() throws Exception {
        reset(claudeClient);
        session = mock(ClaudeClient.ToolSession.class);
        when(claudeClient.toolSession(anyString(), anyString(), anyString(), anyList(), anyList(), anyList())).thenReturn(session);
        when(claudeClient.send(anyString(), anyString(), anyString(), anyList()))
                .thenThrow(new com.visionmapping.exception.AiUnavailableException());
        String adminEmail = email("admin");
        admin = register(adminEmail);
        jdbcTemplate.update("update app_users set role = 'ADMIN' where email = ?", adminEmail);
        jdbcTemplate.update("update ai_settings set monthly_budget_usd = 20.00, daily_message_limit = 50");
        send(put("/api/admin/ai-settings/api-key"), admin, Map.of("apiKey", "sk-ant-api03-test-key-0000000000wxyz")).andExpect(status().isOk());
        String model = jdbcTemplate.queryForObject("select model from ai_settings where id = 1", String.class);
        send(put("/api/admin/ai-settings"), admin, Map.of("enabled", true, "model", model, "monthlyBudgetUsd", 20,
                "assistantToolsOn", true)).andExpect(status().isOk());
    }

    @AfterEach
    void toolsOff() {
        jdbcTemplate.update("update ai_settings set assistant_tools_on = false");
        jdbcTemplate.update("update plan_batches set state = 'CANCELLED', told_at = current_timestamp where state in ('QUEUED', 'RUNNING')");
    }

    // ------------------------------------------------------------------ helpers

    protected static List<Map<String, Object>> tasks(Person person, int count) {
        List<Map<String, Object>> rows = new ArrayList<>();
        for (int i = 1; i <= count; i++) {
            rows.add(Map.of("add_task_to", person.step(), "title", "Task " + i, "due_date", TODAY.plusDays(5).toString()));
        }
        return rows;
    }

    /** What the assistant's reply shows after Claude asked for these rows in one preview. */
    protected JsonNode plan(Person person, List<Map<String, Object>> rows) throws Exception {
        when(session.next(any())).thenReturn(
                new ClaudeClient.ToolStep("", List.of(new ClaudeClient.ToolUse("p" + System.nanoTime(), "preview_plan_changes",
                        Map.of("changes", rows))), "test-model", 10, 10, false, false),
                new ClaudeClient.ToolStep("Here is the plan.", List.of(), "test-model", 10, 10, false, false));
        JsonNode turn = read(send(post("/api/ai/chat"), person.token(), Map.of("message", "Add these", "language", "en"))
                .andExpect(status().isOk()));
        JsonNode table = turn.at("/assistant/batch");
        assertThat(table.path("state").asString("")).as(turn.toString()).isEqualTo("PLANNED");
        return table;
    }

    protected void approve(Person person, JsonNode table) throws Exception {
        send(post(BATCHES + id(table) + "/approve"), person.token(), Map.of("language", "en")).andExpect(status().isOk());
    }

    protected static String id(JsonNode table) {
        return table.get("id").asString();
    }

    protected JsonNode batch(Person person, JsonNode table) throws Exception {
        return read(send(get(BATCHES + id(table)), person.token(), null).andExpect(status().isOk()));
    }

    /** The titles of the person's tasks. */
    protected List<String> titles(Person person) {
        return jdbcTemplate.queryForList("select t.title from task_items t join app_users u on u.id = t.user_id where u.email = ?",
                String.class, person.email());
    }

    protected String stepTitle(Person person) {
        return jdbcTemplate.queryForObject("select title from vision_steps where id = ?", String.class, person.stepId());
    }

    protected int count(String sql, Person person) {
        return jdbcTemplate.queryForObject(sql, Integer.class, person.email());
    }

    protected Person person(String name) throws Exception {
        String email = email(name);
        String token = register(email);
        send(put("/api/ai/consent"), token, Map.of("consent", true)).andExpect(status().isOk());
        long areaId = read(send(post("/api/vision-areas"), token, Map.of("name", "Finance", "priority", "HIGH", "status", "ACTIVE")))
                .get("id").asLong();
        Map<String, Object> dream = new HashMap<>(Map.of("visionAreaId", areaId, "title", "Buy a home", "dreamType", "LONG_TERM",
                "priority", "HIGH", "status", "IDEA", "moonshot", false, "scheduleMode", "BOTTOM_UP"));
        long dreamId = read(send(post("/api/dreams"), token, dream).andExpect(status().isCreated())).get("id").asLong();
        JsonNode goal = read(send(post("/api/goals"), token, Map.of("dreamId", dreamId, "title", "Save a deposit", "priority", "HIGH",
                "targetDate", TODAY.plusMonths(3).toString(), "status", "IN_PROGRESS", "scheduleMode", "BOTTOM_UP"))
                .andExpect(status().isCreated()));
        JsonNode step = read(send(post("/api/steps"), token, Map.of("owner", "Me", "goalId", goal.get("id").asLong(), "title",
                "Open an account", "sequenceNumber", 1, "complex", true, "priority", "HIGH", "targetDate", TODAY.plusMonths(1).toString(),
                "status", "IN_PROGRESS")).andExpect(status().isCreated()));
        return new Person(token, email, step.get("code").asString(), goal.get("code").asString(), step.get("id").asLong());
    }

    protected String register(String email) throws Exception {
        return read(send(post("/api/auth/register"), null, Map.of("fullName", "Batch Tester", "email", email, "password",
                "Steady-Harbor-Lamp-42")).andExpect(status().isCreated())).get("token").asString();
    }

    protected static String email(String prefix) {
        return "batch-" + prefix + "-" + System.nanoTime() + "@example.com";
    }

    protected ResultActions send(MockHttpServletRequestBuilder request, String token, Object body) throws Exception {
        if (token != null) {
            request.header("Authorization", "Bearer " + token);
        }
        if (body != null) {
            request.contentType(MediaType.APPLICATION_JSON).content(objectMapper.writeValueAsString(body));
        }
        return mockMvc.perform(request);
    }

    protected JsonNode read(ResultActions actions) throws Exception {
        return objectMapper.readTree(actions.andReturn().getResponse().getContentAsString());
    }
}
