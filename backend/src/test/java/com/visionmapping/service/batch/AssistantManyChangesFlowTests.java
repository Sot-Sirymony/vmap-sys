package com.visionmapping.service.batch;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.reset;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.visionmapping.service.ai.ClaudeClient;
import com.visionmapping.service.ai.ClaudeClient.ToolAnswer;
import com.visionmapping.service.ai.ClaudeClient.ToolStep;
import com.visionmapping.service.ai.ClaudeClient.ToolUse;
import org.mockito.ArgumentCaptor;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;

/** V90 (FR-90-01 to FR-90-06, FR-90-19): what the assistant's loop does with many changes in one message. */
class AssistantManyChangesFlowTests extends PlanBatchTestSupport {

    @Test
    void everyChangeOfAMessageIsInOneTableAndRefusalsReachClaudeAndCanBeCorrected() throws Exception {
        Person person = person("gather");
        List<ToolUse> first = new ArrayList<>();
        for (int i = 1; i <= 5; i++) {
            first.add(task(person, "Task " + i, TODAY.plusDays(5).toString()));
        }
        first.add(task(person, "Task 6", "next week"));
        when(session.next(any())).thenReturn(step("", first), step("", List.of(task(person, "Task 6", TODAY.plusDays(6).toString()))),
                step("Six tasks are ready.", List.of()));

        JsonNode turn = chat(person, "Add 6 tasks");
        JsonNode table = turn.at("/assistant/batch");
        assertThat(table.at("/counts/total").asInt()).as(table.toString()).isEqualTo(6);
        assertThat(table.at("/counts/ready").asInt()).isEqualTo(6);
        assertThat(table.get("title").asString()).isEqualTo("Add 6 tasks");
        assertThat(turn.at("/assistant/approvals")).isEmpty();
        assertThat(turn.at("/reply/content").asString()).isEqualTo("Six tasks are ready.");
        List<List<ToolAnswer>> answers = answers(2);
        // FR-90-04: one answer for each call, in the order Claude asked.
        assertThat(answers.get(0)).hasSize(6).extracting(ToolAnswer::toolUseId)
                .containsExactlyElementsOf(first.stream().map(ToolUse::id).toList());
        assertThat(answers.get(0).get(0).content()).contains("1 row ready").contains("Nothing is saved yet");
        assertThat(answers.get(0).get(5).error()).isTrue();
        assertThat(answers.get(0).get(5).content()).contains("refused").contains("due_date");
        assertThat(titles(person)).isEmpty();
    }

    @Test
    void aStepCutOffAtTheLengthLimitGoesOnInSmallerCallsOnce() throws Exception {
        Person person = person("cut");
        when(session.next(any())).thenReturn(cut(List.of(task(person, "Task 1", TODAY.plusDays(5).toString()))),
                step("", List.of(task(person, "Task 2", TODAY.plusDays(5).toString()))), step("Both are ready.", List.of()));
        JsonNode turn = chat(person, "Add tasks");
        assertThat(turn.at("/assistant/batch/counts/ready").asInt()).isEqualTo(2);
        ArgumentCaptor<String> note = ArgumentCaptor.forClass(String.class);
        org.mockito.Mockito.verify(session).answer(anyList(), note.capture());
        assertThat(note.getValue()).contains("smaller calls");

        reset(session);
        when(session.next(any())).thenReturn(cut(List.of(task(person, "Task 3", TODAY.plusDays(5).toString()))), cut(List.of()));
        JsonNode again = chat(person, "Add more tasks");
        assertThat(again.at("/reply/content").asString()).contains("This was too big for one go. I have planned the first part.");
        // One change is a card of its own, as before.
        assertThat(again.at("/assistant/approvals")).hasSize(1);
    }

    @Test
    void theSameCallAgainIsNotAddedTwiceAndEndsTheMessage() throws Exception {
        Person person = person("repeat");
        List<ToolUse> two = List.of(task(person, "Task 1", TODAY.plusDays(5).toString()), task(person, "Task 2", TODAY.plusDays(5).toString()));
        when(session.next(any())).thenReturn(step("", two));
        JsonNode turn = chat(person, "Add 2 tasks");
        assertThat(turn.at("/assistant/batch/counts/total").asInt()).isEqualTo(2);
        assertThat(turn.at("/reply/content").asString()).contains("Approve and run");
        org.mockito.Mockito.verify(session, org.mockito.Mockito.times(2)).next(any());
    }

    @Test
    void moreThanTwoHundredRowsKeepTheFirstTwoHundred() throws Exception {
        Person person = person("many");
        List<ToolUse> calls = new ArrayList<>();
        for (int part = 0; part < 3; part++) {
            List<Map<String, Object>> rows = new ArrayList<>();
            for (int i = 1; i <= 70; i++) {
                rows.add(Map.of("add_task_to", person.step(), "title", "Task " + (part * 70 + i), "due_date", TODAY.plusDays(5).toString()));
            }
            calls.add(new ToolUse("p" + part, "preview_plan_changes", Map.of("changes", rows)));
        }
        when(session.next(any())).thenReturn(step("", calls), step("A big plan.", List.of()));
        JsonNode turn = chat(person, "Add 210 tasks");
        assertThat(turn.at("/assistant/batch/counts/total").asInt()).isEqualTo(200);
        assertThat(turn.at("/reply/content").asString()).contains("At most 200 changes at once. I can do the first 200 now.");
        assertThat(answers(1).get(0).get(2).content()).contains("At most 200 changes fit in one table");
    }

    @Test
    void lookupsAnswerInOrderAndTheNinthIsAnsweredThatTheLimitIsReached() throws Exception {
        Person person = person("lookups");
        List<ToolUse> nine = new ArrayList<>();
        for (int i = 1; i <= 9; i++) {
            nine.add(new ToolUse("l" + i, i % 2 == 0 ? "list_late" : "find_items", i % 2 == 0 ? Map.of() : Map.of("query", "account" + i)));
        }
        List<ToolUse> mixed = new ArrayList<>(nine);
        mixed.add(task(person, "Task 1", TODAY.plusDays(5).toString()));
        mixed.add(task(person, "Task 2", TODAY.plusDays(5).toString()));
        when(session.next(any())).thenReturn(step("", mixed), step("I found your account step.", List.of()));
        JsonNode turn = chat(person, "Look everywhere, then add 2 tasks");
        List<ToolAnswer> answers = answers(1).get(0);
        assertThat(answers).extracting(ToolAnswer::toolUseId).containsExactlyElementsOf(mixed.stream().map(ToolUse::id).toList());
        assertThat(answers.get(8).error()).isTrue();
        assertThat(answers.get(7).error()).isFalse();
        // FR-90-06: the changes do not count, and the reply offers to go on.
        assertThat(turn.at("/assistant/batch/counts/ready").asInt()).isEqualTo(2);
        assertThat(turn.at("/reply/content").asString()).startsWith("I found your account step.").contains("I stopped after 8 lookups.")
                .contains("go on");
    }

    @Test
    void anArchiveWithItsBoxOffIsShownUntickedWithTheBoxToTick() throws Exception {
        Person person = person("archive");
        when(session.next(any())).thenReturn(step("", List.of(task(person, "Task 1", TODAY.plusDays(5).toString()),
                new ToolUse("a", "archive_item", Map.of("item", person.goal(), "confirmed", true)))), step("One needs your box.", List.of()));
        JsonNode turn = chat(person, "Add a task and archive the goal");
        assertThat(turn.at("/assistant/needsPermission").asString()).isEqualTo("plan.archive");
        assertThat(turn.at("/assistant/batch/rows/1/state").asString()).isEqualTo("UNTICKED");
        assertThat(turn.at("/assistant/batch/rows/1/failureKind").asString()).isEqualTo("NOT_ALLOWED");
        assertThat(turn.at("/assistant/batch/rows/1/message").asString()).contains("Archive and restore").contains("Account → AI");
        assertThat(turn.at("/assistant/batch/rows/0/canTick").asBoolean()).isTrue();
    }

    @Test
    void theAssistantSeesNoBatchToolsAndNoRequestIds() throws Exception {
        Person person = person("tools");
        when(session.next(any())).thenReturn(step("Hello.", List.of()));
        chat(person, "Hello");
        @SuppressWarnings("unchecked")
        ArgumentCaptor<List<ClaudeClient.ToolDef>> tools = ArgumentCaptor.forClass(List.class);
        org.mockito.Mockito.verify(claudeClient).toolSession(anyString(), anyString(), anyString(), anyList(), tools.capture(), anyList());
        assertThat(tools.getValue()).extracting(ClaudeClient.ToolDef::name).contains("preview_plan_changes", "add_task")
                .doesNotContain("apply_plan_changes", "start_plan_batch", "get_plan_batch", "retry_plan_batch", "cancel_plan_batch");
        assertThat(tools.getValue().toString()).doesNotContain("request_id");
    }

    private static ToolUse task(Person person, String title, String due) {
        return new ToolUse("t" + title.replace(' ', '-') + due.length(), "add_task", Map.of("step", person.step(), "title", title, "due_date", due));
    }

    private JsonNode chat(Person person, String message) throws Exception {
        return read(send(post("/api/ai/chat"), person.token(), Map.of("message", message, "language", "en")).andExpect(status().isOk()));
    }

    private List<List<ToolAnswer>> answers(int times) {
        @SuppressWarnings("unchecked")
        ArgumentCaptor<List<ToolAnswer>> captor = ArgumentCaptor.forClass(List.class);
        org.mockito.Mockito.verify(session, org.mockito.Mockito.times(times)).answer(captor.capture());
        return captor.getAllValues();
    }

    private static ToolStep step(String text, List<ToolUse> uses) {
        return new ToolStep(text, uses, "claude-opus-5-5", 10, 10, false, false);
    }

    private static ToolStep cut(List<ToolUse> uses) {
        return new ToolStep("", uses, "claude-opus-5-5", 10, 10, false, true, true);
    }
}
