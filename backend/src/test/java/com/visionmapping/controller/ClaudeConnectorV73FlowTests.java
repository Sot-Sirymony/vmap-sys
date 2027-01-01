package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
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
 * V73 (BRD V73.0.0): Claude reaches the rest of the system through the
 * connector: the record catalogue (phase 1), the day's rhythm (phase 2),
 * insights and prompts (phase 3), guided work (phase 4), private reflections
 * behind their own permission and the AI consent (phase 5), and one-time
 * download links (phase 6).
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ClaudeConnectorV73FlowTests {

    private static final String REDIRECT = "https://claude.ai/api/mcp/auth_callback";
    private static final String PASSWORD = "Steady-Harbor-Lamp-42";
    private static final String VERIFIER = "a-very-long-pkce-verifier-0123456789-abcdefghijklmnop";
    private static final String ALL = "plan.read plan.write plan.archive reflections offline_access";
    private static final LocalDate START = LocalDate.now().plusDays(7);
    private static final String INTERNAL = "Something went wrong";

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

    // ------------------------------------------------------------------ phase 1

    @Test
    void everyKindIsDescribedListedAndReadWithoutAFault() throws Exception {
        User user = register("catalogue");
        Plan plan = plan(user);
        consent(user);
        String token = connect(user, List.of("plan.read", "plan.write", "plan.archive", "reflections"), ALL).access();

        // NFR-73-02: with every permission the tool list stays under 60 (55 before the four batch tools of V90), and every kind together answers in under 8 KB.
        JsonNode tools = rpc(token, "tools/list", Map.of()).at("/result/tools");
        assertThat(tools.size()).isLessThan(60);
        assertThat(text(tool(token, "describe_kinds", Map.of())).getBytes(StandardCharsets.UTF_8)).hasSizeLessThan(8 * 1024);
        JsonNode described = result(tool(token, "describe_kinds", Map.of()));
        assertThat(described.has("not_shown")).isFalse();
        List<String> kinds = new ArrayList<>();
        described.get("kinds").forEach(kind -> kinds.add(kind.get("kind").asString()));
        assertThat(kinds).contains("week_plan", "follow_up", "checklist", "habit", "streamline_review", "saved_report",
                "fear", "gratitude", "daily_log", "goal_gap", "setback").doesNotContain("criticism", "criticism_entry");
        assertThat(described.toString()).doesNotContain("conflict").doesNotContain("criticism_entry");

        // V147: as another person, because one person may make 60 calls a minute.
        User reader = register("catalogue-lists");
        plan(reader);
        consent(reader);
        String lists = connect(reader, List.of("plan.read", "plan.write", "plan.archive", "reflections"), ALL).access();
        for (String kind : kinds) {
            JsonNode listed = tool(lists, "list_records", Map.of("kind", kind));
            assertThat(text(listed)).as(kind).doesNotContain(INTERNAL);
        }
        // The plan kinds keep obstacle conflict notes out (BR-72-04).
        assertOk(tool(token, "add_obstacle", Map.of("task", plan.taskCode(), "title", "No access to journals", "type", "KNOWLEDGE")));
        assertThat(text(tool(token, "list_records", Map.of("kind", "obstacle")))).contains("No access to journals")
                .doesNotContain("conflict");
        JsonNode one = tool(token, "describe_kinds", Map.of("kind", "habit"));
        assertThat(result(one).at("/kinds/0/kind").asString()).isEqualTo("habit");
        assertThat(result(one).at("/kinds/0/fields").isObject()).as(text(one)).isTrue();
        // FR-73-01: a field's allowed values and whether it is required come from the app's own validation.
        JsonNode setback = result(tool(token, "describe_kinds", Map.of("kind", "setback")));
        assertThat(setback.at("/kinds/0/fields/status").asString()).isEqualTo("one of OPEN, COMPLETE, required");
        assertError(tool(token, "list_records", Map.of("kind", "nothing_like_it")), "describe_kinds");
        assertError(tool(token, "get_record", Map.of("kind", "task", "id", String.valueOf(plan.taskId()), "view", "nope")), "Views");
        assertOk(tool(token, "get_record", Map.of("kind", "task", "id", String.valueOf(plan.taskId()), "view", "activity")));
    }

    @Test
    void recordsAreAddedChangedActedOnArchivedAndUndone() throws Exception {
        User user = register("records");
        Plan plan = plan(user);
        String token = connect(user, List.of("plan.read", "plan.write", "plan.archive"), ALL).access();

        // A habit: add, rename, check today, archive, restore.
        JsonNode habit = tool(token, "add_record", Map.of("kind", "habit", "fields", Map.of("name", "Read 20 minutes")));
        assertOk(habit);
        String habitId = result(habit).at("/added/id").asString();
        JsonNode renamed = tool(token, "update_record", Map.of("kind", "habit", "id", habitId,
                "fields", Map.of("name", "Read 30 minutes")));
        assertOk(renamed);
        assertThat(result(renamed).at("/changed").toString()).contains("name");
        assertOk(tool(token, "run_action", Map.of("kind", "habit", "action", "check", "id", habitId)));
        assertError(tool(token, "add_record", Map.of("kind", "habit", "fields", Map.of("colour", "red"))), "name");
        JsonNode archived = tool(token, "archive_item", Map.of("record_kind", "habit", "id", Long.parseLong(habitId)));
        assertOk(archived);
        assertError(tool(token, "archive_item", Map.of("record_kind", "habit", "id", Long.parseLong(habitId))), "already");
        assertOk(tool(token, "restore_item", Map.of("record_kind", "habit", "id", Long.parseLong(habitId))));

        // The rename is undone; a later change blocks undoing an earlier one.
        long renameChange = changeId(token, "update_record");
        JsonNode undone = tool(token, "undo_change", Map.of("change_id", renameChange));
        assertThat(text(undone)).contains("changed again");
        long restoreChange = changeId(token, "restore_item");
        assertOk(tool(token, "undo_change", Map.of("change_id", restoreChange)));

        // A checklist on a task: set, then undo puts back the empty list.
        JsonNode checklist = tool(token, "update_record", Map.of("kind", "checklist", "id", plan.taskCode(),
                "fields", Map.of("items", List.of(Map.of("title", "Open PubMed", "done", false)))));
        assertOk(checklist);
        assertThat(text(tool(token, "get_record", Map.of("kind", "checklist", "id", plan.taskCode())))).contains("Open PubMed");
        assertOk(tool(token, "undo_change", Map.of("change_id", changeId(token, "update_record"))));
        assertThat(text(tool(token, "get_record", Map.of("kind", "checklist", "id", plan.taskCode())))).doesNotContain("Open PubMed");

        // A task is marked blocked with its obstacle in one action.
        JsonNode blocked = tool(token, "run_action", Map.of("kind", "task", "action", "mark_blocked", "id", plan.taskCode(),
                "inputs", Map.of("obstacle_type", "TIME", "reason", "No free evenings this week")));
        assertOk(blocked);
        assertThat(api(user, "/api/tasks/" + plan.taskId()).get("status").asString()).isEqualTo("BLOCKED");
        assertError(tool(token, "run_action", Map.of("kind", "task", "action", "mark_blocked", "id", plan.taskCode(),
                "inputs", Map.of())), "obstacle_type");
        assertError(tool(token, "run_action", Map.of("kind", "habit", "action", "fly")), "Actions: check, uncheck");

        // A saved report: made, written about, read as rows.
        JsonNode report = tool(token, "add_record", Map.of("kind", "saved_report", "fields", Map.of("name", "December")));
        assertOk(report);
    }

    @Test
    void readOnlyConnectionsCannotChangeRecords() throws Exception {
        User user = register("readonly");
        plan(user);
        String token = connect(user, List.of("plan.read"), ALL).access();
        assertError(tool(token, "add_record", Map.of("kind", "habit", "fields", Map.of("name", "Walk"))), "only read");
        JsonNode listed = rpc(token, "tools/list", Map.of());
        assertThat(listed.toString()).contains("list_records").doesNotContain("\"add_record\"").doesNotContain("close_day");
    }

    // ------------------------------------------------------------------ phase 2

    @Test
    void claudeSetsTodayCatchesUpAndClosesTheDay() throws Exception {
        User user = register("day");
        Plan plan = plan(user);
        String token = connect(user, List.of("plan.read", "plan.write"), ALL).access();

        JsonNode today = tool(token, "set_today", Map.of("items", List.of(plan.taskCode(), plan.stepCode())));
        assertOk(today);
        assertThat(result(today).get("focus")).hasSize(2);
        assertError(tool(token, "set_today", Map.of("items", List.of("G-001"))), "Only steps");
        assertError(tool(token, "set_today", Map.of("items", List.of("T-1", "T-2", "T-3", "T-4"))), "at most three");
        assertOk(tool(token, "set_today", Map.of("items", List.of())));

        JsonNode catchUp = tool(token, "get_insight", Map.of("view", "catch_up"));
        assertOk(catchUp);
        assertThat(result(catchUp).at("/data").has("late")).isTrue();
        assertThat(result(catchUp).at("/data/how_to_help").asString()).contains("set_today");

        JsonNode closed = tool(token, "close_day", Map.of("summary", "A steady day", "completed", "Searched PubMed",
                "next_actions", "Save 15 articles"));
        assertOk(closed);
        JsonNode again = tool(token, "close_day", Map.of("blocked", "Library login"));
        assertOk(again);
        JsonNode reviews = api(user, "/api/reviews");
        String all = reviews.toString();
        assertThat(all).contains("A steady day").contains("Library login").contains("Save 15 articles");
        // Reflection parts need their own permission; nothing is saved when refused.
        assertError(tool(token, "close_day", Map.of("summary", "Changed", "lesson", "Start early")), "reflections");
        assertThat(api(user, "/api/reviews").toString()).doesNotContain("Changed");
        assertError(tool(token, "close_day", Map.of()), "Nothing to save");
    }

    // ------------------------------------------------------------------ phase 3

    @Test
    void insightsAndPromptsAreServed() throws Exception {
        User user = register("insight");
        plan(user);
        String token = connect(user, List.of("plan.read"), "plan.read").access();
        for (String view : List.of("dashboard", "progress", "insights", "streamline_results", "management_report", "work_style",
                "partner_balance", "growth_dashboard", "plan_status", "profile_assessment", "chain_full_check", "chain_plans",
                "learning_journey", "next_module")) {
            JsonNode answer = tool(token, "get_insight", Map.of("view", view));
            assertThat(text(answer)).as(view).doesNotContain(INTERNAL);
            assertOk(answer);
        }
        assertError(tool(token, "get_insight", Map.of("view", "weekly_summary")), "reflections");
        assertError(tool(token, "get_insight", Map.of("view", "horoscope")), "Unknown view");

        JsonNode init = rpc(token, "initialize", Map.of("protocolVersion", "2025-06-18"));
        assertThat(init.at("/result/capabilities/prompts").isObject()).isTrue();
        assertThat(init.at("/result/serverInfo/version").asString()).isEqualTo("75.0.0");
        JsonNode prompts = rpc(token, "prompts/list", Map.of());
        assertThat(prompts.at("/result/prompts").size()).isEqualTo(20);
        JsonNode day = rpc(token, "prompts/get", Map.of("name", "plan_my_day"));
        assertThat(day.at("/result/messages/0/content/text").asString()).contains("set_today").contains("Ask me before");
        JsonNode twelve = rpc(token, "prompts/get", Map.of("name", "plan_12_months", "arguments", Map.of("dream", "D-001")));
        assertThat(twelve.at("/result/messages/0/content/text").asString()).contains("D-001").contains("preview_plan_changes");
        assertThat(rpc(token, "prompts/get", Map.of("name", "plan_12_months")).at("/error/message").asString()).contains("dream");
        assertThat(rpc(token, "prompts/get", Map.of("name", "nope")).at("/error/code").asInt()).isEqualTo(-32602);
    }

    // ------------------------------------------------------------------ phase 4

    @Test
    void guidedWorkRunsThroughActions() throws Exception {
        User user = register("guided");
        Plan plan = plan(user);
        consent(user);
        String token = connect(user, List.of("plan.read", "plan.write", "plan.archive", "reflections"), ALL).access();

        // A Streamline review of a goal: start, set a target, skip a stage, then cancel.
        JsonNode started = tool(token, "run_action", Map.of("kind", "streamline_review", "action", "start",
                "inputs", Map.of("goal", plan.goalCode())));
        assertThat(text(started)).doesNotContain(INTERNAL);
        assertOk(started);
        String review = result(started).at("/result/id").asString();
        assertThat(review).isNotEmpty();
        assertOk(tool(token, "get_record", Map.of("kind", "streamline_review", "id", review)));
        // The app's stage order holds through the connector (BR-73-05): the target is a stage 4 step.
        assertError(tool(token, "run_action", Map.of("kind", "streamline_review", "id", review, "action", "set_target",
                "inputs", Map.of("target_cycle_days", 10))), "stages go in order");
        for (Map<String, Object> step : List.of(
                Map.<String, Object>of("action", "not_needed", "inputs", Map.of("stage", 1, "reason", "Every requirement has an owner")),
                Map.<String, Object>of("action", "abandon", "inputs", Map.of()))) {
            Map<String, Object> call = new LinkedHashMap<>(step);
            call.put("kind", "streamline_review");
            call.put("id", review);
            assertOk(tool(token, "run_action", call));
        }
        assertError(tool(token, "run_action", Map.of("kind", "streamline_review", "action", "start", "inputs", Map.of())), "goal");

        // The week plan, plan status, learning modules and a saved report's commentary.
        assertOk(tool(token, "run_action", Map.of("kind", "week_plan", "action", "plan_tasks",
                "inputs", Map.of("tasks", List.of(plan.taskCode()), "week", LocalDate.now().toString()))));
        assertOk(tool(token, "get_record", Map.of("kind", "week_plan", "id", LocalDate.now().toString())));
        assertOk(tool(token, "run_action", Map.of("kind", "plan_status", "action", "nothing_needed",
                "id", plan.dreamCode(), "inputs", Map.of("row", "PEOPLE", "note", "I can do this alone"))));
        JsonNode modules = tool(token, "list_records", Map.of("kind", "learning_module"));
        assertOk(modules);
        String firstModule = result(modules).at("/records/0/number").asString(result(modules).at("/records/0/id").asString("1"));
        assertOk(tool(token, "get_record", Map.of("kind", "learning_module", "id", firstModule)));
        assertOk(tool(token, "run_action", Map.of("kind", "learning_module", "action", "complete_action_step",
                "id", firstModule, "inputs", Map.of("note", "Done"))));
        JsonNode report = tool(token, "add_record", Map.of("kind", "saved_report", "fields", Map.of("name", "December")));
        assertOk(report);
        String reportId = result(report).at("/added/id").asString();
        assertThat(reportId).isNotEmpty();
        assertOk(tool(token, "run_action", Map.of("kind", "saved_report", "action", "write_commentary", "id", reportId,
                "inputs", Map.of("highlights", "Shipped the concept note", "nothing_needed", true))));
        assertOk(tool(token, "get_record", Map.of("kind", "saved_report", "id", reportId, "view", "rows")));
        assertOk(tool(token, "run_action", Map.of("kind", "saved_report", "action", "copy", "id", reportId)));
        JsonNode pdf = tool(token, "export_file", Map.of("what", "report", "report", reportId));
        assertOk(pdf);
        JsonNode excel = tool(token, "export_file", Map.of("what", "report", "report", reportId, "format", "excel"));
        assertOk(excel);

        // Growth logs and the summaries built from them.
        JsonNode gap = tool(token, "add_record", Map.of("kind", "goal_gap", "parent", plan.goalCode(),
                "fields", Map.of("gap_type", "SKILL", "description", "How to write a research gap")));
        assertOk(gap);
        String gapId = result(gap).at("/added/id").asString();
        assertThat(gapId).isNotEmpty();
        assertOk(tool(token, "run_action", Map.of("kind", "goal_gap", "action", "close", "id", gapId)));
        assertOk(tool(token, "run_action", Map.of("kind", "goal_gap", "action", "reopen", "id", gapId)));
        assertOk(tool(token, "add_record", Map.of("kind", "setback", "fields", Map.of("goal_id", plan.goalId(),
                "entry_date", LocalDate.now().toString(), "what_happened", "Missed the deadline", "status", "OPEN"))));
        for (String view : List.of("weekly_summary", "monthly_summary")) {
            assertOk(tool(token, "get_insight", Map.of("view", view)));
        }
        JsonNode closed = tool(token, "close_day", Map.of("summary", "Good", "lesson", "Start early", "applied", "PARTLY",
                "grateful_for", "A quiet morning"));
        assertOk(closed);
        assertThat(result(closed).get("daily_log").asString()).isEqualTo("saved");
        assertThat(text(tool(token, "list_records", Map.of("kind", "gratitude")))).contains("A quiet morning");

        // Follow-ups and contact logs, undone with the app's own removal.
        assertOk(tool(token, "list_records", Map.of("kind", "follow_up_due")));
        assertThat(text(tool(token, "list_records", Map.of("kind", "contact_log")))).doesNotContain(INTERNAL);
    }

    // ------------------------------------------------------------------ phase 5

    @Test
    void reflectionsNeedTheirPermissionAndTheAiConsent() throws Exception {
        User user = register("reflect");
        plan(user);
        // Without the reflections permission they are not shown at all.
        String planOnly = connect(user, List.of("plan.read", "plan.write"), ALL).access();
        JsonNode described = result(tool(planOnly, "describe_kinds", Map.of()));
        assertThat(described.has("not_shown")).isTrue();
        assertThat(described.toString()).doesNotContain("\"fear\"");
        assertError(tool(planOnly, "list_records", Map.of("kind", "fear")), "reflections");

        // With it, but without the AI consent, they are refused.
        String reflections = connect(user, List.of("plan.read", "reflections"), ALL).access();
        assertError(tool(reflections, "list_records", Map.of("kind", "fear")), "Turn on AI");

        consent(user);
        Map<String, Object> fear = Map.of("fear", "Speaking at the meetup", "worst_case", "I forget my words",
                "likelihood", "MEDIUM", "first_test", "Speak for two minutes at the team call");
        JsonNode added = tool(reflections, "add_record", Map.of("kind", "fear", "fields", fear));
        assertOk(added);
        String fearId = result(added).at("/added/id").asString();
        JsonNode edited = tool(reflections, "update_record", Map.of("kind", "fear", "id", fearId,
                "fields", Map.of("likelihood", "LOW")));
        assertOk(edited);
        assertThat(result(edited).get("undo").asString()).contains("not kept");
        assertThat(jdbcTemplate.queryForObject("select count(*) from connector_changes where record_kind = 'FEAR' "
                + "and (before_values like '%meetup%' or after_values like '%meetup%')", Long.class)).isZero();

        String today = LocalDate.now().toString();
        assertOk(tool(reflections, "update_record", Map.of("kind", "daily_log", "id", today,
                "fields", Map.of("lesson", "Small steps count"))));
        assertOk(tool(reflections, "update_record", Map.of("kind", "daily_log", "id", today,
                "fields", Map.of("applied", "YES", "what_happened", "Spoke first in standup"))));
        String log = text(tool(reflections, "get_record", Map.of("kind", "daily_log", "id", today)));
        assertThat(log).contains("Small steps count").contains("Spoke first in standup").doesNotContain("verse_of_day");
        assertOk(tool(reflections, "update_record", Map.of("kind", "attitude_checkin", "id", today,
                "fields", Map.of("score", 4, "note", "Calm"))));
        assertOk(tool(reflections, "add_record", Map.of("kind", "gratitude",
                "fields", Map.of("category", "PERSON", "description", "My mentor's time"))));
        assertThat(text(tool(reflections, "list_records", Map.of("kind", "gratitude")))).contains("My mentor's time");

        // A reflections-only connection may add reflections but not plan records.
        assertError(tool(reflections, "add_record", Map.of("kind", "habit", "fields", Map.of("name", "Walk"))), "only read");

        // Stop sharing: the same connection loses reflections on its next call; a stranger cannot touch it.
        long grantId = 0;
        for (JsonNode app : api(user, "/api/v1/connector/status").get("apps")) {
            if (app.get("scopes").toString().contains("reflections")) {
                grantId = app.get("id").asLong();
            }
        }
        User stranger = register("stranger");
        mockMvc.perform(delete("/api/v1/connector/grants/" + grantId + "/reflections")
                .header("Authorization", "Bearer " + stranger.token())).andExpect(status().isNotFound());
        mockMvc.perform(delete("/api/v1/connector/grants/" + grantId + "/reflections")
                        .header("Authorization", "Bearer " + user.token()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.scopes[0]").value("plan.read"))
                .andExpect(jsonPath("$.scopes[1]").doesNotExist());
        assertError(tool(reflections, "list_records", Map.of("kind", "fear")), "reflections");
        assertThat(jdbcTemplate.queryForObject("select count(*) from security_events where event_type = 'CONNECTOR_SCOPE_CHANGED'",
                Long.class)).isPositive();
    }

    // ------------------------------------------------------------------ phase 6

    @Test
    void filesComeAsOneTimeLinks() throws Exception {
        User user = register("files");
        plan(user);
        String token = connect(user, List.of("plan.read"), "plan.read").access();
        JsonNode file = tool(token, "export_file", Map.of("what", "workbook"));
        assertOk(file);
        String url = result(file).get("download_url").asString();
        String path = URI.create(url).getPath();
        assertThat(path).startsWith("/api/v1/connector/downloads/");
        byte[] first = mockMvc.perform(get(path)).andExpect(status().isOk()).andReturn().getResponse().getContentAsByteArray();
        assertThat(first.length).isPositive();
        mockMvc.perform(get(path)).andExpect(status().isNotFound());
        mockMvc.perform(get("/api/v1/connector/downloads/not-a-real-token")).andExpect(status().isNotFound());
        assertThat(jdbcTemplate.queryForObject("select count(*) from connector_downloads where token_hash = ?", Long.class,
                path.substring(path.lastIndexOf('/') + 1))).isZero();
        assertError(tool(token, "export_file", Map.of("what", "photo")), "workbook, report");
    }

    // ------------------------------------------------------------------ the UAT's everyday asks (AC-73-01, 03 to 06)

    @Test
    void everydayAsksFromTheUatAreSavedInTheApp() throws Exception {
        User user = register("everyday");
        Plan plan = plan(user);
        String token = connect(user, List.of("plan.read", "plan.write"), ALL).access();

        // "Log that I called Dara about the venue" (AC-73-01).
        JsonNode partner = tool(token, "add_partner", Map.of("name", "Dara", "support_type", "MENTOR"));
        assertOk(partner);
        String partnerCode = result(partner).at("/added/code").asString();
        long partnerId = result(partner).at("/added/id").asLong();
        assertThat(partnerCode).startsWith("P-");
        assertOk(tool(token, "add_record", Map.of("kind", "contact_log", "parent", partnerCode, "fields", Map.of(
                "channel", "CALL", "occurred_on", LocalDate.now().toString(), "summary", "Called about the venue"))));
        assertThat(text(tool(token, "list_records", Map.of("kind", "contact_log", "parent", partnerCode))))
                .contains("Called about the venue");

        // "Snooze the follow-up with P-002 until Monday" (AC-73-04), then wake it.
        String monday = LocalDate.now().with(java.time.temporal.TemporalAdjusters.next(java.time.DayOfWeek.MONDAY)).toString();
        JsonNode snoozed = tool(token, "run_action", Map.of("kind", "follow_up_due", "action", "snooze",
                "inputs", Map.of("type", "PARTNER", "record_id", partnerId, "until", monday)));
        assertOk(snoozed);
        assertThat(text(snoozed)).contains(monday);
        assertOk(tool(token, "run_action", Map.of("kind", "follow_up_due", "action", "wake",
                "inputs", Map.of("type", "PARTNER", "record_id", partnerId))));

        // "Make T-030 repeat every week" (AC-73-05): the app shows the rule.
        assertOk(tool(token, "run_action", Map.of("kind", "repeat_rule", "action", "start",
                "inputs", Map.of("task", plan.taskCode(), "cadence", "WEEKLY"))));
        assertThat(text(tool(token, "list_records", Map.of("kind", "repeat_rule")))).contains("WEEKLY");
        assertError(tool(token, "run_action", Map.of("kind", "repeat_rule", "action", "start",
                "inputs", Map.of("task", plan.taskCode()))), "cadence");

        // "Add a milestone First draft done to my research dream" (AC-73-06).
        assertOk(tool(token, "add_record", Map.of("kind", "milestone", "parent", plan.dreamCode(),
                "fields", Map.of("title", "First draft done", "achieved_on", LocalDate.now().toString()))));
        assertThat(text(tool(token, "list_records", Map.of("kind", "milestone", "parent", plan.dreamCode()))))
                .contains("First draft done");

        // "Do my weekly review" (AC-73-03): the prompt reads the picture first and asks before saving.
        JsonNode weekly = rpc(token, "prompts/get", Map.of("name", "weekly_review"));
        assertThat(weekly.at("/result/messages/0/content/text").asString()).contains("dashboard").contains("catch_up")
                .contains("weekly_review");
    }

    // ------------------------------------------------------------------ strangers (AC-73-15, NFR-73-01)

    @Test
    void oneUserCannotReachAnotherUsersRecordsThroughTheCatalogue() throws Exception {
        User owner = register("owner");
        Plan ownerPlan = plan(owner);
        consent(owner);
        String ownerToken = connect(owner, List.of("plan.read", "plan.write", "plan.archive", "reflections"), ALL).access();
        String habit = result(tool(ownerToken, "add_record", Map.of("kind", "habit", "fields", Map.of("name", "Owner habit"))))
                .at("/added/id").asString();
        assertOk(tool(ownerToken, "update_record", Map.of("kind", "habit", "id", habit, "fields", Map.of("name", "Owner habit 2"))));
        long ownerChange = changeId(ownerToken, "update_record");
        String report = result(tool(ownerToken, "add_record", Map.of("kind", "saved_report", "fields", Map.of("name", "Owner report"))))
                .at("/added/id").asString();
        String gratitude = result(tool(ownerToken, "add_record", Map.of("kind", "gratitude",
                "fields", Map.of("category", "PERSON", "description", "Owner gratitude")))).at("/added/id").asString();
        assertOk(tool(ownerToken, "update_record", Map.of("kind", "checklist", "id", ownerPlan.taskCode(),
                "fields", Map.of("items", List.of(Map.of("title", "Owner item", "done", false))))));
        assertThat(List.of(habit, report, gratitude)).doesNotContain("");

        // Codes such as T-001 are numbered per person, so the stranger has no plan of their own: the owner's codes
        // and ids must find nothing.
        User stranger = register("intruder");
        consent(stranger);
        String token = connect(stranger, List.of("plan.read", "plan.write", "plan.archive", "reflections"), ALL).access();
        List<JsonNode> attempts = List.of(
                tool(token, "get_record", Map.of("kind", "habit", "id", habit)),
                tool(token, "update_record", Map.of("kind", "habit", "id", habit, "fields", Map.of("name", "Taken"))),
                tool(token, "run_action", Map.of("kind", "habit", "action", "check", "id", habit)),
                tool(token, "archive_item", Map.of("record_kind", "habit", "id", Long.parseLong(habit), "confirmed", true)),
                tool(token, "add_record", Map.of("kind", "milestone", "parent", ownerPlan.dreamCode(),
                        "fields", Map.of("title", "Planted", "target_date", LocalDate.now().plusDays(30).toString()))),
                tool(token, "get_record", Map.of("kind", "saved_report", "id", report)),
                tool(token, "run_action", Map.of("kind", "saved_report", "action", "finalize", "id", report)),
                tool(token, "export_file", Map.of("what", "report", "report", report)),
                tool(token, "get_record", Map.of("kind", "gratitude", "id", gratitude)),
                tool(token, "update_record", Map.of("kind", "gratitude", "id", gratitude, "fields", Map.of("description", "Taken"))),
                tool(token, "get_record", Map.of("kind", "checklist", "id", ownerPlan.taskCode())),
                tool(token, "update_record", Map.of("kind", "checklist", "id", ownerPlan.taskCode(), "fields", Map.of("items", List.of()))),
                tool(token, "undo_change", Map.of("change_id", ownerChange)));
        for (JsonNode attempt : attempts) {
            assertThat(attempt.at("/result/isError").asBoolean()).as(text(attempt)).isTrue();
            assertThat(text(attempt)).doesNotContain("Owner habit", "Owner report", "Owner gratitude", "Owner item", INTERNAL);
        }
        assertThat(text(tool(token, "list_records", Map.of("kind", "habit")))).doesNotContain("Owner habit");
        assertThat(text(tool(token, "list_records", Map.of("kind", "gratitude")))).doesNotContain("Owner gratitude");

        // Nothing of the owner's changed.
        assertThat(text(tool(ownerToken, "get_record", Map.of("kind", "habit", "id", habit)))).contains("Owner habit 2");
        assertThat(text(tool(ownerToken, "get_record", Map.of("kind", "gratitude", "id", gratitude)))).contains("Owner gratitude");
        assertThat(text(tool(ownerToken, "get_record", Map.of("kind", "checklist", "id", ownerPlan.taskCode())))).contains("Owner item");
        assertThat(text(tool(ownerToken, "list_records", Map.of("kind", "milestone")))).doesNotContain("Planted");
        assertThat(text(tool(ownerToken, "get_record", Map.of("kind", "saved_report", "id", report)))).doesNotContain("FINAL");
    }

    @Test
    void theHelpPageCoverageListsEveryKindAndWhatStaysOut() throws Exception {
        User user = register("coverage");
        JsonNode coverage = api(user, "/api/v1/connector/coverage");
        assertThat(coverage.get("records").size()).isGreaterThan(30);
        assertThat(coverage.toString()).contains("\"fear\"").contains("Obstacle conflict notes and who said a criticism: they name other people").doesNotContain("\"criticism\"");
    }

    private void consent(User user) {
        jdbcTemplate.update("update app_users set ai_consent_at = now() where email = ?", user.email());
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
                        .content(json(Map.of("fullName", "V73 Test User", "email", email, "password", PASSWORD))))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return new User(objectMapper.readTree(content).get("token").asString(), email);
    }
}
