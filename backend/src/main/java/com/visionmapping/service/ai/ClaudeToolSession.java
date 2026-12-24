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
import com.anthropic.models.beta.messages.BetaTextBlockParam;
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
import org.jspecify.annotations.Nullable;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.ObjectMapper;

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
    private static final ObjectMapper JSON = new ObjectMapper();

    private final AnthropicClient client;
    private final String model;
    private final String check;
    private final MessageCreateParams.Builder base;
    private final List<BetaMessageParam> messages = new ArrayList<>();
    private final StringBuilder allText = new StringBuilder();
    private BetaMessage last;
    private boolean cutTool;

    ClaudeToolSession(AnthropicClient client, String model, String system, List<ClaudeClient.Turn> turns,
                      List<ClaudeClient.ToolDef> tools, List<String> alwaysLoaded, String check) {
        this.client = client;
        this.model = model;
        this.check = check;
        this.base = MessageCreateParams.builder()
                .model(model)
                .maxTokens(ClaudeClient.TOOL_MAX_TOKENS)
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
        MessageCreateParams params = base.messages(List.copyOf(messages)).build();
        try {
            read(params, onText);
        } catch (LostStream lost) {
            // FR-90-34: once more from the last completed step; the words already shown are not sent twice.
            log.warn("Lost the Claude stream mid-step for model {} (assistant tools); trying once more", model);
            try {
                read(params, lost.shownText ? ignored -> { } : onText);
            } catch (LostStream again) {
                throw new AiUnavailableException();
            }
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
        boolean atLimit = BetaStopReason.MAX_TOKENS.equals(stop);
        if (!refused && (atLimit || BetaStopReason.TOOL_USE.equals(stop))) {
            last.content().forEach(block -> block.toolUse().ifPresent(use -> uses.add(
                    new ClaudeClient.ToolUse(use.id(), use.name(), input(use._input())))));
        }
        if (refused && allText.indexOf(check) >= 0) {
            log.warn("Withheld an assistant reply that repeated its instructions (model {})", model);
        }
        return new ClaudeClient.ToolStep(refused ? "" : text, uses, last.model().asString(),
                last.usage().inputTokens(), last.usage().outputTokens(), refused, atLimit, atLimit && !refused && (cutTool || !uses.isEmpty()));
    }

    /** A stream that stopped after it had started. */
    private static final class LostStream extends RuntimeException {
        private static final long serialVersionUID = 1L;
        private final boolean shownText;

        LostStream(boolean shownText, Throwable cause) {
            super(cause);
            this.shownText = shownText;
        }
    }

    /** Reads one whole reply into {@link #last}, passing its text on as it arrives. */
    private void read(MessageCreateParams params, Consumer<String> onText) {
        List<BetaRawMessageStreamEvent> events = new ArrayList<>();
        StringBuilder seen = new StringBuilder(allText);
        boolean[] leaked = {false};
        boolean[] shown = {false};
        try (StreamResponse<BetaRawMessageStreamEvent> response = client.beta().messages().createStreaming(params)) {
            response.stream().forEach(event -> {
                events.add(event);
                event.contentBlockDelta().flatMap(delta -> delta.delta().text()).ifPresent(text -> {
                    seen.append(text.text());
                    // SEC-05-08: stop passing text on once the check value shows.
                    leaked[0] = leaked[0] || seen.indexOf(check) >= 0;
                    if (!leaked[0] && seen.indexOf(ClaudeClient.CHECK_PREFIX) < 0) {
                        shown[0] = true;
                        onText.accept(text.text());
                    }
                });
            });
            last = whole(events);
        } catch (AnthropicServiceException exception) {
            log.warn("Claude API answered {} for model {} (assistant tools)", exception.statusCode(), model);
            throw events.isEmpty() ? new AiUnavailableException() : new LostStream(shown[0], exception);
        } catch (AnthropicIoException exception) {
            log.warn("Lost the Claude API stream (assistant tools): {}", exception.getMessage());
            throw events.isEmpty() ? new AiUnavailableException() : new LostStream(shown[0], exception);
        } catch (AnthropicInvalidDataException | IllegalStateException exception) {
            if (!events.isEmpty()) {
                throw new LostStream(shown[0], exception);
            }
            log.error("Could not read the Claude stream for model {} (assistant tools)", model, exception);
            throw new AiUnavailableException();
        }
    }

    /**
     * FR-90-05: the reply, without a tool call the token limit cut off in the middle of its input, which could
     * neither run nor be sent back.
     */
    private BetaMessage whole(List<BetaRawMessageStreamEvent> events) {
        boolean atLimit = events.stream().flatMap(event -> event.messageDelta().stream())
                .anyMatch(delta -> delta.delta().stopReason().filter(BetaStopReason.MAX_TOKENS::equals).isPresent());
        Long lastTool = null;
        StringBuilder input = new StringBuilder();
        for (BetaRawMessageStreamEvent event : events) {
            if (event.isContentBlockStart()) {
                lastTool = event.asContentBlockStart().contentBlock().isToolUse() ? event.asContentBlockStart().index() : null;
                input.setLength(0);
            } else if (lastTool != null) {
                event.contentBlockDelta().flatMap(delta -> delta.delta().inputJson()).ifPresent(json -> input.append(json.partialJson()));
            }
        }
        Long cut = atLimit && lastTool != null && !isObject(input.toString()) ? lastTool : null;
        cutTool = cut != null;
        BetaMessageAccumulator accumulator = BetaMessageAccumulator.create();
        events.stream().filter(event -> cut == null || !cut.equals(blockOf(event))).forEach(accumulator::accumulate);
        return accumulator.message();
    }

    @Nullable
    private static Long blockOf(BetaRawMessageStreamEvent event) {
        if (event.isContentBlockStart()) {
            return event.asContentBlockStart().index();
        }
        if (event.isContentBlockDelta()) {
            return event.asContentBlockDelta().index();
        }
        return event.isContentBlockStop() ? event.asContentBlockStop().index() : null;
    }

    private static boolean isObject(String json) {
        try {
            return JSON.readTree(json).isObject();
        } catch (JacksonException incomplete) {
            return false;
        }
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
        answer(answers, "");
    }

    @Override
    public void answer(List<ClaudeClient.ToolAnswer> answers, String note) {
        if (last == null) {
            throw new IllegalStateException("No tool call to answer.");
        }
        if (!last.content().isEmpty()) {
            messages.add(last.toParam());
        }
        List<BetaContentBlockParam> results = new ArrayList<>();
        for (ClaudeClient.ToolAnswer answer : answers) {
            results.add(BetaContentBlockParam.ofToolResult(BetaToolResultBlockParam.builder()
                    .toolUseId(answer.toolUseId())
                    .content(answer.content())
                    .isError(answer.error())
                    .build()));
        }
        if (!note.isBlank()) {
            results.add(BetaContentBlockParam.ofText(BetaTextBlockParam.builder().text(note).build()));
        }
        // Every tool result of one reply goes back in one message.
        messages.add(BetaMessageParam.ofUserOfContentBlockParams(results));
        last = null;
    }
}
