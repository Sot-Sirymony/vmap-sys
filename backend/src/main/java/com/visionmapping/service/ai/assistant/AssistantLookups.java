package com.visionmapping.service.ai.assistant;

import com.visionmapping.entity.AssistantToolCall;
import com.visionmapping.service.ai.ClaudeClient;
import com.visionmapping.service.connector.mcp.McpTool;
import jakarta.annotation.PreDestroy;
import java.util.List;
import java.util.Set;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Component;

/**
 * V90 (FR-90-19, D-90-5): runs the lookups of one step up to 4 at once, each as
 * the person. The 4 threads are shared by everyone, so lookups never take all
 * the database connections. The answers go back in the order Claude asked.
 */
@Component
@RequiredArgsConstructor
class AssistantLookups {

    static final int AT_ONCE = 4;

    private final AssistantToolRunner runner;
    private final ExecutorService threads = Executors.newFixedThreadPool(AT_ONCE, task -> {
        Thread thread = new Thread(task, "assistant-lookup");
        thread.setDaemon(true);
        return thread;
    });

    /** One lookup; at is its place among the tools of the step. */
    record Lookup(int at, ClaudeClient.ToolUse use, McpTool tool, AssistantToolLoop.Call call) {
    }

    void run(List<Lookup> lookups, @Nullable Authentication person, Set<String> scopes, ClaudeClient.ToolAnswer[] answers) {
        if (lookups.size() == 1) {
            finish(lookups.get(0), one(lookups.get(0), person, scopes), answers);
            return;
        }
        List<CompletableFuture<AssistantToolRunner.Result>> running = lookups.stream()
                .map(lookup -> CompletableFuture.supplyAsync(() -> one(lookup, person, scopes), threads)).toList();
        for (int index = 0; index < running.size(); index++) {
            finish(lookups.get(index), running.get(index).join(), answers);
        }
    }

    private AssistantToolRunner.Result one(Lookup lookup, @Nullable Authentication person, Set<String> scopes) {
        return runner.run(lookup.tool(), lookup.use().input(), person, scopes, null, null);
    }

    private static void finish(Lookup lookup, AssistantToolRunner.Result result, ClaudeClient.ToolAnswer[] answers) {
        lookup.call().status = result.error() ? AssistantToolCall.Status.REFUSED : AssistantToolCall.Status.RAN;
        answers[lookup.at()] = new ClaudeClient.ToolAnswer(lookup.use().id(), result.text(), result.error());
    }

    @PreDestroy
    void stop() {
        threads.shutdownNow();
    }
}
