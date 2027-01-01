package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Base64;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/**
 * V151 (BRD V151): obstacles through the connector: found by place and state
 * (phase 1), every detail with an exact undo (phase 2), worked on to the end
 * (phase 3) and guided by a prompt (phase 4). Still 59 tools (NFR-151-01).
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ClaudeConnectorV151FlowTests {

    private static final String REDIRECT = "https://claude.ai/api/mcp/auth_callback";
    private static final String PASSWORD = "Steady-Harbor-Lamp-42";
    private static final String VERIFIER = "a-very-long-pkce-verifier-0123456789-abcdefghijklmnop";
    private static final String ALL = "plan.read plan.write plan.archive reflections sharing criticism offline_access";
    private static final LocalDate START = LocalDate.now().plusDays(7);

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @BeforeEach
    void everyoneMayConnect() {
        jdbcTemplate.update("update connector_settings set mode = 'ALL' where id = 1");
    }

    @AfterEach
    void backToPilot() {
        jdbcTemplate.update("update connector_settings set mode = 'PILOT' where id = 1");
    }

    private static final List<String> SCOPES = List.of("plan.read", "plan.write", "plan.archive");

    // ------------------------------------------------------------------ phase 1

    /** AC-151-01, AC-151-02. */
    @Test
    void obstaclesAreFoundByPlaceStateAndInTheArchive() throws Exception {
        User user = register("find");
        Plan plan = plan(user);
        String token = connect(user, SCOPES, ALL).access();
        long onTask = add(token, Map.of("task", plan.taskCode(), "title", "No access to journals", "type", "SYSTEM"));
        long onStep = add(token, Map.of("step", plan.stepCode(), "title", "No time", "type", "TIME",
                "helpers", List.of(Map.of("helper", helper(token, "Dara", "PERSON")))));

        for (String parent : List.of(plan.dreamCode(), plan.goalCode(), plan.stepCode())) {
            assertThat(ids(token, Map.of("parent", parent))).containsExactlyInAnyOrder(onTask, onStep);
        }
        assertThat(ids(token, Map.of("parent", plan.taskCode()))).containsExactly(onTask);
        assertThat(ids(token, Map.of("filter", "find_help"))).containsExactly(onTask);
        assertThat(ids(token, Map.of("filter", "ask"))).containsExactly(onStep);
        assertThat(ids(token, Map.of("filter", "closed"))).isEmpty();
        assertThat(ids(token, Map.of("filter", "needs_step"))).isEmpty();
        assertError(list(token, Map.of("filter", "lost")), "needs_step");
        assertError(tool(token, "list_records", Map.of("kind", "milestone", "filter", "open")), "Filters: none");
        assertError(list(token, Map.of("parent", "VA-001")), "");
        JsonNode row = result(list(token, Map.of("filter", "ask"))).at("/records/0");
        assertThat(row.get("on").asString()).startsWith(plan.stepCode());
        assertThat(row.get("next_step").asString()).isEqualTo("ASK");

        assertOk(tool(token, "archive_item", Map.of("kind", "obstacle", "id", onTask)));
        assertThat(ids(token, Map.of())).containsExactly(onStep);
        assertThat(ids(token, Map.of("include_archived", true))).contains(onTask);
        assertError(run(token, onTask, "make_step", Map.of("title", "Find a library", "target_date", START.toString())), "restore_item");
        assertOk(tool(token, "restore_item", Map.of("kind", "obstacle", "id", onTask)));

        // An obstacle whose task was archived needs a place again.
        assertOk(tool(token, "archive_item", Map.of("item", plan.taskCode(), "confirmed", true)));
        assertThat(ids(token, Map.of("filter", "needs_step"))).containsExactly(onTask);

        // FR-151-02: the kind says what it takes, and the full list stays small (NFR-151-01).
        assertThat(result(tool(token, "describe_kinds", Map.of("kind", "obstacle"))).at("/kinds/0/filters").toString()).contains("write_answer");
        assertThat(text(tool(token, "describe_kinds", Map.of())).getBytes(StandardCharsets.UTF_8).length).isLessThan(8192);
    }

    /** AC-151-03, BR-151-02. */
    @Test
    void oneObstacleSaysWhatClosingNeedsAndKeepsConflictNotesIn() throws Exception {
        User user = register("full");
        Plan plan = plan(user);
        String token = connect(user, SCOPES, ALL).access();
        long id = idOf(send(post("/api/obstacles"), user.token(), Map.of("relatedStepId", plan.stepId(), "title", "We disagree",
                "obstacleType", "PARTNER", "severity", "HIGH", "status", "OPEN", "conflictIncident", "SECRET-NOTE",
                "conflictExpectation", "SECRET-HOPE", "criticismSubstance", "SECRET-WORDS")));
        JsonNode full = record(token, "obstacle", id);
        assertThat(full.get("to_resolve").toString()).contains("root_cause").contains("defined_win_win");
        assertThat(full.get("to_accept").toString()).contains("3 more");
        assertThat(full.at("/step/code").asString()).isEqualTo(plan.stepCode());
        assertThat(full.at("/dream/code").asString()).isEqualTo(plan.dreamCode());

        // AC-151-06: the app's rule is kept, and can now be met.
        assertError(update(token, id, Map.of("status", "RESOLVED", "root_cause", "No agreement")), "four conflict");
        JsonNode solved = update(token, id, Map.of("status", "RESOLVED", "root_cause", "No agreement", "no_character_attacks", true,
                "stayed_on_incident", true, "no_threats_or_sarcasm", false, "defined_win_win", true));
        assertOk(solved);
        JsonNode closed = record(token, "obstacle", id);
        assertThat(closed.get("no_threats_or_sarcasm").asBoolean()).isFalse();
        assertThat(closed.has("to_resolve")).isFalse();
        assertThat(api(user, "/api/obstacles/" + id).get("conflictIncident").asString()).isEqualTo("SECRET-NOTE");

        long similar = add(token, Map.of("step", plan.stepCode(), "title", "Another talk", "type", "PARTNER"));
        JsonNode related = tool(token, "get_record", Map.of("kind", "obstacle", "id", String.valueOf(similar), "view", "related"));
        assertThat(text(related)).contains("No agreement");
        JsonNode released = run(token, id, "release_expectation", Map.of());
        assertOk(released);
        assertThat(api(user, "/api/obstacles/" + id).get("expectationReleasedAt").isNull()).isFalse();
        JsonNode story = tool(token, "get_record", Map.of("kind", "obstacle", "id", String.valueOf(id), "view", "story"));
        for (JsonNode answer : List.of(full, solved, closed, related, released, story, list(token, Map.of()),
                tool(token, "list_my_changes", Map.of()))) {
            assertThat(answer.toString()).doesNotContain("SECRET");
        }
        long time = add(token, Map.of("step", plan.stepCode(), "title", "No time", "type", "TIME"));
        assertError(run(token, time, "release_expectation", Map.of()), "PARTNER");
    }

    // ------------------------------------------------------------------ phase 2

    /** AC-151-04, AC-151-05. */
    @Test
    void everyDetailIsSetAndAMoveIsUndone() throws Exception {
        User user = register("details");
        Plan plan = plan(user);
        String token = connect(user, SCOPES, ALL).access();
        String dara = helper(token, "Dara", "PERSON");
        String book = helper(token, "A book on search", "BOOK");
        long id = add(token, Map.of("task", plan.taskCode(), "title", "I do not know how to search", "status", "IN_PROGRESS", "severity", "HIGH",
                "helpers", List.of(Map.of("helper", dara, "help_status", "ASKED", "note", "Knows PubMed"), Map.of("helper", book))));
        JsonNode full = record(token, "obstacle", id);
        assertThat(full.get("status").asString()).isEqualTo("IN_PROGRESS");
        assertThat(full.get("type").asString()).isNotEmpty();
        assertThat(full.get("helpers").size()).isEqualTo(2);
        assertThat(full.at("/helpers/0/note").asString()).isEqualTo("Knows PubMed");
        assertThat(full.at("/helpers/0/asked_on").asString()).isNotEmpty();
        assertError(tool(token, "add_obstacle", Map.of("title", "Nowhere", "type", "TIME")), "step or one task");
        assertError(tool(token, "add_obstacle", Map.of("step", plan.stepCode(), "title", "Typo", "helpers",
                List.of(Map.of("helpr", dara)))), "no field named helpr");

        // To a step of another dream: goal and dream follow, and undo brings all four back.
        long otherDream = dream(user.token(), "Run a marathon");
        long otherStep = step(user.token(), goal(user.token(), otherDream), "Train");
        String code = api(user, "/api/steps/" + otherStep).get("code").asString();
        assertOk(update(token, id, Map.of("step", code)));
        JsonNode moved = api(user, "/api/obstacles/" + id);
        assertThat(moved.get("relatedDreamId").asLong()).isEqualTo(otherDream);
        assertThat(moved.get("relatedTaskId").isNull()).isTrue();
        assertThat(moved.get("helpers").size()).isEqualTo(2);
        undo(token, "update_obstacle");
        JsonNode back = api(user, "/api/obstacles/" + id);
        assertThat(back.get("relatedTaskId").asLong()).isEqualTo(plan.taskId());
        assertThat(back.get("relatedStepId").asLong()).isEqualTo(plan.stepId());
        assertThat(back.get("relatedDreamId").asLong()).isEqualTo(plan.dreamId());
        assertError(update(token, id, Map.of("step", code, "task", plan.taskCode())), "not both");
        assertError(update(token, id, Map.of("step", code, "dream", plan.dreamCode())), "one place");
        assertError(update(token, id, Map.of("dream", plan.dreamCode())), "Put this blocker on a step or a task");

        // FR-151-10: a conflict with a person may stay on a dream, and cannot lose a place it got otherwise.
        long conflict = add(token, Map.of("dream", plan.dreamCode(), "title", "Old quarrel", "type", "PARTNER", "stayed_on_incident", true));
        assertThat(record(token, "obstacle", conflict).at("/dream/code").asString()).isEqualTo(plan.dreamCode());
        assertThat(ids(token, Map.of("filter", "needs_step"))).isEmpty();
        assertOk(update(token, conflict, Map.of("step", plan.stepCode())));
        undo(token, "update_obstacle");
        assertThat(api(user, "/api/obstacles/" + conflict).get("relatedStepId").isNull()).isTrue();
    }

    /** BR-151-04: an older obstacle with no place gets one, and the undo says why it stays. */
    @Test
    void aFirstPlaceIsNotUndone() throws Exception {
        User user = register("unplaced");
        Plan plan = plan(user);
        String token = connect(user, SCOPES, ALL).access();
        long id = add(token, Map.of("step", plan.stepCode(), "title", "From an old workbook", "type", "TIME"));
        jdbcTemplate.update("update obstacles set related_step_id = null where id = ?", id);
        // Any change through the app drops what was cached before the row was made old.
        assertOk(tool(token, "update_task", Map.of("task", plan.taskCode(), "title", "Changed")));
        assertThat(ids(token, Map.of("filter", "needs_step"))).containsExactly(id);
        assertOk(update(token, id, Map.of("task", plan.taskCode())));
        assertError(tool(token, "undo_change", Map.of("change_id", changeId(token, "update_obstacle"))), "no place");
    }

    /** AC-151-07. */
    @Test
    void solvingFreesTheTaskAndUndoBlocksItAgain() throws Exception {
        User user = register("blocked");
        Plan plan = plan(user);
        String token = connect(user, SCOPES, ALL).access();
        assertOk(tool(token, "run_action", Map.of("kind", "task", "id", plan.taskCode(), "action", "mark_blocked", "inputs",
                Map.of("obstacle_type", "KNOWLEDGE", "reason", "No login"))));
        long id = ids(token, Map.of("parent", plan.taskCode())).get(0);
        JsonNode solved = update(token, id, Map.of("status", "RESOLVED", "root_cause", "Nobody asked for one"));
        assertOk(solved);
        assertThat(result(solved).get("note").asString()).contains(plan.taskCode()).contains("no longer Blocked");
        assertThat(result(solved).get("changed").toString()).contains("status");
        assertThat(taskStatus(user, plan)).isEqualTo("IN_PROGRESS");

        undo(token, "update_obstacle");
        assertThat(taskStatus(user, plan)).isEqualTo("BLOCKED");
        assertThat(api(user, "/api/tasks/" + plan.taskId()).get("blockerReason").asString()).isEqualTo("No login");
        JsonNode open = api(user, "/api/obstacles/" + id);
        assertThat(open.get("status").asString()).isEqualTo("OPEN");
        assertThat(open.get("rootCause").isNull()).isTrue();

        // FR-151-13: a task the person went on with is left alone.
        assertOk(update(token, id, Map.of("status", "RESOLVED", "root_cause", "Nobody asked for one")));
        send(patch("/api/tasks/" + plan.taskId() + "/status"),
                user.token(), Map.of("status", "COMPLETED")).andExpect(status().isOk());
        undo(token, "update_obstacle");
        assertThat(taskStatus(user, plan)).isEqualTo("COMPLETED");

        // FR-151-12: a step is never freed by itself, so the answer says so.
        String evening = api(user, "/api/steps/" + step(user.token(), plan.goalId(), "Study in the evening")).get("code").asString();
        assertOk(tool(token, "run_action", Map.of("kind", "step", "id", evening, "action", "mark_blocked", "inputs",
                Map.of("obstacle_type", "TIME", "reason", "No evenings"))));
        long onStep = ids(token, Map.of("parent", evening)).get(0);
        assertThat(result(update(token, onStep, Map.of("status", "ACCEPTED", "creative_alternatives", "Mornings\nWeekends\nLunch")))
                .get("note").asString()).contains("still Blocked");
    }

    /** AC-151-08: the day asked is stamped by the app and does not hold back the undo. */
    @Test
    void aHelperLinkIsUndone() throws Exception {
        User user = register("links");
        Plan plan = plan(user);
        String token = connect(user, SCOPES, ALL).access();
        long id = add(token, Map.of("step", plan.stepCode(), "title", "No skill", "type", "SKILL"));
        String dara = helper(token, "Dara", "PERSON");
        assertOk(tool(token, "link_helper", Map.of("obstacle_id", id, "helper", dara, "help_status", "ASKED")));
        assertThat(record(token, "obstacle", id).at("/helpers/0/asked_on").asString()).isNotEmpty();
        undo(token, "link_helper");
        assertThat(api(user, "/api/obstacles/" + id).get("helpers").size()).isZero();
        assertOk(tool(token, "link_helper", Map.of("obstacle_id", id, "helper", dara, "note", "Friend")));
        assertOk(tool(token, "link_helper", Map.of("obstacle_id", id, "helper", dara, "unlink", true)));
        undo(token, "link_helper");
        assertThat(api(user, "/api/obstacles/" + id).at("/helpers/0/note").asString()).isEqualTo("Friend");
    }

    // ------------------------------------------------------------------ phase 3

    /** AC-151-09, AC-151-11. */
    @Test
    void someoneIsAskedAndTheAnswerIsWrittenAndTakenBack() throws Exception {
        User user = register("ask");
        Plan plan = plan(user);
        String token = connect(user, SCOPES, ALL).access();
        long id = add(token, Map.of("step", plan.stepCode(), "title", "No skill", "type", "SKILL"));
        assertError(run(token, id, "ask_for_help", Map.of("message_body", "Hello")), "Choose who to ask");
        JsonNode draft = ran(token, id, "ask_for_help", Map.of("person_name", "Dara", "message_body", "Could you show me?"));
        assertThat(draft.at("/email_ready/body").asString()).isEqualTo("Could you show me?");
        assertThat(draft.at("/obstacle/next_step").asString()).isEqualTo("ASK");
        String dara = draft.at("/obstacle/helpers/0/code").asString();
        assertError(run(token, id, "ask_for_help", Map.of("helper", dara, "person_name", "Dara", "message_body", "Hi")), "not both");

        JsonNode sent = ran(token, id, "ask_for_help", Map.of("helper", dara, "message_body", "Could you show me?", "mark_sent", true,
                "follow_up_date", START.toString()));
        assertThat(sent.at("/message/status").asString()).isEqualTo("SENT");
        assertThat(sent.at("/message/follow_up_date").asString()).isEqualTo(START.toString());
        assertThat(sent.at("/obstacle/helpers/0/help_status").asString()).isEqualTo("ASKED");
        assertThat(ids(token, Map.of("filter", "waiting"))).containsExactly(id);

        assertError(run(token, id, "write_answer", Map.of("helper", dara, "answer", "NOT_NOW")), "date");
        JsonNode answered = ran(token, id, "write_answer", Map.of("helper", dara, "answer", "WILL_HELP", "note", "On Friday"));
        assertThat(answered.at("/obstacle/helpers/0/help_status").asString()).isEqualTo("HELPING");
        long message = sent.at("/message/id").asLong();
        assertThat(api(user, "/api/communication-messages/" + message).get("status").asString()).isEqualTo("REPLIED");
        Object before = objectMapper.convertValue(answered.get("before"), Map.class);
        String other = helper(token, "Sok", "PERSON");
        assertError(run(token, id, "undo_answer", Map.of("helper", other, "before", before)), "another obstacle or helper");
        ran(token, id, "undo_answer", Map.of("helper", dara, "before", before));
        assertThat(api(user, "/api/communication-messages/" + message).get("status").asString()).isEqualTo("SENT");
        assertThat(api(user, "/api/obstacles/" + id).at("/helpers/0/helpStatus").asString()).isEqualTo("ASKED");
        // NFR-151-04.
        assertThat(jdbcTemplate.queryForObject("select count(*) from connector_changes where after_values like '%show me%' "
                + "or after_values like '%Friday%'", Integer.class)).isZero();

        User stranger = register("stranger");
        plan(stranger);
        String theirs = connect(stranger, SCOPES, ALL).access();
        assertError(tool(theirs, "get_record", Map.of("kind", "obstacle", "id", String.valueOf(id))), "");
        assertError(update(theirs, id, Map.of("title", "Mine")), "");
        for (String action : List.of("ask_for_help", "release_expectation")) {
            assertError(run(theirs, id, action, "ask_for_help".equals(action) ? Map.of("person_name", "X", "message_body", "Y") : Map.of()), "");
        }
        assertError(run(theirs, id, "undo_answer", Map.of("helper", helper(theirs, "Me", "PERSON"), "before", before)), "");
    }

    /** AC-151-10. */
    @Test
    void anObstacleBecomesAStepAndAHelperGetsATask() throws Exception {
        User user = register("work");
        Plan plan = plan(user);
        String token = connect(user, SCOPES, ALL).access();
        String dara = helper(token, "Dara", "PERSON");
        long id = add(token, Map.of("step", plan.stepCode(), "title", "No statistics", "type", "KNOWLEDGE",
                "helpers", List.of(Map.of("helper", dara))));
        JsonNode task = ran(token, id, "add_action", Map.of("helper", dara, "kind", "TASK", "title", "Call Dara", "date", START.toString()));
        assertThat(task.at("/obstacle/helpers/0/action/title").asString()).isEqualTo("Call Dara");
        assertThat(task.at("/obstacle/helpers/0/help_status").asString()).isEqualTo("ASKED");
        assertError(run(token, id, "add_action", Map.of("helper", dara, "kind", "TASK", "title", "Again")), "date");

        JsonNode made = ran(token, id, "make_step", Map.of("title", "Find a mentor", "target_date", START.toString(), "find_partner", true));
        assertThat(made.at("/step/title").asString()).isEqualTo("Find a mentor");
        assertThat(made.at("/partner/support_type").asString()).isEqualTo("MENTOR");
        assertThat(made.at("/obstacle/step/code").asString()).isEqualTo(made.at("/step/code").asString());
        assertThat(made.at("/obstacle/status").asString()).isEqualTo("IN_PROGRESS");
    }

    // ------------------------------------------------------------------ phase 4

    @Test
    void thePromptAndInstructionsLeadThroughAnObstacle() throws Exception {
        User user = register("prompt");
        String token = connect(user, SCOPES, ALL).access();
        JsonNode prompt = rpc(token, "prompts/get", Map.of("name", "clear_obstacle", "arguments", Map.of("obstacle", "No time")));
        assertThat(prompt.toString()).contains("No time").contains("ask_for_help").contains("Ask me before every change");
        assertThat(rpc(token, "initialize", Map.of("protocolVersion", "2025-06-18")).toString()).contains("Obstacles have an id");
    }

    private long add(String token, Map<String, Object> fields) throws Exception {
        JsonNode answer = tool(token, "add_obstacle", fields);
        assertOk(answer);
        return result(answer).at("/added/id").asLong();
    }

    private String helper(String token, String name, String kind) throws Exception {
        JsonNode answer = tool(token, "add_helper", Map.of("name", name, "category", "KNOWLEDGE", "kind", kind));
        assertOk(answer);
        return result(answer).at("/added/code").asString();
    }

    private JsonNode update(String token, long id, Map<String, Object> fields) throws Exception {
        Map<String, Object> arguments = new LinkedHashMap<>(fields);
        arguments.put("obstacle_id", id);
        return tool(token, "update_obstacle", arguments);
    }

    private JsonNode list(String token, Map<String, Object> fields) throws Exception {
        Map<String, Object> arguments = new LinkedHashMap<>(fields);
        arguments.put("kind", "obstacle");
        return tool(token, "list_records", arguments);
    }

    private List<Long> ids(String token, Map<String, Object> fields) throws Exception {
        JsonNode answer = list(token, fields);
        assertOk(answer);
        List<Long> ids = new ArrayList<>();
        result(answer).get("records").forEach(row -> ids.add(row.get("id").asLong()));
        return ids;
    }

    private void undo(String token, String tool) throws Exception {
        assertOk(tool(token, "undo_change", Map.of("change_id", changeId(token, tool))));
    }

    private String taskStatus(User user, Plan plan) throws Exception {
        return api(user, "/api/tasks/" + plan.taskId()).get("status").asString();
    }

    private JsonNode run(String token, long id, String action, Map<String, Object> inputs) throws Exception {
        return run(token, "obstacle", id, action, inputs);
    }

    private JsonNode ran(String token, long id, String action, Map<String, Object> inputs) throws Exception {
        return ran(token, "obstacle", id, action, inputs);
    }

    private JsonNode record(String token, String kind, long id) throws Exception {
        JsonNode answer = tool(token, "get_record", Map.of("kind", kind, "id", String.valueOf(id)));
        assertOk(answer);
        return result(answer);
    }

    private JsonNode run(String token, String kind, Long id, String action, Map<String, Object> inputs) throws Exception {
        Map<String, Object> arguments = new LinkedHashMap<>(Map.of("kind", kind, "action", action, "inputs", inputs));
        if (id != null) {
            arguments.put("id", String.valueOf(id));
        }
        return tool(token, "run_action", arguments);
    }

    private JsonNode ran(String token, String kind, Long id, String action, Map<String, Object> inputs) throws Exception {
        JsonNode answer = run(token, kind, id, action, inputs);
        assertOk(answer);
        return result(answer).get("result");
    }

    private long changeId(String token, String tool) throws Exception {
        for (JsonNode change : result(tool(token, "list_my_changes", Map.of())).get("changes")) {
            if (tool.equals(change.get("tool").asString()) && !change.has("undone")) {
                return change.get("change_id").asLong();
            }
        }
        throw new AssertionError("No change by " + tool);
    }

    // ------------------------------------------------------------------ helpers

    private record User(String token, String email) {
    }

    private record Tokens(String access, String scope) {
    }

    private record Plan(long dreamId, String dreamCode, long goalId, String goalCode, long stepId, String stepCode,
                        long taskId, String taskCode) {
    }

    private Plan plan(User user) throws Exception {
        long dreamId = dream(user.token(), "Lead a backend team");
        long goalId = goal(user.token(), dreamId);
        long stepId = step(user.token(), goalId, "Search literature");
        long taskId = task(user.token(), stepId, "Search Google Scholar", START.plusDays(5));
        return new Plan(dreamId, api(user, "/api/dreams/" + dreamId).get("code").asString(), goalId,
                api(user, "/api/goals/" + goalId).get("code").asString(), stepId, api(user, "/api/steps/" + stepId).get("code").asString(),
                taskId, api(user, "/api/tasks/" + taskId).get("code").asString());
    }

    private JsonNode api(User user, String path) throws Exception {
        return objectMapper.readTree(mockMvc.perform(get(path).header("Authorization", "Bearer " + user.token()))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
    }

    private Tokens connect(User user, List<String> chosen, String requested) throws Exception {
        String clientBody = mockMvc.perform(post("/oauth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("redirect_uris", List.of(REDIRECT), "client_name", "Claude",
                                "grant_types", List.of("authorization_code", "refresh_token")))))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        JsonNode client = objectMapper.readTree(clientBody);
        String clientId = client.get("client_id").asString();
        String secret = client.get("client_secret").asString();
        URI consent = URI.create(mockMvc.perform(get("/oauth/authorize")
                        .param("response_type", "code").param("client_id", clientId).param("redirect_uri", REDIRECT)
                        .param("scope", requested).param("state", "xyz").param("code_challenge", challenge())
                        .param("code_challenge_method", "S256").param("resource", "http://localhost:8080/mcp"))
                .andExpect(status().isFound()).andReturn().getResponse().getHeader("Location"));
        String key = query(consent).get("request");
        String approved = mockMvc.perform(post("/api/v1/connector/requests/" + key + "/approve")
                        .header("Authorization", "Bearer " + user.token())
                        .contentType(MediaType.APPLICATION_JSON).content(json(Map.of("scopes", chosen))))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        String code = query(URI.create(objectMapper.readTree(approved).get("redirectUrl").asString())).get("code");
        String tokens = mockMvc.perform(post("/oauth/token").contentType(MediaType.APPLICATION_FORM_URLENCODED)
                        .header("Authorization", "Basic " + Base64.getEncoder().encodeToString(
                                (clientId + ":" + secret).getBytes(StandardCharsets.UTF_8)))
                        .param("grant_type", "authorization_code").param("code", code)
                        .param("redirect_uri", REDIRECT).param("code_verifier", VERIFIER))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        JsonNode node = objectMapper.readTree(tokens);
        return new Tokens(node.get("access_token").asString(), node.get("scope").asString());
    }

    private JsonNode rpc(String accessToken, String method, Map<String, Object> params) throws Exception {
        Map<String, Object> message = new LinkedHashMap<>();
        message.put("jsonrpc", "2.0");
        message.put("id", 1);
        message.put("method", method);
        message.put("params", params);
        String body = mockMvc.perform(post("/mcp").header("Authorization", "Bearer " + accessToken)
                        .contentType(MediaType.APPLICATION_JSON).accept(MediaType.APPLICATION_JSON, MediaType.TEXT_EVENT_STREAM)
                        .content(json(message)))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(body);
    }

    private JsonNode tool(String accessToken, String name, Map<String, Object> arguments) throws Exception {
        return rpc(accessToken, "tools/call", Map.of("name", name, "arguments", arguments));
    }

    private static String text(JsonNode response) {
        return response.at("/result/content/0/text").asString();
    }

    private JsonNode result(JsonNode response) throws Exception {
        return objectMapper.readTree(text(response));
    }

    private static void assertOk(JsonNode response) {
        assertThat(response.at("/result/isError").asBoolean()).as(text(response)).isFalse();
    }

    private static void assertError(JsonNode response, String contains) {
        assertThat(response.at("/result/isError").asBoolean()).as(text(response)).isTrue();
        assertThat(text(response)).contains(contains);
    }

    private static Map<String, String> query(URI uri) {
        Map<String, String> values = new HashMap<>();
        for (String pair : uri.getRawQuery().split("&")) {
            int equals = pair.indexOf('=');
            values.put(URLDecoder.decode(pair.substring(0, equals), StandardCharsets.UTF_8),
                    URLDecoder.decode(pair.substring(equals + 1), StandardCharsets.UTF_8));
        }
        return values;
    }

    private static String challenge() throws Exception {
        byte[] digest = MessageDigest.getInstance("SHA-256").digest(VERIFIER.getBytes(StandardCharsets.US_ASCII));
        return Base64.getUrlEncoder().withoutPadding().encodeToString(digest);
    }

    private long dream(String token, String title) throws Exception {
        long areaId = idOf(send(post("/api/vision-areas"), token, Map.of("name", "Life", "priority", "HIGH", "status", "ACTIVE")));
        return idOf(send(post("/api/dreams"), token, Map.of("visionAreaId", areaId, "title", title, "dreamType", "LONG_TERM",
                "priority", "MEDIUM", "status", "IDEA", "moonshot", false, "scheduleMode", "BOTTOM_UP")));
    }

    private long goal(String token, long dreamId) throws Exception {
        return idOf(send(post("/api/goals"), token, Map.of("dreamId", dreamId, "title", "A goal", "priority", "MEDIUM",
                "status", "NOT_STARTED", "moonshot", false, "scheduleMode", "BOTTOM_UP")));
    }

    private long step(String token, long goalId, String title) throws Exception {
        return idOf(send(post("/api/steps"), token, Map.of("goalId", goalId, "title", title, "owner", "Me", "sequenceNumber", 1,
                "complex", false, "priority", "MEDIUM", "status", "NOT_STARTED")));
    }

    private long task(String token, long stepId, String title, LocalDate due) throws Exception {
        return idOf(send(post("/api/tasks"), token, Map.of("stepId", stepId, "title", title, "owner", "Me", "priority", "MEDIUM",
                "dueDate", due.toString(), "status", "NOT_STARTED", "progressPercent", 0)));
    }

    private ResultActions send(MockHttpServletRequestBuilder request, String token, Object body) throws Exception {
        return mockMvc.perform(request.header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON).content(json(body)));
    }

    private long idOf(ResultActions result) throws Exception {
        String content = result.andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(content).get("id").asLong();
    }

    private String json(Object value) throws Exception {
        return objectMapper.writeValueAsString(value);
    }

    private User register(String prefix) throws Exception {
        String email = prefix + "-" + System.nanoTime() + "@example.com";
        String content = mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("fullName", "V74 Test User", "email", email, "password", PASSWORD))))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return new User(objectMapper.readTree(content).get("token").asString(), email);
    }
}
