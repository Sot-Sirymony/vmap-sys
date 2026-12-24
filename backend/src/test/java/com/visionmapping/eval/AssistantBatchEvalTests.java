package com.visionmapping.eval;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.visionmapping.service.ai.ClaudeClient;
import com.visionmapping.service.batch.PlanBatchWorker;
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
 * V90 (FR-90-40, AC-90-01): the batch test set through the assistant. A stand-in for Claude asks for every change of a
 * case in one step, the table or card is approved, the worker saves it, and each case is compared with what it should
 * give. The same scripts saved 107 of 363 items before V90. Writes target/assistant-batch-eval.md.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AssistantBatchEvalTests {

    private static final double CHARS_PER_TOKEN = 3.5;
    private static final int MAX_TOKENS = 16_000;
    private static final LocalDate TODAY = LocalDate.now();

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private ObjectMapper objectMapper;
    @Autowired
    private JdbcTemplate jdbcTemplate;
    @Autowired
    private PlanBatchWorker worker;
    @MockitoBean
    private ClaudeClient claudeClient;

    @Test
    void everyValidItemIsSavedWithOneApproval() throws Exception {
        AssistantEvalPlan plan = new AssistantEvalPlan(mockMvc, objectMapper, TODAY);
        String adminEmail = "batch-eval-admin-" + System.nanoTime() + "@example.com";
        String admin = plan.register(adminEmail);
        jdbcTemplate.update("update app_users set role = 'ADMIN' where email = ?", adminEmail);
        jdbcTemplate.update("update ai_settings set monthly_budget_usd = 1000, daily_message_limit = 200");
        plan.send(put("/api/admin/ai-settings/api-key"), admin, Map.of("apiKey", "sk-ant-api03-test-key-0000000000wxyz"));
        plan.send(put("/api/admin/ai-settings"), admin, Map.of("enabled", true, "model", model(plan, admin),
                "monthlyBudgetUsd", 1000, "assistantToolsOn", true)).andExpect(status().isOk());
        StringBuilder report = new StringBuilder("| Case | Asked | Approvals | Saved | Already there | Refused | Failed |\n| --- | --- | --- | --- | --- | --- | --- |\n");
        int asked = 0;
        int saved = 0;
        int valid = 0;
        List<String> wrong = new ArrayList<>();
        for (AssistantBatchEvalSet.Case each : AssistantBatchEvalSet.load().cases()) {
            Result done = run(plan, each);
            asked += each.asked();
            valid += each.expect().saved();
            saved += done.found().saved();
            report.append("| ").append(each.id()).append(' ').append(each.name()).append(" | ").append(each.asked()).append(" | ")
                    .append(done.approvals()).append(" | ").append(done.found().saved()).append(" | ").append(done.found().skipped())
                    .append(" | ").append(done.found().refused()).append(" | ").append(done.found().failed()).append(" |\n");
            if (!done.found().equals(each.expect()) || done.approvals() != 1) {
                wrong.add(each.id() + " expected " + each.expect() + " got " + done + " " + done.why());
            }
        }
        report.append("| **All** | ").append(asked).append(" | | ").append(saved).append(" | | | |\n");
        Files.writeString(Path.of("target", "assistant-batch-eval.md"), report);
        jdbcTemplate.update("update ai_settings set assistant_tools_on = false");
        assertThat(wrong).isEmpty();
        assertThat(saved).isEqualTo(valid);
    }

    private record Result(int approvals, AssistantBatchEvalSet.Expect found, List<String> why) {
    }

    /** The model the settings already hold, so the test names none. */
    private static String model(AssistantEvalPlan plan, String admin) throws Exception {
        return plan.read(plan.send(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get("/api/admin/ai-settings"),
                admin, null)).get("model").asString();
    }

    private Result run(AssistantEvalPlan plan, AssistantBatchEvalSet.Case sample) throws Exception {
        String email = "batch-eval-" + sample.id().toLowerCase(java.util.Locale.ROOT) + "-" + System.nanoTime() + "@example.com";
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
        assertThat(tokens).as(sample.id()).isLessThan(MAX_TOKENS);
        script.add(step(uses));
        ClaudeClient.ToolSession session = mock(ClaudeClient.ToolSession.class);
        when(claudeClient.toolSession(anyString(), anyString(), anyString(), anyList(), anyList(), anyList())).thenReturn(session);
        when(session.next(any())).thenAnswer(ignored -> script.isEmpty()
                ? new ClaudeClient.ToolStep("Done.", List.of(), "stub", 1, 1, false, false) : script.poll());
        JsonNode turn = plan.read(plan.send(post("/api/ai/chat"), user,
                Map.of("message", AssistantEvalSet.fill(sample.message(), codes, TODAY), "language", "en")));
        for (JsonNode card : turn.path("assistant").path("approvals")) {
            plan.send(post("/api/ai/conversations/" + turn.get("conversationId").asLong() + "/approvals/"
                    + card.get("callId").asLong() + "/approve"), user, Map.of("language", "en")).andExpect(status().isOk());
            return new Result(turn.path("assistant").path("approvals").size(), new AssistantBatchEvalSet.Expect(1, 0, 0, 0), List.of());
        }
        String batch = "/api/v1/assistant/batches/" + turn.at("/assistant/batch/id").asString();
        JsonNode before = turn.at("/assistant/batch");
        if (before.at("/counts/ready").asInt() == 0) {
            return new Result(0, new AssistantBatchEvalSet.Expect(0, 0, before.path("rows").size(), 0), why(before));
        }
        // Nothing is saved before the approval.
        assertThat(saved(email)).as(sample.id()).isZero();
        plan.send(post(batch + "/approve"), user, Map.of("language", "en")).andExpect(status().isOk());
        if (sample.editBeforeRun() != null) {
            jdbcTemplate.update("update task_items set due_date = ?, updated_at = ? where code = ? and user_id = "
                    + "(select id from app_users where email = ?)", TODAY.plusDays(sample.editBeforeRun().due()),
                    java.sql.Timestamp.from(java.time.Instant.now().plusSeconds(5)), codes.get(sample.editBeforeRun().item()), email);
        }
        worker.drain();
        JsonNode after = plan.read(plan.send(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get(batch), user, null));
        int failed = after.at("/counts/failed").asInt();
        int done = after.at("/counts/done").asInt();
        assertThat(saved(email)).as(sample.id()).isGreaterThanOrEqualTo(done);
        int refused = 0;
        int skipped = 0;
        for (JsonNode row : before.get("rows")) {
            refused += "UNTICKED".equals(row.get("state").asString()) ? 1 : 0;
            skipped += "SKIPPED".equals(row.get("state").asString()) ? 1 : 0;
        }
        return new Result(1, new AssistantBatchEvalSet.Expect(done, skipped, refused, failed), why(after));
    }

    private static List<String> why(JsonNode batch) {
        List<String> messages = new ArrayList<>();
        batch.path("rows").forEach(row -> {
            if (row.hasNonNull("message")) {
                messages.add(row.get("row").asInt() + " " + row.get("state").asString() + ": " + row.get("message").asString());
            }
        });
        return messages;
    }

    private int saved(String email) {
        return jdbcTemplate.queryForObject("select count(*) from connector_changes where user_id = "
                + "(select id from app_users where email = ?)", Integer.class, email);
    }

    private static ClaudeClient.ToolStep step(List<ClaudeClient.ToolUse> uses) {
        return new ClaudeClient.ToolStep("", uses, "stub", 1, 1, false, false);
    }
}
