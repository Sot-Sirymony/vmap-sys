package com.visionmapping.eval;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.visionmapping.service.ai.ClaudeClient;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDate;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/**
 * V90 phase 1 (AC-90-01): the batch test set on the assistant as it was before V90. A stand-in for Claude asks for
 * every change of a case in one step (rows through a preview, then apply), every card shown is approved, and the
 * report counts what was saved. A step longer than the old 4,096-token limit is cut off, at about 3.5 characters a
 * token. Writes target/assistant-batch-baseline.md.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AssistantBatchBaselineTests {

    private static final double CHARS_PER_TOKEN = 3.5;
    private static final int MAX_TOKENS = 4096;
    private static final LocalDate TODAY = LocalDate.now();

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private ObjectMapper objectMapper;
    @Autowired
    private JdbcTemplate jdbcTemplate;
    @MockitoBean
    private ClaudeClient claudeClient;

    @Test
    void measuresTheAssistantBeforeV90() throws Exception {
        AssistantEvalPlan plan = new AssistantEvalPlan(mockMvc, objectMapper, TODAY);
        String adminEmail = "batch-base-admin-" + System.nanoTime() + "@example.com";
        String admin = plan.register(adminEmail);
        jdbcTemplate.update("update app_users set role = 'ADMIN' where email = ?", adminEmail);
        jdbcTemplate.update("update ai_settings set monthly_budget_usd = 1000, daily_message_limit = 200");
        plan.send(put("/api/admin/ai-settings/api-key"), admin, Map.of("apiKey", "sk-ant-api03-test-key-0000000000wxyz"));
        plan.send(put("/api/admin/ai-settings"), admin, Map.of("enabled", true, "model", model(plan, admin),
                "monthlyBudgetUsd", 1000, "assistantToolsOn", true)).andExpect(status().isOk());
        StringBuilder report = new StringBuilder("| Case | Asked | Approvals | Saved |\n| --- | --- | --- | --- |\n");
        int asked = 0;
        int saved = 0;
        for (AssistantBatchEvalSet.Case each : AssistantBatchEvalSet.load().cases()) {
            int[] done = run(plan, each);
            asked += each.asked();
            saved += done[1];
            report.append("| ").append(each.id()).append(' ').append(each.name()).append(" | ").append(each.asked()).append(" | ")
                    .append(done[0]).append(" | ").append(done[1]).append(" |\n");
        }
        report.append("| **All** | ").append(asked).append(" | | ").append(saved).append(" |\n");
        Files.writeString(Path.of("target", "assistant-batch-baseline.md"), report);
        jdbcTemplate.update("update ai_settings set assistant_tools_on = false");
        // Zero would mean the measure is broken, not the assistant: single approved cards do save.
        assertThat(saved).isPositive().isLessThan(asked);
    }

    /** The model the settings already hold, so the test names none. */
    private static String model(AssistantEvalPlan plan, String admin) throws Exception {
        return plan.read(plan.send(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get("/api/admin/ai-settings"),
                admin, null)).get("model").asString();
    }

    /** Approvals given and items saved. */
    private int[] run(AssistantEvalPlan plan, AssistantBatchEvalSet.Case sample) throws Exception {
        String email = "batch-base-" + sample.id().toLowerCase(java.util.Locale.ROOT) + "-" + System.nanoTime() + "@example.com";
        String user = plan.register(email);
        plan.send(put("/api/ai/consent"), user, Map.of("consent", true)).andExpect(status().isOk());
        Map<String, String> codes = plan.seed(AssistantEvalSet.load(), user);
        Deque<ClaudeClient.ToolStep> script = new ArrayDeque<>();
        if (sample.lookups() > 0) {
            script.add(step(java.util.stream.IntStream.range(0, sample.lookups())
                    .mapToObj(i -> new ClaudeClient.ToolUse("l" + i, "list_late", Map.of())).toList()));
        }
        List<ClaudeClient.ToolUse> uses = new ArrayList<>();
        for (AssistantBatchEvalSet.Call call : sample.filled(codes, TODAY)) {
            uses.add(new ClaudeClient.ToolUse("c" + uses.size(), call.tool(), call.input()));
        }
        int tokens = (int) (objectMapper.writeValueAsString(uses).length() / CHARS_PER_TOKEN);
        script.add(tokens > MAX_TOKENS ? new ClaudeClient.ToolStep("", List.of(), "stub", 1, 1, false, true) : step(uses));
        ClaudeClient.ToolSession session = mock(ClaudeClient.ToolSession.class);
        when(claudeClient.toolSession(anyString(), anyString(), anyString(), anyList(), anyList(), anyList())).thenReturn(session);
        when(session.next(any())).thenAnswer(ignored -> script.isEmpty()
                ? new ClaudeClient.ToolStep("Done.", List.of(), "stub", 1, 1, false, false) : script.poll());
        doAnswer(invocation -> {
            List<ClaudeClient.ToolAnswer> answers = invocation.getArgument(0);
            for (ClaudeClient.ToolAnswer answer : answers) {
                if (!answer.error() && answer.content().contains("\"preview_id\"")) {
                    script.add(step(List.of(new ClaudeClient.ToolUse("a", "apply_plan_changes",
                            Map.of("preview_id", objectMapper.readTree(answer.content()).get("preview_id").asString())))));
                }
            }
            return null;
        }).when(session).answer(anyList());

        JsonNode turn = plan.read(plan.send(post("/api/ai/chat"), user,
                Map.of("message", AssistantEvalSet.fill(sample.message(), codes, TODAY), "language", "en")));
        if (sample.editBeforeRun() != null) {
            jdbcTemplate.update("update task_items set due_date = ?, updated_at = ? where code = ? and user_id = "
                    + "(select id from app_users where email = ?)", TODAY.plusDays(sample.editBeforeRun().due()),
                    java.sql.Timestamp.from(java.time.Instant.now().plusSeconds(5)), codes.get(sample.editBeforeRun().item()), email);
        }
        int approvals = 0;
        for (JsonNode card : turn.path("assistant").path("approvals")) {
            plan.send(post("/api/ai/conversations/" + turn.get("conversationId").asLong() + "/approvals/"
                    + card.get("callId").asLong() + "/approve"), user, Map.of("language", "en")).andExpect(status().isOk());
            approvals++;
        }
        Integer saved = jdbcTemplate.queryForObject("select count(*) from connector_changes where user_id = "
                + "(select id from app_users where email = ?) and not (record_kind = 'OBSTACLE' and action = 'updated')", Integer.class, email);
        return new int[] {approvals, saved};
    }

    private static ClaudeClient.ToolStep step(List<ClaudeClient.ToolUse> uses) {
        return new ClaudeClient.ToolStep("", uses, "stub", 1, 1, false, false);
    }
}
