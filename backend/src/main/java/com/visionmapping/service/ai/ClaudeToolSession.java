package com.visionmapping.service.ai;

import com.anthropic.client.AnthropicClient;
import com.anthropic.core.JsonValue;
import com.anthropic.core.http.StreamResponse;
import com.anthropic.errors.AnthropicInvalidDataException;
import com.anthropic.errors.AnthropicIoException;
import com.anthropic.errors.AnthropicServiceException;
import com.anthropic.helpers.BetaMessageAccumulator;
import com.anthropic.models.beta.messages.BetaCacheControlEphemeral;
import com.anthropic.models.beta.messages.BetaContentBlockParam;
import com.anthropic.models.beta.messages.BetaMessage;
import com.anthropic.models.beta.messages.BetaMessageParam;
import com.anthropic.models.beta.messages.BetaOutputConfig;
import com.anthropic.models.beta.messages.BetaRawMessageStreamEvent;
import com.anthropic.models.beta.messages.BetaStopReason;
import com.anthropic.models.beta.messages.BetaTextBlock;
import com.anthropic.models.beta.messages.BetaTool;
import com.anthropic.models.beta.messages.BetaToolResultBlockParam;
import com.anthropic.models.beta.messages.BetaToolSearchToolBm25_20251119;
import com.anthropic.models.beta.messages.BetaToolUnion;
import com.anthropic.models.beta.messages.MessageCreateParams;
import com.visionmapping.exception.AiUnavailableException;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Consumer;
import java.util.stream.Collectors;
import lombok.extern.slf4j.Slf4j;

/**
 * V83 (FR-83-01, D-83-2): one person's message to the assistant with tools, as
 * a manual tool loop the app drives, so every change can wait for approval.
 * The whole exchange (thinking, tool calls, tool search results) is kept here
 * and sent back unchanged on each request, as the API requires.
 *
 * D-83-7: tool definitions are cached with the rest of the prompt; with more
 * than 20 tools, all but the most used load only when the tool search finds them.
 */
@Slf4j
final class ClaudeToolSession implements ClaudeClient.ToolSession {

    static final int TOOL_SEARCH_ABOVE = 20;

    private final AnthropicClient client;
    private final String model;
    private final String check;
    private final MessageCreateParams.Builder base;
    private final List<BetaMessageParam> messages = new ArrayList<>();
    private final StringBuilder allText = new StringBuilder();
    private BetaMessage last;

    ClaudeToolSession(AnthropicClient client, String model, String system, List<ClaudeClient.Turn> turns,
                      List<ClaudeClient.ToolDef> tools, List<String> alwaysLoaded, String check) {
        this.client = client;
        this.model = model;
        this.check = check;
        this.base = MessageCreateParams.builder()
                .model(model)
                .maxTokens(ClaudeClient.MAX_TOKENS)
                .system(ClaudeClient.withCheck(system, check))
                // Automatic caching: the tools and system prompt stay the same across the loop.
                .cacheControl(BetaCacheControlEphemeral.builder().build())
                .outputConfig(BetaOutputConfig.builder().effort(BetaOutputConfig.Effort.LOW).build());
        boolean search = tools.size() > TOOL_SEARCH_ABOVE;
        if (search) {
            base.addTool(BetaToolUnion.ofSearchToolBm25_20251119(
                    BetaToolSearchToolBm25_20251119.Type.TOOL_SEARCH_TOOL_BM25_20251119));
        }
        for (ClaudeClient.ToolDef tool : tools) {
            base.addTool(BetaToolUnion.ofBetaTool(definition(tool, search && !alwaysLoaded.contains(tool.name()))));
        }
        if (ClaudeClient.MODELS_WITH_FALLBACK.contains(model)) {
            base.addBeta(ClaudeClient.FALLBACK_BETA).putAdditionalBodyProperty("fallbacks", JsonValue.from("default"));
        }
        for (ClaudeClient.Turn turn : turns) {
            messages.add(turn.fromParticipant() ? BetaMessageParam.ofUser(turn.text()) : BetaMessageParam.ofAssistant(turn.text()));
        }
    }

    static BetaTool definition(ClaudeClient.ToolDef tool, boolean deferred) {
        Map<String, Object> schema = tool.inputSchema();
        BetaTool.InputSchema.Properties.Builder properties = BetaTool.InputSchema.Properties.builder();
        Object given = schema.get("properties");
        if (given instanceof Map<?, ?> map) {
            map.forEach((key, value) -> properties.putAdditionalProperty(String.valueOf(key), JsonValue.from(value)));
        }
        BetaTool.InputSchema.Builder input = BetaTool.InputSchema.builder().properties(properties.build());
        if (schema.get("required") instanceof List<?> required && !required.isEmpty()) {
            input.required(required.stream().map(String::valueOf).toList());
        }
        schema.forEach((key, value) -> {
            if (!"properties".equals(key) && !"required".equals(key) && !"type".equals(key)) {
                input.putAdditionalProperty(key, JsonValue.from(value));
            }
        });
        BetaTool.Builder builder = BetaTool.builder().name(tool.name()).description(tool.description()).inputSchema(input.build());
        if (deferred) {
            builder.deferLoading(true);
        }
        return builder.build();
    }

    @Override
    public ClaudeClient.ToolStep next(Consumer<String> onText) {
        BetaMessageAccumulator accumulator = BetaMessageAccumulator.create();
        StringBuilder seen = new StringBuilder(allText);
        boolean[] leaked = {false};
        MessageCreateParams params = base.build().toBuilder().messages(messages).build();
        try (StreamResponse<BetaRawMessageStreamEvent> response = client.beta().messages().createStreaming(params)) {
            response.stream().forEach(event -> {
                accumulator.accumulate(event);
                event.contentBlockDelta().flatMap(delta -> delta.delta().text()).ifPresent(text -> {
                    seen.append(text.text());
                    // SEC-05-08: stop passing text on once the check value shows.
                    leaked[0] = leaked[0] || seen.indexOf(check) >= 0;
                    if (!leaked[0] && seen.indexOf(ClaudeClient.CHECK_PREFIX) < 0) {
                        onText.accept(text.text());
                    }
                });
            });
            last = accumulator.message();
        } catch (AnthropicServiceException exception) {
            log.warn("Claude API answered {} for model {} (assistant tools)", exception.statusCode(), model);
            throw new AiUnavailableException();
        } catch (AnthropicIoException exception) {
            log.warn("Lost the Claude API stream (assistant tools): {}", exception.getMessage());
            throw new AiUnavailableException();
        } catch (AnthropicInvalidDataException | IllegalStateException exception) {
            log.error("Could not read the Claude stream for model {} (assistant tools)", model, exception);
            throw new AiUnavailableException();
        }
        String text = last.content().stream()
                .flatMap(block -> block.text().stream())
                .map(BetaTextBlock::text)
                .collect(Collectors.joining("\n\n"))
                .trim();
        allText.append(text);
        BetaStopReason stop = last.stopReason().orElse(null);
        boolean refused = BetaStopReason.REFUSAL.equals(stop) || allText.indexOf(check) >= 0;
        List<ClaudeClient.ToolUse> uses = new ArrayList<>();
        if (!refused && BetaStopReason.TOOL_USE.equals(stop)) {
            last.content().forEach(block -> block.toolUse().ifPresent(use -> uses.add(
                    new ClaudeClient.ToolUse(use.id(), use.name(), input(use._input())))));
        }
        if (refused && allText.indexOf(check) >= 0) {
            log.warn("Withheld an assistant reply that repeated its instructions (model {})", model);
        }
        return new ClaudeClient.ToolStep(refused ? "" : text, uses, last.model().asString(),
                last.usage().inputTokens(), last.usage().outputTokens(), refused, BetaStopReason.MAX_TOKENS.equals(stop));
    }

    @SuppressWarnings("unchecked")
    private static Map<String, Object> input(JsonValue value) {
        try {
            Map<String, Object> map = value.convert(Map.class);
            return map == null ? Map.of() : new LinkedHashMap<>(map);
        } catch (RuntimeException notAnObject) {
            return Map.of();
        }
    }

    @Override
    public void answer(List<ClaudeClient.ToolAnswer> answers) {
        if (last == null) {
            throw new IllegalStateException("No tool call to answer.");
        }
        messages.add(last.toParam());
        List<BetaContentBlockParam> results = new ArrayList<>();
        for (ClaudeClient.ToolAnswer answer : answers) {
            results.add(BetaContentBlockParam.ofToolResult(BetaToolResultBlockParam.builder()
                    .toolUseId(answer.toolUseId())
                    .content(answer.content())
                    .isError(answer.error())
                    .build()));
        }
        // Every tool result of one reply goes back in one message.
        messages.add(BetaMessageParam.ofUserOfContentBlockParams(results));
        last = null;
    }
}
