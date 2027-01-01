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
 * V147 (BRD V147): the connector says what it did not understand (phase 1),
 * shows and edits every detail with an exact undo (phase 2), runs a whole
 * Streamline review (phase 3) and brings back what was archived (phase 4).
 * Still 59 tools (D-147-1).
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ClaudeConnectorV147FlowTests {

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

    @Test
    void anUnknownFieldIsRefusedByNameAndNothingIsSaved() throws Exception {
        User user = register("strict");
        Plan plan = plan(user);
        String token = connect(user, SCOPES, ALL).access();

        JsonNode refused = tool(token, "update_task", Map.of("task", plan.taskCode(), "title", "Changed", "deadline", "2030-01-01"));
        assertError(refused, "no field named deadline");
        assertThat(text(refused)).contains("due_date");
        assertThat(record(token, "task", plan.taskId()).get("title").asString()).isEqualTo("Search Google Scholar");

        // Inside a list, a record's fields and an action's inputs.
        assertError(tool(token, "add_step", Map.of("goal", plan.goalCode(), "steps",
                List.of(Map.of("title", "Fine"), Map.of("title", "Bad", "hours", 3)))), "steps 2 of add_step");
        assertThat(api(user, "/api/steps").toString()).doesNotContain("Fine");
        assertError(tool(token, "preview_plan_changes", Map.of("changes", List.of(
                Map.of("item", plan.taskCode(), "due", "2030-01-01")))), "no field named due");
        assertError(run(token, "streamline_review", null, "start", Map.of("goals", plan.goalCode())), "no field named goals");
        // A retry key is never an unknown field.
        assertOk(tool(token, "update_task", Map.of("task", plan.taskCode(), "title", "Changed", "request_id", "r-1")));
    }

    @Test
    void everyDetailIsReadableAndPrivateFieldsStayIn() throws Exception {
        User user = register("full");
        Plan plan = plan(user);
        String token = connect(user, SCOPES, ALL).access();
        assertOk(tool(token, "update_step", Map.of("step", plan.stepCode(), "description", "Two databases", "resources", "Library card",
                "estimated_hours", 6, "gap_kind", "SKILL", "backup_path", "Ask the librarian")));
        JsonNode step = result(tool(token, "get_item", Map.of("code", plan.stepCode())));
        assertThat(step.get("description").asString()).isEqualTo("Two databases");
        assertThat(step.get("resources").asString()).isEqualTo("Library card");
        assertThat(step.get("estimated_hours").asInt()).isEqualTo(6);
        assertThat(step.get("backup_path").asString()).isEqualTo("Ask the librarian");
        assertThat(step.at("/goal/code").asString()).isEqualTo(plan.goalCode());

        JsonNode partner = result(tool(token, "add_partner", Map.of("name", "Dara", "role", "Editor", "email", "dara@example.com", "support_type", "MENTOR",
                "offer_type", "RECOGNITION", "notes", "Met at work")));
        JsonNode dara = result(tool(token, "get_item", Map.of("code", partner.at("/added/code").asString())));
        assertThat(dara.get("role").asString()).isEqualTo("Editor");
        assertThat(dara.get("notes").asString()).isEqualTo("Met at work");
        assertThat(dara.toString()).doesNotContainIgnoringCase("flag").doesNotContain("override_note");

        long obstacle = result(tool(token, "add_obstacle", Map.of("step", plan.stepCode(), "title", "No access", "type", "KNOWLEDGE",
                "root_cause", "No login", "creative_alternatives", "Use the public library", "letter_rank", "a"))).at("/added/id").asLong();
        JsonNode full = record(token, "obstacle", obstacle);
        assertThat(full.get("root_cause").asString()).isEqualTo("No login");
        assertThat(full.get("letter_rank").asString()).isEqualTo("A");
        assertThat(full.toString()).doesNotContain("conflict").doesNotContain("criticism");
        assertThat(result(tool(token, "get_item", Map.of("code", plan.dreamCode()))).toString()).doesNotContain("decision");
    }

    // ------------------------------------------------------------------ phase 2

    @Test
    void newDetailsAreSavedOnAddAndClearedOnEdit() throws Exception {
        User user = register("details");
        Plan plan = plan(user);
        String token = connect(user, SCOPES, ALL).access();
        assertOk(tool(token, "add_step", Map.of("goal", plan.goalCode(), "steps", List.of(Map.of("title", "Write the summary",
                "description", "One page", "priority", "HIGH", "estimated_hours", 3, "resources", "Template", "starts_after", plan.stepCode())))));
        JsonNode added = byTitle(user, "/api/steps", "Write the summary");
        assertThat(added.get("priority").asString()).isEqualToIgnoringCase("HIGH");
        assertThat(added.get("startsAfterStepId").asLong()).isEqualTo(plan.stepId());

        // FR-147-14: "" and null clear what the app's own save would keep, and undo brings it back.
        String code = added.get("code").asString();
        Map<String, Object> clear = new HashMap<>(Map.of("step", code, "resources", "", "starts_after", ""));
        clear.put("estimated_hours", null);
        assertOk(tool(token, "update_step", clear));
        JsonNode cleared = byTitle(user, "/api/steps", "Write the summary");
        assertThat(cleared.path("resources").asString("")).isEmpty();
        assertThat(cleared.path("startsAfterStepId").asLong(0)).isZero();
        assertThat(cleared.path("estimatedHours").asInt(0)).isZero();
        assertOk(tool(token, "undo_change", Map.of("change_id", changeId(token, "update_step"))));
        JsonNode back = byTitle(user, "/api/steps", "Write the summary");
        assertThat(back.get("resources").asString()).isEqualTo("Template");
        assertThat(back.get("startsAfterStepId").asLong()).isEqualTo(plan.stepId());
        assertThat(back.get("estimatedHours").asInt()).isEqualTo(3);

        // And the other way: an undo to an empty value really empties it.
        assertOk(tool(token, "update_step", Map.of("step", plan.stepCode(), "resources", "Laptop", "estimated_hours", 2)));
        assertOk(tool(token, "undo_change", Map.of("change_id", changeId(token, "update_step"))));
        JsonNode first = api(user, "/api/steps/" + plan.stepId());
        assertThat(first.path("resources").asString("")).isEmpty();
        assertThat(first.path("estimatedHours").asInt(0)).isZero();

        JsonNode goal = result(tool(token, "add_goal", Map.of("dream", plan.dreamCode(), "title", "Publish it", "letter_rank", "B",
                "moonshot", true, "moonshot_vision", "Read in ten countries", "status", "IN_PROGRESS")));
        JsonNode saved = result(tool(token, "get_item", Map.of("code", goal.at("/added/code").asString())));
        assertThat(saved.get("letter_rank").asString()).isEqualTo("B");
        assertThat(saved.get("moonshot_vision").asString()).isEqualTo("Read in ten countries");
        assertOk(tool(token, "add_dream", Map.of("vision_area", areaCode(user, plan), "title", "Teach others", "letter_rank", "C",
                "image_url", "https://example.com/a.png", "description", "Small classes")));
        assertError(tool(token, "add_task", Map.of("step", plan.stepCode(), "title", "Call", "due_date", START.toString(),
                "status", "BLOCKED")), "needs a reason");
        JsonNode task = result(tool(token, "add_task", Map.of("step", plan.stepCode(), "title", "Call", "due_date", START.toString(),
                "status", "BLOCKED", "blocker_reason", "No number", "estimated_hours", 1.5, "planned_week", START.toString())));
        JsonNode call = result(tool(token, "get_item", Map.of("code", task.at("/added/code").asString())));
        assertThat(call.get("blocker_reason").asString()).isEqualTo("No number");
        assertThat(call.has("planned_week")).isTrue();
    }

    @Test
    void messagesAndReviewsTakeEveryPart() throws Exception {
        User user = register("parts");
        Plan plan = plan(user);
        String token = connect(user, SCOPES, ALL).access();
        long message = result(tool(token, "draft_message", Map.of("audience", "Editor", "purpose", "Ask for a review",
                "subject", "Review", "request", "Read two pages", "word_picture", "A bridge", "their_loss", "A late issue",
                "my_proof", "Three papers", "next_step", "Call on Monday", "message_body", "Dear Dara"))).at("/added/id").asLong();
        JsonNode full = record(token, "message", message);
        assertThat(full.get("word_picture").asString()).isEqualTo("A bridge");
        assertThat(full.get("my_proof").asString()).isEqualTo("Three papers");
        assertOk(tool(token, "update_message", Map.of("message_id", message, "their_loss", "", "result", "Agreed")));
        JsonNode edited = record(token, "message", message);
        assertThat(edited.has("their_loss")).isFalse();
        assertThat(edited.get("result").asString()).isEqualTo("Agreed");

        long review = result(tool(token, "add_review", Map.of("review_type", "WEEKLY", "review_date", LocalDate.now().minusDays(7).toString(),
                "summary", "Good", "next_week_focus", "Finish the search", "top_items", List.of(plan.taskCode(), plan.stepCode()),
                "diligence", diligence()))).at("/added/id").asLong();
        JsonNode week = record(token, "review", review);
        assertThat(week.get("next_week_focus").asString()).isEqualTo("Finish the search");
        assertThat(week.get("top_items").size()).isEqualTo(2);
        assertThat(week.get("diligence_clear_vision").asBoolean()).isTrue();
        assertOk(tool(token, "update_review", Map.of("review_id", review, "top_items", List.of(), "next_week_focus", "")));
        JsonNode later = record(token, "review", review);
        assertThat(later.has("top_items")).isFalse();
        assertThat(later.has("next_week_focus")).isFalse();
        assertOk(tool(token, "undo_change", Map.of("change_id", changeId(token, "update_review"))));
        assertThat(record(token, "review", review).get("top_items").size()).isEqualTo(2);

        // Found in the live test: a list or object sent as text was left out while the rest was saved.
        assertError(tool(token, "update_review", Map.of("review_id", review, "summary", "Lost", "top_items", "[\"" + plan.taskCode() + "\"]")),
                "top_items of update_review must be a list");
        assertError(tool(token, "update_review", Map.of("review_id", review, "summary", "Lost", "diligence", "all yes")), "must be an object");
        JsonNode kept = record(token, "review", review);
        assertThat(kept.get("summary").asString()).isEqualTo("Good");
        assertThat(kept.get("top_items").size()).isEqualTo(2);
        assertError(run(token, "streamline_review", 1L, "answer_many", Map.of("item_ids", "T-1")), "must be a list");
        Map<String, Object> clear = new HashMap<>(Map.of("review_id", review));
        clear.put("top_items", null);
        clear.put("diligence", null);
        assertOk(tool(token, "update_review", clear));
        JsonNode cleared = record(token, "review", review);
        assertThat(cleared.has("top_items")).isFalse();
        assertThat(cleared.has("diligence_clear_vision")).isFalse();
    }

    @Test
    void aBackupPathChangeIsUndone() throws Exception {
        User user = register("path");
        Plan plan = plan(user);
        String token = connect(user, SCOPES, ALL).access();
        assertOk(tool(token, "update_step", Map.of("step", plan.stepCode(), "backup_path", "Ask a friend", "switch_trigger", "No answer",
                "active_path", "BACKUP")));
        assertThat(api(user, "/api/steps/" + plan.stepId()).get("activePath").asString()).isEqualTo("BACKUP");
        assertOk(tool(token, "undo_change", Map.of("change_id", changeId(token, "update_step"))));
        JsonNode back = api(user, "/api/steps/" + plan.stepId());
        assertThat(back.path("backupPath").asString("")).isEmpty();
        assertThat(back.path("switchTrigger").asString("")).isEmpty();
        assertThat(back.get("activePath").asString()).isEqualTo("MAIN");
    }

    // ------------------------------------------------------------------ phase 3

    @Test
    void aWholeStreamlineReviewRunsInConversation() throws Exception {
        User user = register("review");
        Plan plan = plan(user);
        long second = task(user.token(), plan.stepId(), "Print every article", START.plusDays(6));
        long third = task(user.token(), plan.stepId(), "Save the references", START.plusDays(6));
        long fourth = task(user.token(), plan.stepId(), "Save the links", START.plusDays(6));
        String two = api(user, "/api/tasks/" + second).get("code").asString();
        String three = api(user, "/api/tasks/" + third).get("code").asString();
        String four = api(user, "/api/tasks/" + fourth).get("code").asString();
        String token = connect(user, SCOPES, ALL).access();

        assertOk(tool(token, "get_insight", Map.of("view", "streamline_preview", "id", plan.stepCode())));
        JsonNode started = ran(token, "streamline_review", null, "start", Map.of("step", plan.stepCode()));
        long id = started.get("id").asLong();
        assertThat(started.get("stage").asString()).isEqualTo("1 question");
        assertThat(started.get("left").toString()).contains(two);
        assertError(run(token, "streamline_review", null, "start", Map.of("step", plan.stepCode())), "id " + id);

        JsonNode next = view(token, id, "next");
        assertThat(next.get("use").asString()).contains("update_item");
        assertError(run(token, "streamline_review", id, "update_item", Map.of("item_id", two, "fields", Map.of("verdit", "NEEDED"))),
                "no field named verdit");
        assertError(run(token, "streamline_review", id, "update_item", Map.of("item_id", "T-999", "fields", Map.of("verdict", "NEEDED"))),
                "No item of this review");

        List<String> codes = new ArrayList<>();
        next.get("left").forEach(item -> codes.add(item.get("code").asString()));
        ran(token, "streamline_review", id, "answer_many", Map.of("item_ids", codes, "requirement_owner", "Dara",
                "requirement_source", "SELF", "why_needed", "For the paper", "verdict", "NEEDED"));
        JsonNode one = ran(token, "streamline_review", id, "update_item", Map.of("item_id", two, "fields", Map.of("verdict", "NOT_NEEDED")));
        assertThat(one.at("/item/verdict").asString()).isEqualTo("NOT_NEEDED");
        assertThat(ran(token, "streamline_review", id, "complete_stage", Map.of("stage", 1)).get("stage").asString()).isEqualTo("2 delete");

        // Cut, bring back, then a batch that is all or none.
        ran(token, "streamline_review", id, "delete_item", Map.of("item_id", two));
        assertThat(api(user, "/api/tasks/" + second).get("archived").asBoolean()).isTrue();
        ran(token, "streamline_review", id, "restore_item", Map.of("item_id", two));
        assertThat(api(user, "/api/tasks/" + second).get("archived").asBoolean()).isFalse();
        assertError(run(token, "streamline_review", id, "apply_batch", Map.of("stage", 2, "actions", List.of(
                Map.of("type", "DELETE", "item_id", two), Map.of("type", "MERGE", "item_id", three, "into", three)))), "Nothing was saved");
        assertThat(api(user, "/api/tasks/" + second).get("archived").asBoolean()).isFalse();
        assertThat(view(token, id, "batches").size()).isZero();

        JsonNode batch = ran(token, "streamline_review", id, "apply_batch", Map.of("stage", 2, "actions", List.of(
                Map.of("type", "DELETE", "item_id", two), Map.of("type", "MERGE", "item_id", four, "into", three))));
        assertThat(batch.get("applied").asInt()).isEqualTo(2);
        assertThat(api(user, "/api/tasks/" + fourth).get("archived").asBoolean()).isTrue();
        JsonNode undone = ran(token, "streamline_review", id, "undo_batch", Map.of("batch_id", batch.get("batch_id").asLong()));
        assertThat(undone.get("undone").asInt()).as(undone.toString()).isEqualTo(2);
        assertThat(api(user, "/api/tasks/" + second).get("archived").asBoolean()).isFalse();
        assertThat(api(user, "/api/tasks/" + fourth).get("archived").asBoolean()).isFalse();

        ran(token, "streamline_review", id, "delete_item", Map.of("item_id", two));
        for (JsonNode left : view(token, id, "next").get("left")) {
            ran(token, "streamline_review", id, "update_item", Map.of("item_id", left.get("code").asString(),
                    "fields", Map.of("keep", true, "keep_reason", "Needed for the paper")));
        }
        ran(token, "streamline_review", id, "complete_stage", Map.of("stage", 2));
        ran(token, "streamline_review", id, "simplify_item", Map.of("item_id", three, "title", "Save references", "note", "Shorter"));
        assertThat(api(user, "/api/tasks/" + third).get("title").asString()).isEqualTo("Save references");
        ran(token, "streamline_review", id, "complete_stage", Map.of("stage", 3));
        ran(token, "streamline_review", id, "set_target", Map.of("target_cycle_days", 5));
        ran(token, "streamline_review", id, "update_item", Map.of("item_id", three, "fields", Map.of("speed_levers", List.of("PARALLEL"))));
        ran(token, "streamline_review", id, "complete_stage", Map.of("stage", 4));
        ran(token, "streamline_review", id, "repeat_item", Map.of("item_id", three, "cadence", "WEEKLY"));
        for (JsonNode left : view(token, id, "next").get("left")) {
            ran(token, "streamline_review", id, "update_item", Map.of("item_id", left.get("code").asString(),
                    "fields", Map.of("automation", "MANUAL")));
        }
        JsonNode done = ran(token, "streamline_review", id, "complete_stage", Map.of("stage", 5));
        assertThat(done.get("status").asString()).isEqualTo("COMPLETED");
        assertOk(tool(token, "get_record", Map.of("kind", "streamline_review", "id", String.valueOf(id), "view", "summary")));
    }

    @Test
    void boilItDownAndSuggestionsWork() throws Exception {
        User user = register("ground");
        Plan plan = plan(user);
        String token = connect(user, SCOPES, ALL).access();
        long id = ran(token, "streamline_review", null, "start", Map.of("goal", plan.goalCode(), "boil_it_down", true)).get("id").asLong();
        assertThat(view(token, id, "next").get("stage").asString()).isEqualTo("boil it down");
        assertError(run(token, "streamline_ground", id, "complete", Map.of()), "");

        ran(token, "streamline_ground", id, "save_goal", Map.of("real_goal", "Know what is already proven", "usual_cost", 20, "cost_unit", "HOURS"));
        JsonNode partial = ran(token, "streamline_ground", id, "save_goal", Map.of("usual_cost", 30));
        assertThat(partial.get("real_goal").asString()).isEqualTo("Know what is already proven");
        assertThat(partial.get("cost_unit").asString()).isEqualTo("HOURS");
        JsonNode beliefs = null;
        for (String belief : List.of("It takes a month", "It needs a library", "I must read all")) {
            beliefs = ran(token, "streamline_ground", id, "save_belief", Map.of("text", belief, "basis", "INHERITED"));
        }
        long belief = beliefs.at("/beliefs/0/id").asLong();
        JsonNode changed = ran(token, "streamline_ground", id, "save_belief", Map.of("belief_id", belief, "basis", "CHECKED"));
        assertThat(changed.at("/beliefs/0/text").asString()).isEqualTo("It takes a month");
        assertThat(changed.at("/beliefs/0/basis").asString()).isEqualTo("CHECKED");
        ran(token, "streamline_ground", id, "save_part", Map.of("name", "Reading", "cost", 12));
        long option = ran(token, "streamline_ground", id, "save_option", Map.of("text", "Start from one good review article"))
                .at("/options/0/id").asLong();
        assertThat(ran(token, "streamline_ground", id, "remove", Map.of("what", "belief", "entry_id", belief)).get("beliefs").size()).isEqualTo(2);
        assertThat(ran(token, "streamline_ground", id, "restore", Map.of("what", "belief", "entry_id", belief)).get("beliefs").size()).isEqualTo(3);
        ran(token, "streamline_ground", id, "test_option", Map.of("option_id", option, "due_date", START.toString(), "step", plan.stepCode()));
        assertThat(ran(token, "streamline_ground", id, "complete", Map.of()).get("stage").asString()).isEqualTo("1 question");

        assertOk(tool(token, "list_records", Map.of("kind", "streamline_candidate")));
        assertError(run(token, "streamline_candidate", null, "dismiss", Map.of("item", plan.goalCode(), "reason", "NOPE")), "not a suggestion");

        for (int i = 0; i < 11; i++) {
            task(user.token(), plan.stepId(), "Small task " + i, START);
        }
        assertThat(text(tool(token, "list_records", Map.of("kind", "streamline_candidate")))).contains("MANY_TASKS");
        Map<String, Object> many = Map.of("item", plan.stepCode(), "reason", "MANY_TASKS");
        assertThat(ran(token, "streamline_candidate", null, "dismiss", many).toString()).doesNotContain("MANY_TASKS");
        assertThat(ran(token, "streamline_candidate", null, "undo_dismiss", many).toString()).contains("MANY_TASKS");

        // BR-147-01: another person cannot reach the review.
        User other = register("other");
        plan(other);
        String theirs = connect(other, SCOPES, ALL).access();
        assertError(run(theirs, "streamline_review", id, "abandon", Map.of()), "");
        assertError(tool(theirs, "get_record", Map.of("kind", "streamline_ground", "id", String.valueOf(id))), "");
    }

    /** AC-147-08: the last open item is cut only after the person agreed. */
    @Test
    void cuttingTheLastOpenItemNeedsConfirmation() throws Exception {
        User user = register("last");
        Plan plan = plan(user);
        String token = connect(user, SCOPES, ALL).access();
        long id = ran(token, "streamline_review", null, "start", Map.of("step", plan.stepCode())).get("id").asLong();
        Map<String, Object> answers = Map.of("requirement_owner", "Dara", "requirement_source", "SELF", "why_needed", "Asked for",
                "verdict", "NOT_NEEDED");
        for (JsonNode left : view(token, id, "next").get("left")) {
            ran(token, "streamline_review", id, "update_item", Map.of("item_id", left.get("id").asString(), "fields", answers));
        }
        ran(token, "streamline_review", id, "complete_stage", Map.of("stage", 1));
        assertError(run(token, "streamline_review", id, "delete_item", Map.of("item_id", plan.taskCode())), "no open tasks");
        assertThat(api(user, "/api/tasks/" + plan.taskId()).get("archived").asBoolean()).isFalse();
        ran(token, "streamline_review", id, "delete_item", Map.of("item_id", plan.taskCode(), "confirm_empty", true));
        assertThat(api(user, "/api/tasks/" + plan.taskId()).get("archived").asBoolean()).isTrue();
    }

    // ------------------------------------------------------------------ phase 4

    @Test
    void aVerseAndAContactLogEntryComeBack() throws Exception {
        User user = register("back");
        plan(user);
        String token = connect(user, SCOPES, ALL).access();
        JsonNode verse = result(tool(token, "add_record", Map.of("kind", "verse", "fields", Map.of("reference", "Proverbs 21:5", "own_words", "Plan with care"))));
        String id = find(verse, "id");
        assertThat(result(tool(token, "archive_item", Map.of("record_kind", "verse", "id", id, "confirmed", true))).get("archived").asString())
                .isEqualTo("verse Proverbs 21:5");
        assertThat(text(tool(token, "list_records", Map.of("kind", "verse")))).doesNotContain("Proverbs 21:5");
        assertOk(tool(token, "restore_item", Map.of("record_kind", "verse", "id", id)));
        assertThat(text(tool(token, "list_records", Map.of("kind", "verse")))).contains("Proverbs 21:5");

        String partner = result(tool(token, "add_partner", Map.of("name", "Dara", "support_type", "MENTOR"))).at("/added/code").asString();
        String entry = find(result(tool(token, "add_record", Map.of("kind", "contact_log", "parent", partner,
                "fields", Map.of("channel", "CALL", "occurred_on", LocalDate.now().toString(), "summary", "Spoke about the paper")))), "id");
        ran(token, "contact_log", Long.valueOf(entry), "remove", Map.of());
        assertThat(text(tool(token, "list_records", Map.of("kind", "contact_log", "parent", partner)))).doesNotContain("Spoke about");
        ran(token, "contact_log", Long.valueOf(entry), "restore", Map.of());
        assertThat(text(tool(token, "list_records", Map.of("kind", "contact_log", "parent", partner)))).contains("Spoke about");
    }

    // ------------------------------------------------------------------ calls

    private static Map<String, Object> diligence() {
        Map<String, Object> answers = new HashMap<>();
        for (String question : List.of("clear_vision", "worked_plan", "used_leverage", "priority_first", "smarter_route", "rightly_planned",
                "rightly_performed", "expeditious", "efficient", "quality_outcome")) {
            answers.put(question, !"efficient".equals(question));
        }
        return answers;
    }

    private JsonNode record(String token, String kind, long id) throws Exception {
        JsonNode answer = tool(token, "get_record", Map.of("kind", kind, "id", String.valueOf(id)));
        assertOk(answer);
        return result(answer);
    }

    private JsonNode view(String token, long id, String view) throws Exception {
        JsonNode answer = tool(token, "get_record", Map.of("kind", "streamline_review", "id", String.valueOf(id), "view", view));
        assertOk(answer);
        return result(answer).get("value");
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

    private JsonNode byTitle(User user, String path, String title) throws Exception {
        for (JsonNode item : api(user, path)) {
            if (title.equals(item.path("title").asString(""))) {
                return item;
            }
        }
        throw new AssertionError("No " + title);
    }

    private String areaCode(User user, Plan plan) throws Exception {
        return api(user, "/api/vision-areas/" + api(user, "/api/dreams/" + plan.dreamId()).get("visionAreaId").asString()).get("code").asString();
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
                        .content(json(Map.of("fullName", "V74 Test User", "email", email, "password", PASSWORD))))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return new User(objectMapper.readTree(content).get("token").asString(), email);
    }
}
