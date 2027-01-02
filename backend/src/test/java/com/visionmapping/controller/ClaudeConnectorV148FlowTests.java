package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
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
 * V148 (BRD V148): Claude works with the whole Plan checklist. It reads what is
 * next and how to do it (phase 1), sets and takes back what belongs to the
 * checklist (phase 2), finishes the Strengths row and sees the early warnings
 * (phase 3), and gives the plan as a PDF (phase 4). Still 59 tools.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ClaudeConnectorV148FlowTests {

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

    /** AC-148-01: from a new dream to "Core plan ready" by following next and how. */
    @Test
    void theChecklistLeadsToAReadyCorePlan() throws Exception {
        User user = register("ready");
        long dreamId = dream(user.token(), "Own a home");
        String dream = api(user, "/api/dreams/" + dreamId).get("code").asString();
        String token = connect(user, SCOPES, ALL).access();

        JsonNode first = checklist(token, dream);
        assertThat(first.get("code").asString()).isEqualTo(dream);
        assertThat(first.at("/next/row").asString()).isEqualTo("STATEMENT");
        assertThat(first.at("/next/how").asString()).contains("update_dream").contains(dream);
        first.get("stages").forEach(row -> assertThat(row.path("how").asString("")).as(row.toString()).isNotEmpty());
        assertOk(tool(token, "update_dream", Map.of("dream", dream, "why_important", "A safe place for my family",
                "success_definition", "We hold the keys")));
        assertThat(checklist(token, dream).at("/next/row").asString()).isEqualTo("GOALS");
        String goal = result(tool(token, "add_goal", Map.of("dream", dream, "title", "Save the deposit"))).at("/added/code").asString();
        JsonNode steps = checklist(token, dream);
        assertThat(steps.at("/next/row").asString()).isEqualTo("STEPS");
        assertThat(row(steps, "STEPS").at("/missing/0/code").asString()).isEqualTo(goal);
        String step = result(tool(token, "add_step", Map.of("goal", goal, "steps", List.of(Map.of("title", "Open an account")))))
                .at("/added/0/code").asString();
        JsonNode dates = checklist(token, dream);
        assertThat(dates.at("/next/row").asString()).isEqualTo("DATES");
        assertThat(row(dates, "DATES").at("/missing/0/code").asString()).isEqualTo(step);
        assertThat(row(dates, "DATES").at("/missing/0/goal").asString()).isEqualTo(goal);
        assertOk(tool(token, "update_step", Map.of("step", step, "target_date", START.toString())));
        String later = result(tool(token, "add_task", Map.of("step", step, "title", "Sign", "due_date", START.plusDays(2).toString())))
                .at("/added/code").asString();
        String sooner = result(tool(token, "add_task", Map.of("step", step, "title", "Compare banks", "due_date", START.toString())))
                .at("/added/code").asString();
        JsonNode ready = checklist(token, dream);
        assertThat(ready.get("plan_ready").asBoolean()).isTrue();
        assertThat(ready.path("next").isNull()).isTrue();
        assertThat(ready.at("/first_task/code").asString()).isEqualTo(sooner).isNotEqualTo(later);
        assertOk(tool(token, "add_to_today", Map.of("items", List.of(sooner))));
    }

    /** AC-148-02, FR-148-01. */
    @Test
    void everyMissingStepIsNamedAndTheDreamThatNeedsWorkComesFirst() throws Exception {
        User user = register("missing");
        Plan plan = plan(user);
        String token = connect(user, SCOPES, ALL).access();
        List<Map<String, Object>> more = new ArrayList<>();
        for (int i = 1; i <= 11; i++) {
            more.add(Map.of("title", "Step " + i));
        }
        assertOk(tool(token, "add_step", Map.of("goal", plan.goalCode(), "steps", more)));
        JsonNode dates = row(checklist(token, plan.dreamCode()), "DATES");
        assertThat(dates.get("missing").size()).isEqualTo(12);
        assertThat(dates.has("and_more")).isFalse();
        assertThat(api(user, "/api/plan-status/" + plan.dreamId()).get("stages").findValues("missing").get(5).size()).isEqualTo(10);

        long done = dream(user.token(), "Finished plan");
        String doneCode = api(user, "/api/dreams/" + done).get("code").asString();
        assertOk(tool(token, "update_dream", Map.of("dream", doneCode, "why_important", "It matters", "success_definition", "It is there")));
        String goal = result(tool(token, "add_goal", Map.of("dream", doneCode, "title", "One goal"))).at("/added/code").asString();
        assertOk(tool(token, "add_step", Map.of("goal", goal, "steps", List.of(Map.of("title", "One step", "target_date", START.toString())))));
        JsonNode all = result(tool(token, "list_records", Map.of("kind", "plan_status"))).get("records");
        assertThat(all.size()).isEqualTo(2);
        assertThat(all.at("/0/code").asString()).isEqualTo(plan.dreamCode());
        assertThat(all.at("/0/next_row").asString()).isEqualTo("STATEMENT");
        assertThat(all.at("/1/plan_ready").asBoolean()).isTrue();
        assertThat(text(tool(token, "get_insight", Map.of("view", "plan_status")))).contains(plan.dreamCode()).contains("STATEMENT");
    }

    /** FR-148-06: the draft is named, never what is in it. */
    @Test
    void anUnfinishedDraftIsMentionedWithoutItsContent() throws Exception {
        User user = register("draft");
        Plan plan = plan(user);
        String token = connect(user, SCOPES, ALL).access();
        assertThat(checklist(token, plan.dreamCode()).path("draft").isNull()).isTrue();
        send(put("/api/ai/plan/drafts/" + plan.dreamId()), user.token(), Map.of("stage", "GOALS", "content",
                Map.of("goals", List.of(Map.of("key", "g1", "title", "Secret draft goal"))))).andExpect(status().isOk());
        JsonNode draft = checklist(token, plan.dreamCode());
        assertThat(draft.at("/draft/new_items").asInt()).isEqualTo(1);
        assertThat(draft.at("/draft/kept_until").asString()).isNotEmpty();
        assertThat(draft.toString()).doesNotContain("Secret draft goal");
    }

    // ------------------------------------------------------------------ phase 2

    /** AC-148-03, AC-148-04. */
    @Test
    void nothingNeededIsSetChangedRefusedAndUndone() throws Exception {
        User user = register("nothing");
        Plan plan = plan(user);
        String dream = plan.dreamCode();
        String token = connect(user, SCOPES, ALL).access();

        JsonNode set = mark(token, dream, Map.of("people_nothing_needed", true, "people_note", "I can do this alone"));
        assertOk(set);
        assertThat(result(set).get("changed").toString()).contains("people_note").doesNotContain("resources");
        assertThat(row(checklist(token, dream), "PEOPLE").get("state").asString()).isEqualTo("NOTHING_NEEDED");
        assertOk(mark(token, dream, Map.of("people_note", "My sister helps")));
        assertOk(tool(token, "undo_change", Map.of("change_id", changeId(token, "update_record"))));
        assertThat(checklist(token, dream).get("people_note").asString()).isEqualTo("I can do this alone");
        assertOk(mark(token, dream, Map.of("people_nothing_needed", false)));
        assertThat(checklist(token, dream).get("people_nothing_needed").asBoolean()).isFalse();
        assertOk(tool(token, "undo_change", Map.of("change_id", changeId(token, "update_record"))));
        assertThat(checklist(token, dream).get("people_note").asString()).isEqualTo("I can do this alone");
        assertOk(tool(token, "undo_change", Map.of("change_id", changeId(token, "update_record"))));
        assertThat(row(checklist(token, dream), "PEOPLE").get("state").asString()).isEqualTo("TODO");

        assertError(mark(token, dream, Map.of("resources_note", "Nothing")), "resources_nothing_needed true");
        assertError(mark(token, dream, Map.of("steps_nothing_needed", true)), "steps_nothing_needed");
        assertError(run(token, "plan_status", dream, "nothing_needed", Map.of("row", "STEPS")), "RESOURCES or PEOPLE");
        assertError(run(token, "plan_status", dream, "clear_nothing_needed", Map.of("row", "STEPS")), "RESOURCES or PEOPLE");
        assertError(run(token, "plan_status", dream, "clear_nothing_needed", Map.of("row", "PEOPLE")), "not marked");
        ran(token, "plan_status", dream, "nothing_needed", Map.of("row", "RESOURCES", "note", "All here"));
        assertThat(checklist(token, dream).get("resources_note").asString()).isEqualTo("All here");
        ran(token, "plan_status", dream, "clear_nothing_needed", Map.of("row", "RESOURCES"));

        // A real record: the row is done, and nothing needed has no place there.
        assertOk(tool(token, "add_partner", Map.of("name", "Dara", "support_type", "MENTOR", "related", dream)));
        assertThat(row(checklist(token, dream), "PEOPLE").get("state").asString()).isEqualTo("DONE");
        assertError(mark(token, dream, Map.of("people_nothing_needed", true)), "already done");
        assertError(run(token, "plan_status", dream, "nothing_needed", Map.of("row", "PEOPLE")), "already done");
    }

    /** AC-148-05, FR-148-14. */
    @Test
    void aMilestoneIsChangedUndoneArchivedAndRestored() throws Exception {
        User user = register("milestone");
        Plan plan = plan(user);
        String token = connect(user, SCOPES, ALL).access();
        String id = find(result(tool(token, "add_record", Map.of("kind", "milestone", "parent", plan.dreamCode(),
                "fields", Map.of("title", "First draft", "achieved_on", "2026-12-01")))), "id");
        assertOk(tool(token, "update_record", Map.of("kind", "milestone", "id", id, "fields", Map.of("achieved_on", "2026-12-05", "note", "At last"))));
        JsonNode changed = record(token, "milestone", id);
        assertThat(changed.get("achieved_on").asString()).isEqualTo("2026-12-05");
        assertThat(changed.get("title").asString()).isEqualTo("First draft");
        assertOk(tool(token, "undo_change", Map.of("change_id", changeId(token, "update_record"))));
        JsonNode back = record(token, "milestone", id);
        assertThat(back.get("achieved_on").asString()).isEqualTo("2026-12-01");
        assertThat(back.path("note").asString("")).isEmpty();

        assertOk(tool(token, "archive_item", Map.of("record_kind", "milestone", "id", Long.parseLong(id))));
        assertThat(text(tool(token, "list_records", Map.of("kind", "milestone")))).doesNotContain("First draft");
        assertThat(text(tool(token, "list_records", Map.of("kind", "milestone", "parent", plan.dreamCode(), "include_archived", true))))
                .contains("First draft");
        assertError(tool(token, "update_record", Map.of("kind", "milestone", "id", id, "fields", Map.of("title", "Other"))), "Restore this milestone");
        assertOk(tool(token, "restore_item", Map.of("record_kind", "milestone", "id", Long.parseLong(id))));
        assertThat(text(tool(token, "list_records", Map.of("kind", "milestone")))).contains("First draft");

        assertOk(tool(token, "update_task", Map.of("task", plan.taskCode(), "status", "COMPLETED")));
        assertOk(tool(token, "update_step", Map.of("step", plan.stepCode(), "status", "COMPLETED")));
        assertOk(tool(token, "update_goal", Map.of("goal", plan.goalCode(), "status", "COMPLETED")));
        assertThat(checklist(token, plan.dreamCode()).at("/reached_goals/0/is_milestone").asBoolean(true)).isFalse();
        assertOk(tool(token, "add_record", Map.of("kind", "milestone", "parent", plan.dreamCode(),
                "fields", Map.of("title", "a goal", "achieved_on", LocalDate.now().toString()))));
        assertThat(checklist(token, plan.dreamCode()).at("/reached_goals/0/is_milestone").asBoolean(false)).isTrue();
    }

    // ------------------------------------------------------------------ phase 3

    /** AC-148-06, AC-148-07. */
    @Test
    void theStrengthsRowIsFinishedByCoveringTheGap() throws Exception {
        User user = register("strengths");
        Plan plan = plan(user);
        String dream = plan.dreamCode();
        String token = connect(user, SCOPES, ALL).access();
        item(token, dream, "STRENGTH", "I write clearly", "Two reports");
        String gap = item(token, dream, "WEAKNESS", "Statistics for reports", "");
        JsonNode open = row(checklist(token, dream), "STRENGTHS").at("/missing/0");
        assertThat(open.get("id").asString()).isEqualTo(gap);
        assertThat(open.get("needs").size()).isEqualTo(2);
        assertOk(tool(token, "update_record", Map.of("kind", "self_assessment", "id", gap, "fields", Map.of("evidence", "Failed the test"))));
        assertError(run(token, "self_assessment", gap, "cover", Map.of("method", "LEARN")), "goal and a date");
        ran(token, "self_assessment", gap, "cover", Map.of("method", "LEARN", "goal", plan.goalCode(), "target_date", START.toString()));
        assertThat(row(checklist(token, dream), "STRENGTHS").get("state").asString()).isEqualTo("DONE");
        assertThat(api(user, "/api/steps").toString()).contains("Learn: Statistics");

        // Without the archive permission, what the cover made stays.
        String noArchive = connect(user, List.of("plan.read", "plan.write"), ALL).access();
        assertError(run(noArchive, "self_assessment", gap, "remove_cover", Map.of("archive_linked", true)), "may not archive");
        assertError(run(noArchive, "self_assessment", gap, "move_to_inner_blocker", Map.of("blocker", "Fear", "practice", "Try")), "may not archive");
        assertThat(row(checklist(token, dream), "STRENGTHS").get("state").asString()).isEqualTo("DONE");
        assertThat(ran(token, "self_assessment", gap, "remove_cover", Map.of("archive_linked", true)).get("linked_record_taken_away").asBoolean())
                .isTrue();
        assertThat(api(user, "/api/steps").toString()).doesNotContain("Learn: Statistics");

        String partner = result(tool(token, "add_partner", Map.of("name", "Dara", "strength", "Statistics and reports", "support_type", "MENTOR")))
                .at("/added/code").asString();
        assertThat(text(tool(token, "get_record", Map.of("kind", "self_assessment", "id", gap, "view", "helper_matches")))).contains("Dara");
        ran(token, "self_assessment", gap, "cover", Map.of("method", "PARTNER", "partner", partner));
        ran(token, "self_assessment", gap, "set_top_gap", Map.of("top_gap", true));
        ran(token, "self_assessment", gap, "set_next_action", Map.of("task", plan.taskCode()));
        JsonNode saved = record(token, "self_assessment", gap);
        assertThat(saved.get("top_gap").asBoolean()).isTrue();
        assertThat(saved.at("/next_action/taskId").asLong()).isEqualTo(plan.taskId());
        assertError(run(token, "self_assessment", gap, "move_to_inner_blocker", Map.of("blocker", "Fear", "practice", "Try")), "2-minute check");
        ran(token, "self_assessment", gap, "remove_cover", Map.of());
        ran(token, "strengths", dream, "set_about_work", Map.of("about_work", true));
        assertThat(api(user, "/api/strengths-profiles/" + plan.dreamId()).get("aboutWork").asBoolean()).isTrue();
    }

    /** AC-148-08, BR-148-03: a shortage of money is never named, not even that there is one. */
    @Test
    void warningsAreReadHiddenAndNeverAboutMoney() throws Exception {
        User user = register("warnings");
        Plan plan = plan(user);
        String dream = plan.dreamCode();
        String token = connect(user, SCOPES, ALL).access();
        assertOk(tool(token, "add_obstacle", Map.of("step", plan.stepCode(), "title", "No access", "type", "KNOWLEDGE")));
        assertOk(tool(token, "update_step", Map.of("step", plan.stepCode(), "target_date", START.plusDays(5).toString())));
        send(put("/api/dreams/" + plan.dreamId() + "/money"), user.token(), Map.of("currency", "USD", "moneyLeft", 1)).andExpect(status().isOk());
        send(put("/api/steps/" + plan.stepId() + "/cost"), user.token(), Map.of("estimatedCost", 987)).andExpect(status().isOk());
        // The app warns about the money, so there is something that must not get out.
        assertThat(api(user, "/api/dreams/" + plan.dreamId() + "/early-warnings").toString()).contains("MONEY_SHORT");
        JsonNode warnings = warnings(token, dream);
        assertThat(warnings.at("/warnings/0/warning").asString()).isEqualTo("NO_HELPER");
        assertThat(warnings.at("/warnings/0/items/0/title").asString()).isEqualTo("No access");
        assertThat(warnings.at("/warnings/0/hidden").asBoolean()).isFalse();
        ran(token, "plan_status", dream, "hide_warning", Map.of("warning", "NO_HELPER"));
        assertThat(warnings(token, dream).at("/warnings/0/hidden").asBoolean()).isTrue();
        assertThat(ran(token, "plan_status", dream, "show_warning", Map.of("warning", "NO_HELPER")).at("/warnings/0/hidden").asBoolean()).isFalse();
        for (String answer : List.of(warnings.toString(), checklist(token, dream).toString())) {
            assertThat(answer).doesNotContain("MONEY_SHORT").doesNotContain("COSTS_MISSING").doesNotContain("987");
        }
        assertError(run(token, "plan_status", dream, "hide_warning", Map.of("warning", "MONEY_SHORT")), "no such warning");
    }

    // ------------------------------------------------------------------ phase 4

    /** AC-148-09, AC-148-10, FR-148-24. */
    @Test
    void thePlanPdfThePromptAndAnotherPerson() throws Exception {
        User user = register("owner");
        Plan plan = plan(user);
        String token = connect(user, SCOPES, ALL).access();
        JsonNode file = result(tool(token, "export_file", Map.of("what", "plan", "dream", plan.dreamCode())));
        assertThat(file.get("file_name").asString()).contains(plan.dreamCode()).endsWith(".pdf");
        String path = URI.create(file.get("download_url").asString()).getPath();
        byte[] pdf = mockMvc.perform(get(path)).andExpect(status().isOk()).andReturn().getResponse().getContentAsByteArray();
        assertThat(new String(pdf, 0, 4, StandardCharsets.US_ASCII)).isEqualTo("%PDF");
        assertThat(mockMvc.perform(get(path)).andReturn().getResponse().getStatus()).isGreaterThanOrEqualTo(400);
        assertError(tool(token, "export_file", Map.of("what", "plan")), "dream");
        assertThat(rpc(token, "prompts/get", Map.of("name", "finish_plan_checklist", "arguments", Map.of("dream", plan.dreamCode()))).toString())
                .contains(plan.dreamCode()).contains("Ask me before every change");

        String milestone = find(result(tool(token, "add_record", Map.of("kind", "milestone", "parent", plan.dreamCode(),
                "fields", Map.of("title", "Mine", "achieved_on", "2026-12-01")))), "id");
        String gap = item(token, plan.dreamCode(), "WEAKNESS", "Statistics", "A test");
        String id = String.valueOf(plan.dreamId());
        String other = connect(register("other"), SCOPES, ALL).access();
        assertError(tool(other, "get_record", Map.of("kind", "plan_status", "id", id)), "not found");
        assertError(mark(other, id, Map.of("people_nothing_needed", true)), "not found");
        assertError(tool(other, "get_record", Map.of("kind", "plan_status", "id", id, "view", "warnings")), "not found");
        assertError(tool(other, "export_file", Map.of("what", "plan", "dream", id)), "not found");
        assertError(tool(other, "update_record", Map.of("kind", "milestone", "id", milestone, "fields", Map.of("title", "Theirs"))), "not found");
        assertError(run(other, "self_assessment", gap, "cover", Map.of("method", "ACCEPT", "note", "No")), "not found");
    }

    // ------------------------------------------------------------------ calls

    private JsonNode checklist(String token, String dream) throws Exception {
        return record(token, "plan_status", dream);
    }

    private static JsonNode row(JsonNode checklist, String key) {
        for (JsonNode row : checklist.get("stages")) {
            if (key.equals(row.get("key").asString())) {
                return row;
            }
        }
        throw new AssertionError("No row " + key);
    }

    private JsonNode warnings(String token, String dream) throws Exception {
        JsonNode answer = tool(token, "get_record", Map.of("kind", "plan_status", "id", dream, "view", "warnings"));
        assertOk(answer);
        return result(answer).get("value");
    }

    private JsonNode mark(String token, String dream, Map<String, Object> fields) throws Exception {
        return tool(token, "update_record", Map.of("kind", "plan_status", "id", dream, "fields", fields));
    }

    private String item(String token, String dream, String kind, String description, String evidence) throws Exception {
        JsonNode added = tool(token, "add_record", Map.of("kind", "self_assessment", "parent", dream,
                "fields", Map.of("kind", kind, "description", description, "evidence", evidence)));
        assertOk(added);
        return result(added).at("/added/id").asString();
    }

    private JsonNode record(String token, String kind, String id) throws Exception {
        JsonNode answer = tool(token, "get_record", Map.of("kind", kind, "id", id));
        assertOk(answer);
        return result(answer);
    }

    private JsonNode run(String token, String kind, String id, String action, Map<String, Object> inputs) throws Exception {
        Map<String, Object> arguments = new LinkedHashMap<>(Map.of("kind", kind, "action", action, "inputs", inputs));
        if (id != null) {
            arguments.put("id", id);
        }
        return tool(token, "run_action", arguments);
    }

    private JsonNode ran(String token, String kind, String id, String action, Map<String, Object> inputs) throws Exception {
        JsonNode answer = run(token, kind, id, action, inputs);
        assertOk(answer);
        return result(answer).get("result");
    }

    private static String find(JsonNode answer, String field) {
        JsonNode found = answer.findValue(field);
        assertThat(found).as(answer.toString()).isNotNull();
        return found.asString();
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
                        .content(json(Map.of("fullName", "V148 Test User", "email", email, "password", PASSWORD))))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return new User(objectMapper.readTree(content).get("token").asString(), email);
    }
}
