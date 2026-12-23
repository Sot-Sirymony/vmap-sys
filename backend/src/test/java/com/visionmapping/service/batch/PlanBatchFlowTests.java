package com.visionmapping.service.batch;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.reset;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.visionmapping.service.ai.ClaudeClient;
import com.visionmapping.service.connector.mcp.McpBatchOps;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.function.Function;
import java.util.stream.IntStream;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.QueryTimeoutException;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;
import tools.jackson.databind.JsonNode;

/**
 * V90: a planned batch from the assistant, through approval, the background
 * worker, retries, stopping, undo and the end message. Errors are put in at the
 * point where one row is saved, and the worker is called directly.
 */
class PlanBatchFlowTests extends PlanBatchTestSupport {

    @Autowired
    private PlanBatchQueue queue;
    @Autowired
    private PlanBatchRunner runner;
    @Autowired
    private PlanBatchJobs jobs;
    @MockitoSpyBean
    private McpBatchOps ops;

    @Test
    void passingErrorsAreTriedAgainAndNothingIsSavedTwice() throws Exception {
        Person person = person("retry");
        JsonNode table = plan(person, tasks(person, 10));
        // Two rows meet a passing error before the save, one after it but before it is final.
        Map<String, AtomicInteger> tries = failing(title -> title.equals("Task 2") || title.equals("Task 5") ? 2 : 0, false);
        approve(person, table);
        worker.drain();

        JsonNode now = batch(person, table);
        // FR-90-15: rows under one parent keep their order, so the later ones wait.
        assertThat(now.at("/counts/done").asInt()).isEqualTo(1);
        assertThat(now.at("/counts/open").asInt()).isEqualTo(9);
        assertThat(now.at("/rows/1/state").asString()).isEqualTo("RETRYING");
        assertThat(now.at("/rows/1/tries").asInt()).isEqualTo(1);
        assertThat(now.at("/rows/1/message").asString()).isEqualTo("Could not save yet.");
        // Not before its waiting time is over.
        worker.drain();
        assertThat(tries.get("Task 2").get()).isEqualTo(1);

        for (int i = 0; i < 4; i++) {
            waitingIsOver();
            worker.drain();
        }
        now = batch(person, table);
        assertThat(now.get("state").asString()).isEqualTo("DONE");
        assertThat(now.at("/counts/done").asInt()).isEqualTo(10);
        assertThat(tries.get("Task 2").get()).isEqualTo(3);
        assertThat(titles(person)).hasSize(10).doesNotHaveDuplicates();
    }

    @Test
    void aSaveThatIsLostBeforeItIsFinalIsRolledBackAndAddedOnce() throws Exception {
        Person person = person("lost");
        JsonNode table = plan(person, tasks(person, 5));
        failing(title -> title.equals("Task 3") ? 1 : 0, true);
        approve(person, table);
        worker.drain();
        assertThat(titles(person)).containsExactlyInAnyOrder("Task 1", "Task 2");
        waitingIsOver();
        worker.drain();
        assertThat(titles(person)).containsExactlyInAnyOrder("Task 1", "Task 2", "Task 3", "Task 4", "Task 5");
        assertThat(count("select count(*) from connector_changes c join app_users u on u.id = c.user_id where u.email = ?", person)).isEqualTo(5);
    }

    @Test
    void afterFiveMoreTriesItStopsAndItsChildIsSkippedUntilRetryFailed() throws Exception {
        Person person = person("give-up");
        List<Map<String, Object>> rows = List.of(
                Map.of("ref", "s", "add_step_to", person.goal(), "title", "New step"),
                Map.of("add_task_to", "new:s", "title", "Under it", "due_date", TODAY.plusDays(5).toString()),
                Map.of("add_task_to", person.step(), "title", "Another", "due_date", TODAY.plusDays(5).toString()));
        JsonNode table = plan(person, rows);
        assertThat(table.at("/rows/1/parentRow").asInt()).isEqualTo(1);
        Map<String, AtomicInteger> tries = failing(title -> title.equals("New step") ? 6 : 0, false);
        approve(person, table);
        worker.drain();
        // FR-90-15: rows of one dream wait for the one that is tried again.
        assertThat(batch(person, table).at("/counts/open").asInt()).isEqualTo(3);
        for (int i = 0; i < 8; i++) {
            waitingIsOver();
            worker.drain();
        }
        assertThat(tries.get("New step").get()).isEqualTo(1 + PlanBatchQueue.MAX_TRIES);
        JsonNode ended = batch(person, table);
        assertThat(ended.get("state").asString()).isEqualTo("PARTLY_DONE");
        assertThat(ended.at("/rows/0/state").asString()).isEqualTo("FAILED");
        assertThat(ended.at("/rows/0/failureKind").asString()).isEqualTo("TEMPORARY");
        assertThat(ended.at("/rows/1/state").asString()).isEqualTo("SKIPPED");
        assertThat(ended.at("/rows/1/message").asString()).isEqualTo("Skipped: its step was not added.");
        assertThat(ended.at("/rows/2/state").asString()).isEqualTo("DONE");
        assertThat(ended.get("canRetry").asBoolean()).isTrue();

        read(send(post(BATCHES + id(table) + "/retry"), person.token(), null).andExpect(status().isOk()));
        worker.drain();
        assertThat(batch(person, table).get("state").asString()).isEqualTo("DONE");
        assertThat(titles(person)).containsExactlyInAnyOrder("Under it", "Another");
        // Nothing left to retry.
        send(post(BATCHES + id(table) + "/retry"), person.token(), null).andExpect(status().isBadRequest());
    }

    @Test
    void aWrongRowFailsOnceWithItsReasonAndTheRestIsSaved() throws Exception {
        Person person = person("wrong");
        JsonNode table = plan(person, tasks(person, 4));
        doAnswer(call -> {
            if (call.getArgument(2) != null && "Task 2".equals(ops.shape(call.getArgument(0)).title())) {
                throw new com.visionmapping.exception.BusinessRuleException("The step was completed.");
            }
            return call.callRealMethod();
        }).when(ops).save(any(), any(), any(), any());
        approve(person, table);
        worker.drain();
        JsonNode ended = batch(person, table);
        assertThat(ended.get("state").asString()).isEqualTo("PARTLY_DONE");
        assertThat(ended.at("/rows/1/failureKind").asString()).isEqualTo("FIX_INPUT");
        assertThat(ended.at("/rows/1/tries").asInt()).isEqualTo(1);
        assertThat(ended.at("/rows/1/message").asString()).isEqualTo("The step was completed.");
        assertThat(ended.get("canRetry").asBoolean()).isFalse();
        assertThat(titles(person)).hasSize(3);
        // FR-90-25: one end message in the chat, with what was not saved and why.
        assertThat(ended.get("summaryMessageId").isNull()).isFalse();
        String message = jdbcTemplate.queryForObject("select content from ai_messages where id = ?", String.class,
                ended.get("summaryMessageId").asLong());
        assertThat(message).contains("3").contains("The step was completed.");
        send(post(BATCHES + id(table) + "/retry"), person.token(), null).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("These items need a change first. Choose Fix with the assistant."));
    }

    @Test
    void theEndMessageComesFromTheAssistantInOneRequestThatIsNotCounted() throws Exception {
        Person person = person("summary");
        JsonNode table = plan(person, tasks(person, 2));
        reset(claudeClient);
        when(claudeClient.send(anyString(), anyString(), anyString(), anyList()))
                .thenReturn(new ClaudeClient.Reply("Both tasks are in your plan.", "claude-opus-5-5", 10, 5, false, false));
        approve(person, table);
        worker.drain();
        worker.drain();
        long message = batch(person, table).get("summaryMessageId").asLong();
        assertThat(jdbcTemplate.queryForObject("select content from ai_messages where id = ?", String.class, message))
                .isEqualTo("Both tasks are in your plan.");
        org.mockito.Mockito.verify(claudeClient, org.mockito.Mockito.times(1)).send(anyString(), anyString(), anyString(), anyList());
        assertThat(count("select count(*) from ai_usage_logs l join app_users u on u.id = l.user_id where l.feature = "
                + "'ASSISTANT_BATCH_SUMMARY' and u.email = ?", person)).isEqualTo(1);
    }

    @Test
    void aStoppedServerLeavesNoItemBehindAndNoneTwice() throws Exception {
        Person person = person("restart");
        JsonNode table = plan(person, tasks(person, 6));
        approve(person, table);
        Long batchId = jdbcTemplate.queryForObject("select id from plan_batches where batch_key = ?", Long.class, id(table));
        runner.run(java.util.Objects.requireNonNull(queue.claim(batchId).claim()));
        // The server stops while it holds the second item.
        PlanBatchQueue.Claim held = java.util.Objects.requireNonNull(queue.claim(batchId).claim());
        worker.drain();
        assertThat(batch(person, table).at("/counts/done").asInt()).isEqualTo(1);

        jdbcTemplate.update("update plan_batch_items set lease_until = lease_until - interval '2' minute where id = ?", held.itemId());
        worker.drain();
        assertThat(batch(person, table).get("state").asString()).isEqualTo("DONE");
        // The first holder comes back late: its claim is over, so nothing happens.
        runner.run(held);
        queue.failed(held, new PlanBatchErrors.Failure(com.visionmapping.entity.PlanBatchItem.FailureKind.TEMPORARY, "late"));
        assertThat(batch(person, table).get("state").asString()).isEqualTo("DONE");
        assertThat(titles(person)).hasSize(6).doesNotHaveDuplicates();
    }

    @Test
    void severalWorkersSaveEachItemOnce() throws Exception {
        Person person = person("workers");
        List<Map<String, Object>> rows = new ArrayList<>();
        for (int dream = 1; dream <= 4; dream++) {
            rows.add(Map.of("ref", "g" + dream, "tool", "add_vision_area", "input", Map.of("name", "Batch area " + dream)));
        }
        rows.addAll(tasks(person, 12));
        IntStream.rangeClosed(1, 12).forEach(i -> rows.add(Map.of("tool", "add_partner", "input", Map.of("name", "Partner " + i,
                "support_type", "MENTOR"))));
        JsonNode table = plan(person, rows);
        assertThat(table.at("/counts/ready").asInt()).as(table.toString()).isEqualTo(28);
        approve(person, table);
        ExecutorService threads = Executors.newFixedThreadPool(3);
        try {
            List<Future<?>> running = new ArrayList<>();
            for (int i = 0; i < 3; i++) {
                running.add(threads.submit(() -> worker.drain()));
            }
            for (Future<?> each : running) {
                each.get(60, TimeUnit.SECONDS);
            }
        } finally {
            threads.shutdownNow();
        }
        worker.drain();
        JsonNode ended = batch(person, table);
        assertThat(ended.at("/counts/done").asInt()).as(ended.toString()).isEqualTo(28);
        assertThat(ended.get("state").asString()).isEqualTo("DONE");
        assertThat(titles(person)).hasSize(12).doesNotHaveDuplicates();
        assertThat(count("select count(*) from partners p join app_users u on u.id = p.user_id where u.email = ?", person)).isEqualTo(12);
        assertThat(count("select count(*) from ai_messages m where m.id in (select summary_message_id from plan_batches b join app_users u "
                + "on u.id = b.user_id where u.email = ?)", person)).isEqualTo(1);
        // Parents first, in order: every item was started after the one before it in its lane.
        List<Long> order = jdbcTemplate.queryForList("select t.id from task_items t join app_users u on u.id = t.user_id "
                + "where u.email = ? and t.title like 'Task %' order by cast(substring(t.title, 6) as int)", Long.class, person.email());
        assertThat(order).isSorted();
    }

    @Test
    void untickingAParentUnticksItsChildrenAndASecondApproveDoesNothing() throws Exception {
        Person person = person("untick");
        JsonNode table = plan(person, List.of(
                Map.of("ref", "s", "add_step_to", person.goal(), "title", "New step"),
                Map.of("ref", "t", "add_task_to", "new:s", "title", "Under it", "due_date", TODAY.plusDays(5).toString()),
                Map.of("add_task_to", person.step(), "title", "Stays", "due_date", TODAY.plusDays(5).toString())));
        // Nothing is saved before the person approves.
        worker.drain();
        assertThat(titles(person)).isEmpty();
        send(post(BATCHES + id(table) + "/approve"), person.token(), Map.of("untick", List.of(1, 2, 3))).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Tick at least one row, or choose Not now."));
        JsonNode started = read(send(post(BATCHES + id(table) + "/approve"), person.token(), Map.of("untick", List.of(1)))
                .andExpect(status().isOk()));
        assertThat(started.get("state").asString()).isEqualTo("QUEUED");
        assertThat(started.at("/counts/unticked").asInt()).isEqualTo(2);
        worker.drain();
        approve(person, table);
        worker.drain();
        assertThat(titles(person)).containsExactly("Stays");
    }

    @Test
    void stoppingKeepsWhatIsSavedAndUndoAllPutsItBack() throws Exception {
        Person person = person("stop");
        JsonNode table = plan(person, tasks(person, 6));
        approve(person, table);
        Long batchId = jdbcTemplate.queryForObject("select id from plan_batches where batch_key = ?", Long.class, id(table));
        for (int i = 0; i < 2; i++) {
            runner.run(java.util.Objects.requireNonNull(queue.claim(batchId).claim()));
        }
        send(post(BATCHES + id(table) + "/undo"), person.token(), null).andExpect(status().isBadRequest());
        send(post(BATCHES + id(table) + "/cancel"), person.token(), null).andExpect(status().isOk());
        worker.drain();
        JsonNode stopped = batch(person, table);
        assertThat(stopped.get("state").asString()).isEqualTo("CANCELLED");
        assertThat(stopped.at("/counts/done").asInt()).isEqualTo(2);
        assertThat(stopped.at("/counts/cancelled").asInt()).isEqualTo(4);
        assertThat(stopped.get("canUndo").asBoolean()).isTrue();

        JsonNode undone = read(send(post(BATCHES + id(table) + "/undo"), person.token(), null).andExpect(status().isOk()));
        assertThat(undone.get("undone").asInt()).isEqualTo(2);
        assertThat(undone.get("notUndone")).isEmpty();
        assertThat(undone.at("/batch/undone").asBoolean()).isTrue();
        // Archived, never deleted.
        assertThat(count("select count(*) from task_items t join app_users u on u.id = t.user_id where t.archived = true "
                + "and t.title like 'Task %' and u.email = ?", person)).isEqualTo(2);
        send(post(BATCHES + id(table) + "/undo"), person.token(), null).andExpect(jsonPath("$.undone").value(0));
    }

    @Test
    void notNowAndAnOldPlanSaveNothing() throws Exception {
        Person person = person("not-now");
        JsonNode declined = plan(person, tasks(person, 2));
        send(post(BATCHES + id(declined) + "/cancel"), person.token(), null).andExpect(jsonPath("$.state").value("CANCELLED"));
        approve(person, declined);
        JsonNode old = plan(person, tasks(person, 2));
        jdbcTemplate.update("update plan_batches set expires_at = expires_at - interval '25' hour where batch_key = ?", id(old));
        send(post(BATCHES + id(old) + "/approve"), person.token(), Map.of()).andExpect(jsonPath("$.state").value("EXPIRED"));
        worker.drain();
        assertThat(titles(person)).isEmpty();
        // Kept 90 days, then deleted with its rows; the plan itself is untouched.
        jdbcTemplate.update("update plan_batches set finished_at = finished_at - interval '91' day where batch_key = ?", id(old));
        jobs.deleteOld();
        send(get(BATCHES + id(old)), person.token(), null).andExpect(status().isNotFound());
        send(get(BATCHES + id(declined)), person.token(), null).andExpect(status().isOk());
    }

    @Test
    void aBoxTurnedOffWhileItRunsEndsTheRestWithTheReason() throws Exception {
        Person person = person("box");
        JsonNode table = plan(person, tasks(person, 4));
        approve(person, table);
        Long batchId = jdbcTemplate.queryForObject("select id from plan_batches where batch_key = ?", Long.class, id(table));
        runner.run(java.util.Objects.requireNonNull(queue.claim(batchId).claim()));
        send(put("/api/v1/ai/assistant-permissions"), person.token(), Map.of("seePlan", true, "changeItems", false, "archive", false,
                "reflections", false, "sharing", false, "criticism", false)).andExpect(status().isOk());
        worker.drain();
        JsonNode ended = batch(person, table);
        assertThat(ended.at("/counts/done").asInt()).isEqualTo(1);
        assertThat(ended.at("/rows/1/failureKind").asString()).isEqualTo("NOT_ALLOWED");
        assertThat(ended.at("/rows/1/message").asString()).isEqualTo("Turned off in Account → AI.");
        assertThat(titles(person)).hasSize(1);
    }

    @Test
    void anItemChangedAfterTheApprovalIsLeftAloneUntilThePersonRetries() throws Exception {
        Person person = person("changed");
        JsonNode table = plan(person, List.of(Map.of("item", person.step(), "title", "From the batch")));
        approve(person, table);
        jdbcTemplate.update("update vision_steps set title = 'By hand' where id = ?", person.stepId());
        worker.drain();
        JsonNode ended = batch(person, table);
        assertThat(ended.at("/rows/0/failureKind").asString()).isEqualTo("CHANGED");
        assertThat(ended.at("/rows/0/message").asString()).isEqualTo("Changed since you approved.");
        assertThat(stepTitle(person)).isEqualTo("By hand");
        send(post(BATCHES + id(table) + "/retry"), person.token(), null).andExpect(status().isOk());
        worker.drain();
        assertThat(stepTitle(person)).isEqualTo("From the batch");
    }

    @Test
    void anotherPersonNeverReachesABatch() throws Exception {
        Person owner = person("owner");
        Person other = person("other");
        JsonNode table = plan(owner, tasks(owner, 2));
        for (String each : List.of("", "/events")) {
            send(get(BATCHES + id(table) + each), other.token(), null).andExpect(status().isNotFound());
        }
        send(post(BATCHES + id(table) + "/approve"), other.token(), Map.of()).andExpect(status().isNotFound());
        for (String each : List.of("/cancel", "/retry", "/undo")) {
            send(post(BATCHES + id(table) + each), other.token(), null).andExpect(status().isNotFound());
            send(post(BATCHES + id(table) + each), admin, null).andExpect(status().isNotFound());
        }
        send(get("/api/v1/assistant/batches"), other.token(), null).andExpect(jsonPath("$.length()").value(0));
        send(get("/api/v1/assistant/batches"), owner.token(), null).andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].rows.length()").value(0)).andExpect(jsonPath("$[0].title").value("Add 2 tasks"));
        assertThat(batch(owner, table).get("state").asString()).isEqualTo("PLANNED");
    }

    @Test
    void theStreamSendsTheStateAndEndsAndAReloadShowsTheTable() throws Exception {
        Person person = person("stream");
        JsonNode table = plan(person, tasks(person, 3));
        approve(person, table);
        worker.drain();
        MvcResult started = send(get(BATCHES + id(table) + "/events"), person.token(), null).andReturn();
        String body = mockMvc.perform(MockMvcRequestBuilders.asyncDispatch(started)).andReturn().getResponse().getContentAsString();
        assertThat(body).contains("event: batch").contains("\"state\":\"DONE\"").contains("event: end");
        JsonNode conversation = read(send(get("/api/ai/conversations/" + table.get("conversationId").asLong()), person.token(), null));
        boolean shown = false;
        for (JsonNode turn : conversation.get("assistant")) {
            shown |= id(table).equals(turn.at("/batch/id").asString(""));
        }
        assertThat(shown).isTrue();
    }

    @Test
    void theAdminSeesWeeklyCountsOnlyForTenPeopleOrMore() throws Exception {
        jdbcTemplate.update("delete from plan_batch_items");
        jdbcTemplate.update("delete from plan_batches");
        Person person = person("metrics");
        JsonNode table = plan(person, tasks(person, 2));
        approve(person, table);
        worker.drain();
        send(get("/api/v1/admin/ai/batch-metrics"), person.token(), null).andExpect(status().isForbidden());
        JsonNode metrics = read(send(get("/api/v1/admin/ai/batch-metrics"), admin, null).andExpect(status().isOk()));
        assertThat(metrics.get("minimumPeople").asInt()).isEqualTo(10);
        assertThat(metrics.toString()).doesNotContain("Task 1").doesNotContain(person.email());
        for (JsonNode week : metrics.get("weeks")) {
            assertThat(week.path("batches").isNull()).isTrue();
        }
        for (int i = 0; i < 9; i++) {
            Person more = person("metrics" + i);
            approve(more, plan(more, tasks(more, 1)));
        }
        worker.drain();
        JsonNode enough = read(send(get("/api/v1/admin/ai/batch-metrics"), admin, null));
        boolean counted = false;
        for (JsonNode week : enough.get("weeks")) {
            counted |= week.path("batches").asInt(0) == 10 && week.path("saved").asInt(0) == 11;
        }
        assertThat(counted).as(enough.toString()).isTrue();
    }

    @Test
    void fiftyTasksEndInUnderThirtySeconds() throws Exception {
        // NFR-90-01, with one worker thread on the test database.
        Person person = person("fifty");
        long before = System.nanoTime();
        JsonNode table = plan(person, tasks(person, 50));
        long planned = System.nanoTime();
        approve(person, table);
        long approved = System.nanoTime();
        worker.drain();
        long saved = System.nanoTime();
        System.out.printf("V90 timing: 50 tasks tried in %d ms, approved in %d ms, saved in %d ms%n", (planned - before) / 1_000_000,
                (approved - planned) / 1_000_000, (saved - approved) / 1_000_000);
        assertThat(titles(person)).hasSize(50);
        assertThat(TimeUnit.NANOSECONDS.toSeconds(saved - approved)).isLessThan(30);
    }

    /** Makes the first times(title) saves of a row fail with a database timeout, after the save itself when late. */
    private Map<String, AtomicInteger> failing(Function<String, Integer> times, boolean late) {
        Map<String, AtomicInteger> tries = new java.util.concurrent.ConcurrentHashMap<>();
        doAnswer(call -> {
            if (call.getArgument(2) == null) {
                return call.callRealMethod();
            }
            String title = String.valueOf(ops.shape(call.getArgument(0)).title());
            int attempt = tries.computeIfAbsent(title, key -> new AtomicInteger()).incrementAndGet();
            Object saved = late ? call.callRealMethod() : null;
            if (attempt <= times.apply(title)) {
                throw new QueryTimeoutException("canceling statement due to statement timeout");
            }
            return late ? saved : call.callRealMethod();
        }).when(ops).save(any(), any(), any(), any());
        return tries;
    }

    private void waitingIsOver() {
        jdbcTemplate.update("update plan_batch_items set next_try_at = created_at where next_try_at is not null");
    }
}
