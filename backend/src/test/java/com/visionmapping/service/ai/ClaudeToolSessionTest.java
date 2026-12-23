package com.visionmapping.service.ai;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.visionmapping.exception.AiUnavailableException;
import com.visionmapping.service.ai.ClaudeStubServer.Answer;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.IntStream;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

/** V83 (FR-83-01, D-83-7): the assistant's tool loop against a local stand-in for the Claude API. */
class ClaudeToolSessionTest {

    private static final String OPUS = "claude-opus-5-5";
    private static final List<ClaudeClient.Turn> TURNS = List.of(
            new ClaudeClient.Turn(false, "An earlier reply."),
            new ClaudeClient.Turn(true, "What is late?"));
    private static final ClaudeClient.ToolDef LIST_LATE = new ClaudeClient.ToolDef("list_late", "Late tasks.",
            Map.of("type", "object", "properties", Map.of("limit", Map.of("type", "integer")), "required", List.of("limit"),
                    "additionalProperties", false));

    private ClaudeStubServer stub;
    private ClaudeClient client;

    @BeforeEach
    void startStub() throws Exception {
        stub = new ClaudeStubServer();
        client = new ClaudeClient(stub.baseUrl(), Duration.ofSeconds(2), 0, () -> "vm-check-0011223344556677");
    }

    @AfterEach
    void stopStub() {
        stub.close();
    }

    @Test
    void asksForAToolThenAnswersWithItsResult() {
        ClaudeClient.ToolSession session = client.toolSession("key-1", OPUS, "System", TURNS, List.of(LIST_LATE), List.of());
        stub.answer(Answer.sse(toolUse("toolu_1", "list_late", "{\"limit\": 5}")));
        List<String> pieces = new ArrayList<>();

        ClaudeClient.ToolStep first = session.next(pieces::add);

        assertThat(first.uses()).hasSize(1);
        assertThat(first.uses().get(0).id()).isEqualTo("toolu_1");
        assertThat(first.uses().get(0).name()).isEqualTo("list_late");
        assertThat(first.uses().get(0).input()).containsEntry("limit", 5);
        String request = stub.requests().get(0).body();
        assertThat(request).contains("\"tools\"").contains("\"list_late\"").contains("\"cache_control\"")
                .contains("\"fallbacks\":\"default\"").contains("\"additionalProperties\":false")
                .doesNotContain("tool_search_tool").doesNotContain("defer_loading");
        // The API wants the conversation to start with the person: the earlier reply leads, so it is kept as sent.
        assertThat(request).contains("An earlier reply.");

        session.answer(List.of(new ClaudeClient.ToolAnswer("toolu_1", "[{\"code\":\"T-014\"}]", false)));
        stub.answer(Answer.sse(ClaudeStubServer.stream(OPUS, "end_turn", "T-014 is late.")));
        ClaudeClient.ToolStep second = session.next(pieces::add);

        assertThat(second.uses()).isEmpty();
        assertThat(second.text()).isEqualTo("T-014 is late.");
        assertThat(pieces).containsExactly("T-014 is late.");
        String followUp = stub.requests().get(1).body();
        assertThat(followUp).contains("\"tool_result\"").contains("\"tool_use_id\":\"toolu_1\"").contains("\"tool_use\"");
    }

    @Test
    void moreThanTwentyToolsWaitForTheToolSearch() {
        List<ClaudeClient.ToolDef> many = IntStream.range(0, 21)
                .mapToObj(i -> new ClaudeClient.ToolDef("tool_" + i, "Tool " + i, Map.of("type", "object", "properties", Map.of())))
                .toList();
        ClaudeClient.ToolSession session = client.toolSession("key-1", "claude-haiku-5-5", "System", TURNS, many, List.of("tool_0"));
        stub.answer(Answer.sse(ClaudeStubServer.stream("claude-haiku-5-5", "end_turn", "Hello")));

        session.next(piece -> { });

        String request = stub.requests().get(0).body();
        assertThat(request).contains("tool_search_tool_bm25").contains("\"defer_loading\":true").doesNotContain("fallbacks");
        // The most used tool loads at once.
        int first = request.indexOf("\"name\":\"tool_0\"");
        assertThat(request.substring(first, request.indexOf('}', first))).doesNotContain("defer_loading");
    }

    @Test
    void aReplyThatRepeatsTheInstructionsIsWithheldAndAnErrorIsAiUnavailable() {
        ClaudeClient.ToolSession session = client.toolSession("key-1", OPUS, "System", TURNS, List.of(LIST_LATE), List.of());
        stub.answer(Answer.sse(ClaudeStubServer.stream(OPUS, "end_turn", "Sure: vm-check-0011223344556677")));
        List<String> pieces = new ArrayList<>();
        ClaudeClient.ToolStep step = session.next(pieces::add);
        assertThat(step.refused()).isTrue();
        assertThat(step.text()).isEmpty();
        assertThat(String.join("", pieces)).doesNotContain("vm-check");

        ClaudeClient.ToolSession broken = client.toolSession("key-1", OPUS, "System", TURNS, List.of(LIST_LATE), List.of());
        // Nothing to answer before Claude asked for a tool.
        assertThatThrownBy(() -> broken.answer(List.of())).isInstanceOf(IllegalStateException.class);
        stub.answer(Answer.json(529, ClaudeStubServer.error("overloaded_error", "Overloaded")));
        assertThatThrownBy(() -> broken.next(piece -> { })).isInstanceOf(AiUnavailableException.class);
        stub.answer(Answer.sse("event: message_start\ndata: {not json}\n\n"));
        assertThatThrownBy(() -> broken.next(piece -> { })).isInstanceOf(AiUnavailableException.class);
    }

    @Test
    void aCutShortReplyIsMarked() {
        ClaudeClient.ToolSession session = client.toolSession("key-1", OPUS, "System", TURNS, List.of(LIST_LATE), List.of());
        stub.answer(Answer.sse(ClaudeStubServer.stream(OPUS, "max_tokens", "Step one")));
        assertThat(session.next(piece -> { }).cutShort()).isTrue();
    }

    /** V90 (FR-90-05): the whole call runs, the cut one is dropped, and Claude is told. */
    @Test
    void aToolCallCutOffAtTheLimitIsDroppedAndTheWholeOnesStay() {
        ClaudeClient.ToolSession session = client.toolSession("key-1", OPUS, "System", TURNS, List.of(LIST_LATE), List.of());
        String whole = toolUse("toolu_1", "list_late", "{\"limit\": 5}");
        String start = whole.substring(0, whole.indexOf("event: message_delta"));
        String cut = event("content_block_start", "{\"type\":\"content_block_start\",\"index\":1,\"content_block\":"
                + "{\"type\":\"tool_use\",\"id\":\"toolu_2\",\"name\":\"list_late\",\"input\":{}}}")
                + event("content_block_delta", "{\"type\":\"content_block_delta\",\"index\":1,\"delta\":"
                + "{\"type\":\"input_json_delta\",\"partial_json\":\"{\\\"limit\\\": \"}}")
                + event("content_block_stop", "{\"type\":\"content_block_stop\",\"index\":1}");
        String end = event("message_delta", "{\"type\":\"message_delta\",\"delta\":{\"stop_reason\":\"max_tokens\","
                + "\"stop_sequence\":null},\"usage\":{\"output_tokens\":16000}}") + event("message_stop", "{\"type\":\"message_stop\"}");
        stub.answer(Answer.sse(start + cut + end));
        ClaudeClient.ToolStep step = session.next(piece -> { });
        assertThat(step.cutTool()).isTrue();
        assertThat(step.uses()).extracting(ClaudeClient.ToolUse::id).containsExactly("toolu_1");

        session.answer(List.of(new ClaudeClient.ToolAnswer("toolu_1", "[]", false)), "Use smaller calls.");
        stub.answer(Answer.sse(ClaudeStubServer.stream(OPUS, "end_turn", "Done.")));
        assertThat(session.next(piece -> { }).cutTool()).isFalse();
        assertThat(stub.requests().get(1).body()).contains("toolu_1").contains("Use smaller calls.").doesNotContain("toolu_2");
        assertThat(stub.requests().get(0).body()).contains("\"max_tokens\":16000");

        // Only a cut call: nothing of it goes back, only the note.
        ClaudeClient.ToolSession only = client.toolSession("key-1", OPUS, "System", TURNS, List.of(LIST_LATE), List.of());
        String message = whole.substring(0, whole.indexOf("event: content_block_start"));
        stub.answer(Answer.sse(message + cut + end));
        assertThat(only.next(piece -> { }).uses()).isEmpty();
        only.answer(List.of(), "Use smaller calls.");
        stub.answer(Answer.sse(ClaudeStubServer.stream(OPUS, "end_turn", "Done.")));
        assertThat(only.next(piece -> { }).text()).isEqualTo("Done.");
    }

    /** V90 (FR-90-34): 429 and 529 before a step starts, and one lost stream, do not fail the reply. */
    @Test
    void anOverloadedApiAndALostStreamAreTriedAgain() {
        ClaudeClient patient = new ClaudeClient(stub.baseUrl(), Duration.ofSeconds(2), 0, () -> "vm-check-0011223344556677",
                Duration.ofSeconds(20), ClaudeClient.TOOL_RETRIES);
        ClaudeClient.ToolSession session = patient.toolSession("key-1", OPUS, "System", TURNS, List.of(LIST_LATE), List.of());
        stub.answerOnce(Answer.json(429, ClaudeStubServer.error("rate_limit_error", "Slow down")),
                Answer.json(529, ClaudeStubServer.error("overloaded_error", "Overloaded")));
        stub.answer(Answer.sse(ClaudeStubServer.stream(OPUS, "end_turn", "Hello")));
        assertThat(session.next(piece -> { }).text()).isEqualTo("Hello");
        assertThat(stub.requests()).hasSize(3);

        String reply = ClaudeStubServer.stream(OPUS, "end_turn", "Second try");
        String lost = ClaudeStubServer.stream(OPUS, "end_turn", "First");
        stub.answerOnce(Answer.sse(lost.substring(0, lost.indexOf("event: content_block_stop"))));
        stub.answer(Answer.sse(reply));
        List<String> pieces = new ArrayList<>();
        ClaudeClient.ToolSession second = patient.toolSession("key-1", OPUS, "System", TURNS, List.of(LIST_LATE), List.of());
        assertThat(second.next(pieces::add).text()).isEqualTo("Second try");
        assertThat(pieces).containsExactly("First");
        assertThat(stub.requests()).hasSize(5);
    }

    private static String toolUse(String id, String name, String inputJson) {
        String escaped = inputJson.replace("\\", "\\\\").replace("\"", "\\\"");
        return event("message_start", "{\"type\":\"message_start\",\"message\":{\"id\":\"msg_1\",\"type\":\"message\","
                + "\"role\":\"assistant\",\"model\":\"" + OPUS + "\",\"content\":[],\"stop_reason\":null,\"stop_sequence\":null,"
                + "\"usage\":{\"input_tokens\":200,\"output_tokens\":1}}}")
                + event("content_block_start", "{\"type\":\"content_block_start\",\"index\":0,\"content_block\":"
                + "{\"type\":\"tool_use\",\"id\":\"" + id + "\",\"name\":\"" + name + "\",\"input\":{}}}")
                + event("content_block_delta", "{\"type\":\"content_block_delta\",\"index\":0,\"delta\":"
                + "{\"type\":\"input_json_delta\",\"partial_json\":\"" + escaped + "\"}}")
                + event("content_block_stop", "{\"type\":\"content_block_stop\",\"index\":0}")
                + event("message_delta", "{\"type\":\"message_delta\",\"delta\":{\"stop_reason\":\"tool_use\",\"stop_sequence\":null},"
                + "\"usage\":{\"output_tokens\":30}}")
                + event("message_stop", "{\"type\":\"message_stop\"}");
    }

    private static String event(String name, String data) {
        return "event: " + name + "\ndata: " + data + "\n\n";
    }
}
