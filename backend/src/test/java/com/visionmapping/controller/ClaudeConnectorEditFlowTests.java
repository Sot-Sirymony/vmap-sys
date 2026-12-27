package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.LocalDate;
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
 * V72.1 (BRD V72.1.0): Claude adjusts everything in the plan through the
 * connector: edits with start dates (phase 1), previewed timelines (phase 2),
 * supporting records (phase 3), and archive, restore and undo (phase 4).
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ClaudeConnectorEditFlowTests {

    private static final String REDIRECT = "https://claude.ai/api/mcp/auth_callback";
    private static final String PASSWORD = "Steady-Harbor-Lamp-42";
    private static final String VERIFIER = "a-very-long-pkce-verifier-0123456789-abcdefghijklmnop";
    private static final String WRITE = "plan.read plan.write plan.archive offline_access";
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

    // ------------------------------------------------------------------ phase 1

    @Test
    void claudeSetsStartAndTargetDatesAndEditsOnlyTheFieldsItSends() throws Exception {
        User user = register("edit");
        Plan plan = plan(user);
        String token = connect(user, List.of("plan.read", "plan.write"), WRITE).access();

        // AC-72.1-13: the roadmap's dates on every level.
        assertOk(tool(token, "update_dream", Map.of("dream", plan.dreamCode(), "start_date", d(0), "target_date", d(140),
                "why_important", "So I can lead the backend of a real product.", "status", "ACTIVE", "priority", "CRITICAL",
                "letter_rank", "a")));
        JsonNode goal = tool(token, "update_goal", Map.of("goal", plan.goalCode(), "start_date", d(0), "target_date", d(90)));
        assertOk(goal);
        assertThat(result(goal).at("/changed").toString()).contains("start_date").contains("target_date");
        assertOk(tool(token, "update_step", Map.of("step", plan.stepCode(), "start_date", d(0), "target_date", d(27),
                "complex", true, "estimated_hours", 6)));
        assertOk(tool(token, "update_task", Map.of("task", plan.taskCode(), "start_date", d(0), "due_date", d(6),
                "title", "Search PubMed", "owner", "Sam", "priority", "HIGH", "estimated_hours", 2, "actual_hours", 1)));
        JsonNode dream = api(user, "/api/dreams/" + plan.dreamId());
        assertThat(dream.get("startDate").asString()).isEqualTo(d(0));
        assertThat(dream.get("targetDate").asString()).isEqualTo(d(140));
        assertThat(dream.get("letterRank").asString()).isEqualTo("A");
        assertThat(dream.get("title").asString()).isEqualTo("Lead a backend team");
        assertThat(api(user, "/api/steps/" + plan.stepId()).get("startDate").asString()).isEqualTo(d(0));
        assertThat(api(user, "/api/tasks/" + plan.taskId()).get("owner").asString()).isEqualTo("Sam");
        // FR-34.1: Claude can set a task's energy, which the dashboard's Energy budget counts. Empty reads as Neutral.
        assertThat(result(tool(token, "get_item", Map.of("code", plan.taskCode()))).get("energy").asString()).isEqualTo("NEUTRAL");
        assertOk(tool(token, "update_task", Map.of("task", plan.taskCode(), "energy", "DRAIN")));
        assertThat(api(user, "/api/tasks/" + plan.taskId()).get("energyDemand").asString()).isEqualTo("DRAIN");
        assertThat(result(tool(token, "get_item", Map.of("code", plan.taskCode()))).get("energy").asString()).isEqualTo("DRAIN");
        assertError(tool(token, "update_task", Map.of("task", plan.taskCode(), "energy", "TIRED")), "energy");

        // AC-72.1-14: a start after the target is refused, from Claude and in the app.
        JsonNode late = tool(token, "update_step", Map.of("step", plan.stepCode(), "start_date", d(40)));
        assertError(late, "The start date must be on or before the target date.");
        assertError(tool(token, "update_task", Map.of("task", plan.taskCode(), "start_date", d(30))), "start date");
        send(post("/api/goals"), user.token(), Map.of("dreamId", plan.dreamId(), "title", "Bad dates", "priority", "MEDIUM",
                "status", "NOT_STARTED", "moonshot", false, "scheduleMode", "BOTTOM_UP", "startDate", d(10), "targetDate", d(5)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("The start date must be on or before the target date."));

        // AC-72.1-03: rename and make critical; nothing else changes.
        JsonNode renamed = tool(token, "update_goal", Map.of("goal", plan.goalCode(), "title", "Pass the AWS Associate exam",
                "priority", "CRITICAL"));
        assertThat(result(renamed).at("/changed").toString()).isEqualTo("[\"title\",\"priority\"]");
        assertThat(api(user, "/api/goals/" + plan.goalId()).get("targetDate").asString()).isEqualTo(d(90));
        assertThat(result(tool(token, "update_goal", Map.of("goal", plan.goalCode(), "priority", "CRITICAL"))).at("/note").asString())
                .contains("Nothing changed");

        // AC-72.1-04: completion with open work needs the user's agreement.
        assertThat(text(tool(token, "update_goal", Map.of("goal", plan.goalCode(), "status", "COMPLETED")))).isNotBlank();
        JsonNode override = tool(token, "update_goal", Map.of("goal", plan.goalCode(), "status", "COMPLETED", "confirm_override", true));
        assertOk(override);
        assertThat(result(override).at("/note").asString()).contains("manual override");
        assertThat(api(user, "/api/goals/" + plan.goalId()).get("manualProgressOverride").asBoolean()).isTrue();

        // A complex step with no tasks is prompted to be broken down; a wrong value lists the allowed ones.
        long bare = step(user.token(), plan.goalId(), "Write the rationale");
        String bareCode = api(user, "/api/steps/" + bare).get("code").asString();
        assertThat(result(tool(token, "update_step", Map.of("step", bareCode, "complex", true))).at("/next").asString())
                .contains("add_task");
        assertError(tool(token, "update_dream", Map.of("dream", plan.dreamCode(), "priority", "URGENT")), "must be one of");
        assertError(tool(token, "update_dream", Map.of("dream", plan.dreamCode(), "status", "ARCHIVED")), "archive_item");
        assertError(tool(token, "update_dream", Map.of("dream", plan.dreamCode(), "letter_rank", "AB")), "one letter");
    }

    @Test
    void claudeAddsAreasAndDreamsReordersMovesAndSetsProgress() throws Exception {
        User user = register("tree");
        Plan plan = plan(user);
        String token = connect(user, List.of("plan.read", "plan.write"), WRITE).access();

        JsonNode area = tool(token, "add_vision_area", Map.of("name", "Career", "priority", "HIGH"));
        assertOk(area);
        String areaCode = result(area).at("/added/code").asString();
        assertOk(tool(token, "update_vision_area", Map.of("area", areaCode, "description", "Work and growth", "status", "PAUSED")));
        assertError(tool(token, "update_vision_area", Map.of("area", areaCode, "status", "ARCHIVED")), "archive_item");

        JsonNode vague = tool(token, "add_dream", Map.of("vision_area", areaCode, "title", "Be better"));
        assertThat(result(vague).get("saved").asBoolean()).isFalse();
        assertThat(result(vague).at("/ask_the_user").toString()).contains("Why does this matter");
        JsonNode added = tool(token, "add_dream", Map.of("vision_area", areaCode, "title", "Become a senior Java backend developer",
                "why_important", "I want to lead important financial systems and support my family well.",
                "success_definition", "I hold a senior backend role at a bank.", "priority", "CRITICAL",
                "start_date", d(0), "target_date", d(300)));
        assertOk(added);
        assertThat(result(added).at("/added/start_date").asString()).isEqualTo(d(0));
        String newDream = result(added).at("/added/code").asString();
        assertThat(text(tool(token, "list_dreams", Map.of()))).contains(areaCode).contains(newDream);
        assertThat(text(tool(token, "get_item", Map.of("code", newDream)))).contains("senior backend role");

        // FR-72.1-08: reorder the steps of a goal.
        long second = step(user.token(), plan.goalId(), "Define the gap");
        String secondCode = api(user, "/api/steps/" + second).get("code").asString();
        JsonNode reordered = tool(token, "reorder", Map.of("parent", plan.goalCode(), "items", List.of(secondCode, plan.stepCode())));
        assertOk(reordered);
        assertThat(result(reordered).at("/order/0/code").asString()).isEqualTo(secondCode);
        assertError(tool(token, "reorder", Map.of("parent", plan.goalCode(), "items", List.of(secondCode))), "List every");
        assertError(tool(token, "reorder", Map.of("parent", plan.goalCode(), "items", List.of("S-999", secondCode))), "not one of");

        // AC-72.1-05: move a step to another dream's goal; a wrong parent kind is refused.
        long otherGoal = goal(user.token(), plan.dreamId());
        String otherGoalCode = api(user, "/api/goals/" + otherGoal).get("code").asString();
        JsonNode moved = tool(token, "move_item", Map.of("item", secondCode, "to", otherGoalCode));
        assertOk(moved);
        assertThat(api(user, "/api/steps/" + second).get("goalId").asLong()).isEqualTo(otherGoal);
        assertError(tool(token, "move_item", Map.of("item", secondCode, "to", plan.dreamCode())), "moves under a goal");
        // V115 (FR-115-04): it goes to the end there, and undoing the move gives it its old place back.
        Integer place = api(user, "/api/goals/" + plan.goalId()).get("sortOrder").asInt();
        long there = goal(user.token(), jdbcTemplate.queryForObject("select d.id from dreams d join app_users u on u.id = d.user_id "
                + "where d.code = ? and u.email = ?", Long.class, newDream, user.email()));
        assertOk(tool(token, "move_item", Map.of("item", plan.goalCode(), "to", newDream)));
        assertThat(api(user, "/api/goals/" + plan.goalId()).get("sortOrder").asInt())
                .isGreaterThan(api(user, "/api/goals/" + there).get("sortOrder").asInt());
        long move = result(tool(token, "list_my_changes", Map.of())).at("/changes/0/change_id").asLong();
        assertOk(tool(token, "undo_change", Map.of("change_id", move)));
        assertThat(api(user, "/api/goals/" + plan.goalId()).get("dreamId").asLong()).isEqualTo(plan.dreamId());
        assertThat(api(user, "/api/goals/" + plan.goalId()).get("sortOrder").asInt()).isEqualTo(place);

        // FR-72.1-07: custom progress, then follow the children again.
        JsonNode custom = tool(token, "set_progress", Map.of("item", plan.stepCode(), "percent", 35));
        assertOk(custom);
        assertThat(api(user, "/api/steps/" + plan.stepId()).get("progressCustom").asBoolean()).isTrue();
        assertOk(tool(token, "set_progress", Map.of("item", plan.stepCode(), "clear", true)));
        assertThat(api(user, "/api/steps/" + plan.stepId()).get("progressCustom").asBoolean()).isFalse();
        assertError(tool(token, "set_progress", Map.of("item", plan.taskCode(), "percent", 10)), "update_task");
        assertError(tool(token, "set_progress", Map.of("item", plan.stepCode(), "percent", 120)), "0 to 100");
        assertError(tool(token, "set_progress", Map.of("item", plan.stepCode())), "percent");
    }

    // ------------------------------------------------------------------ phase 2

    @Test
    void aTwelveMonthTimelineIsPreviewedOnceThenSavedAsOneBatch() throws Exception {
        User user = register("timeline");
        Plan plan = plan(user);
        long secondDream = dream(user.token(), "Become a DevOps engineer");
        String secondCode = api(user, "/api/dreams/" + secondDream).get("code").asString();
        String token = connect(user, List.of("plan.read", "plan.write"), WRITE).access();

        // AC-72.1-01: dates and priorities for two dreams, with new goals, in one preview.
        List<Map<String, Object>> changes = List.of(
                Map.of("item", plan.dreamCode(), "start_date", d(0), "target_date", d(180), "priority", "CRITICAL"),
                Map.of("item", secondCode, "start_date", d(181), "target_date", d(365), "priority", "HIGH"),
                Map.of("item", plan.goalCode(), "start_date", d(0), "target_date", d(60), "order", 1),
                Map.of("item", plan.taskCode(), "start_date", d(0), "due_date", d(5), "energy", "CHARGE"),
                Map.of("add_goal_to", secondCode, "title", "Learn Docker and Kubernetes", "start_date", d(181), "target_date", d(250)),
                Map.of("add_step_to", plan.goalCode(), "title", "Book the exam", "start_date", d(50), "target_date", d(55)),
                Map.of("add_task_to", plan.stepCode(), "title", "Save 15 articles", "due_date", d(10), "energy", "DRAIN"));
        JsonNode preview = tool(token, "preview_plan_changes", Map.of("changes", changes));
        assertOk(preview);
        JsonNode table = result(preview);
        assertThat(table.get("count").asInt()).isEqualTo(7);
        assertThat(table.at("/would_be_refused").size()).isZero();
        assertThat(table.at("/changes/0/changes/target_date").asString()).isEqualTo("(none) → " + d(180));
        assertThat(table.at("/changes/4/new").asString()).isEqualTo("goal");
        assertThat(table.at("/changes/3/changes/energy").asString()).isEqualTo("(none) → CHARGE");
        assertThat(table.at("/changes/6/energy").asString()).isEqualTo("DRAIN");
        // Nothing is saved by a preview.
        assertThat(api(user, "/api/dreams/" + plan.dreamId()).get("targetDate").isNull()).isTrue();
        assertThat(jdbcTemplate.queryForObject("select count(*) from goals g join app_users u on u.id = g.user_id "
                + "where g.title = 'Learn Docker and Kubernetes' and u.email = ?", Long.class, user.email()))
                .isZero();

        JsonNode applied = tool(token, "apply_plan_changes", Map.of("preview_id", table.get("preview_id").asString()));
        assertOk(applied);
        assertThat(result(applied).get("saved").asInt()).isEqualTo(7);
        assertThat(result(applied).get("undo").asString()).contains("undo_change");
        assertThat(api(user, "/api/dreams/" + secondDream).get("startDate").asString()).isEqualTo(d(181));
        assertThat(api(user, "/api/tasks/" + plan.taskId()).get("dueDate").asString()).isEqualTo(d(5));
        assertThat(api(user, "/api/tasks/" + plan.taskId()).get("energyDemand").asString()).isEqualTo("CHARGE");
        assertThat(jdbcTemplate.queryForObject("select t.energy_demand from task_items t join app_users u on u.id = t.user_id "
                + "where t.title = 'Save 15 articles' and u.email = ?", String.class, user.email()))
                .isEqualTo("DRAIN");
        assertThat(jdbcTemplate.queryForObject("select g.start_date from goals g join app_users u on u.id = g.user_id "
                + "where g.title = 'Learn Docker and Kubernetes' and u.email = ?", LocalDate.class, user.email())).isEqualTo(START.plusDays(181));
        assertThat(jdbcTemplate.queryForObject("select count(distinct batch_id) from connector_changes c join app_users u "
                + "on u.id = c.user_id where u.email = ? and batch_id is not null", Long.class, user.email())).isEqualTo(1);
        assertError(tool(token, "apply_plan_changes", Map.of("preview_id", table.get("preview_id").asString())), "already saved");

        // A preview lists refusals; V90 (FR-90-29): apply saves the other rows and says which were not saved.
        JsonNode bad = tool(token, "preview_plan_changes", Map.of("changes", List.of(
                Map.of("item", plan.goalCode(), "start_date", d(100), "target_date", d(10)),
                Map.of("item", plan.dreamCode(), "title", "Lead a platform team"))));
        assertThat(result(bad).at("/would_be_refused/0").asString()).contains(plan.goalCode()).contains("start date");
        JsonNode partly = tool(token, "apply_plan_changes", Map.of("preview_id", result(bad).get("preview_id").asString()));
        assertOk(partly);
        assertThat(result(partly).get("saved").asInt()).isEqualTo(1);
        assertThat(result(partly).at("/not_saved/0/code").asString()).isEqualTo(plan.goalCode());
        assertThat(result(partly).at("/not_saved/0/reason").asString()).contains("start date");
        assertThat(api(user, "/api/dreams/" + plan.dreamId()).get("title").asString()).isEqualTo("Lead a platform team");
        JsonNode onlyBad = tool(token, "preview_plan_changes", Map.of("changes", List.of(
                Map.of("item", plan.goalCode(), "start_date", d(100), "target_date", d(10)))));
        assertError(tool(token, "apply_plan_changes", Map.of("preview_id", result(onlyBad).get("preview_id").asString())), "Nothing was saved");

        // AC-72.1-11: a value changed in the app after the preview is never overwritten.
        JsonNode stale = tool(token, "preview_plan_changes", Map.of("changes", List.of(Map.of("item", plan.stepCode(), "priority", "LOW"))));
        send(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put("/api/v1/steps/" + plan.stepId()),
                user.token(), Map.of("goalId", plan.goalId(), "title", "A step", "owner", "Me", "sequenceNumber", 1, "priority", "HIGH", "status", "NOT_STARTED",
                        "complex", false)).andExpect(status().isOk());
        assertError(tool(token, "apply_plan_changes", Map.of("preview_id", result(stale).get("preview_id").asString())),
                plan.stepCode() + ": Changed since you approved");

        // An expired preview is refused; a made-up one is not found.
        JsonNode old = tool(token, "preview_plan_changes", Map.of("changes", List.of(Map.of("item", plan.dreamCode(), "priority", "LOW"))));
        jdbcTemplate.update("update connector_previews set expires_at = expires_at - interval '1' hour where preview_key = ?",
                result(old).get("preview_id").asString());
        assertError(tool(token, "apply_plan_changes", Map.of("preview_id", result(old).get("preview_id").asString())), "expired");
        assertError(tool(token, "apply_plan_changes", Map.of("preview_id", "pv_nothing")), "No preview");

        // Bad changes are refused before any preview.
        assertError(tool(token, "preview_plan_changes", Map.of("changes", List.of(Map.of("title", "x")))), "needs item");
        assertError(tool(token, "preview_plan_changes", Map.of("changes", List.of(Map.of("item", plan.goalCode(), "due_date", d(1))))),
                "target_date");
        assertError(tool(token, "preview_plan_changes", Map.of("changes", List.of(Map.of("add_task_to", plan.stepCode(), "title", "x")))),
                "due_date");
        assertError(tool(token, "preview_plan_changes", Map.of("changes", List.of(Map.of("item", plan.dreamCode(), "order", 0)))),
                "order starts at 1");
        assertError(tool(token, "preview_plan_changes", Map.of("changes", List.of(Map.of("item", plan.stepCode(), "energy", "DRAIN")))),
                "energy is set on a task");
    }

    @Test
    void shiftDatesPreviewsABranchAndDateProblemsAreListed() throws Exception {
        User user = register("shift");
        Plan plan = plan(user);
        String token = connect(user, List.of("plan.read", "plan.write"), WRITE).access();
        assertOk(tool(token, "update_goal", Map.of("goal", plan.goalCode(), "start_date", d(0), "target_date", d(30))));
        assertOk(tool(token, "update_step", Map.of("step", plan.stepCode(), "start_date", d(0), "target_date", d(20))));
        assertOk(tool(token, "update_task", Map.of("task", plan.taskCode(), "due_date", d(5))));

        // AC-72.1-06: push everything under the goal back by 30 days.
        JsonNode shift = tool(token, "shift_dates", Map.of("item", plan.goalCode(), "days", 30));
        assertOk(shift);
        assertThat(result(shift).get("count").asInt()).isEqualTo(3);
        assertOk(tool(token, "apply_plan_changes", Map.of("preview_id", result(shift).get("preview_id").asString())));
        assertThat(api(user, "/api/goals/" + plan.goalId()).get("targetDate").asString()).isEqualTo(d(60));
        assertThat(api(user, "/api/tasks/" + plan.taskId()).get("dueDate").asString()).isEqualTo(d(35));
        assertError(tool(token, "shift_dates", Map.of("item", plan.goalCode(), "days", 0)), "days must be");
        assertError(tool(token, "shift_dates", Map.of("item", plan.taskCode(), "days", 3)), "dream, goal or step");

        // FR-72.1-17: the dream has no dates; the goal starts before the dream once the dream has a start.
        assertOk(tool(token, "update_dream", Map.of("dream", plan.dreamCode(), "start_date", d(40), "target_date", d(200))));
        JsonNode problems = tool(token, "list_date_problems", Map.of());
        assertThat(text(problems)).contains(plan.goalCode() + "\"").contains("before " + plan.dreamCode());
    }

    // ------------------------------------------------------------------ phase 3

    @Test
    void claudeKeepsObstaclesHelpersPartnersMessagesReviewsAndProgressNotes() throws Exception {
        User user = register("records");
        Plan plan = plan(user);
        String token = connect(user, List.of("plan.read", "plan.write"), WRITE).access();
        JsonNode obstacle = tool(token, "add_obstacle", Map.of("task", plan.taskCode(), "title", "No access to journals", "type", "SYSTEM"));
        long obstacleId = result(obstacle).at("/added/id").asLong();
        JsonNode changed = tool(token, "update_obstacle", Map.of("obstacle_id", obstacleId, "severity", "HIGH",
                "solution", "Ask the library", "status", "IN_PROGRESS"));
        assertOk(changed);
        assertThat(result(changed).at("/updated/severity").asString()).isEqualTo("HIGH");

        JsonNode partner = tool(token, "add_partner", Map.of("name", "Dr Lim", "support_type", "MENTOR", "role", "Librarian",
                "related", plan.dreamCode()));
        assertOk(partner);
        String partnerCode = result(partner).at("/added/code").asString();
        assertOk(tool(token, "update_partner", Map.of("partner", partnerCode, "status", "CONTACTED", "email", "lim@example.com")));
        assertError(tool(token, "update_partner", Map.of("partner", partnerCode, "email", "not-an-email")), "email");
        assertError(tool(token, "update_partner", Map.of("partner", partnerCode, "related", "P-001")), "cannot be linked");

        JsonNode helper = tool(token, "add_helper", Map.of("name", "University library", "category", "SYSTEM", "kind", "ORGANIZATION",
                "partner", partnerCode, "obstacle_id", obstacleId));
        assertOk(helper);
        String helperCode = result(helper).at("/added/code").asString();
        assertThat(result(helper).at("/linked/helpers/0/code").asString()).isEqualTo(helperCode);
        assertOk(tool(token, "update_helper", Map.of("helper", helperCode, "details", "Opens at 8")));
        JsonNode asked = tool(token, "link_helper", Map.of("obstacle_id", obstacleId, "helper", helperCode, "help_status", "ASKED",
                "note", "Emailed on Monday"));
        assertThat(result(asked).at("/helpers/0/help_status").asString()).isEqualTo("ASKED");
        assertThat(result(tool(token, "link_helper", Map.of("obstacle_id", obstacleId, "helper", helperCode, "unlink", true)))
                .at("/helpers").size()).isZero();
        assertError(tool(token, "link_helper", Map.of("obstacle_id", obstacleId, "helper", helperCode, "unlink", true)), "not linked");

        JsonNode message = tool(token, "draft_message", Map.of("partner", partnerCode, "subject", "Library access",
                "request", "Could you give me a reader card?", "related", plan.goalCode()));
        assertOk(message);
        long messageId = result(message).at("/added/id").asLong();
        assertOk(tool(token, "update_message", Map.of("message_id", messageId, "hook", "We met at the fair")));
        JsonNode sent = tool(token, "mark_message_sent", Map.of("message_id", messageId, "follow_up_date", d(3)));
        assertThat(result(sent).at("/updated/status").asString()).isEqualTo("SENT");

        JsonNode review = tool(token, "add_review", Map.of("review_type", "WEEKLY", "summary", "Good week",
                "next_actions", "Book the exam", "related", plan.dreamCode()));
        assertOk(review);
        assertOk(tool(token, "update_review", Map.of("review_id", result(review).at("/added/id").asLong(), "lessons_learned", "Start earlier")));

        JsonNode note = tool(token, "add_progress_note", Map.of("task", plan.taskCode(), "progress", 50, "note", "Half the search done"));
        assertOk(note);
        assertThat(api(user, "/api/tasks/" + plan.taskId()).get("progressPercent").decimalValue()).isEqualByComparingTo("50");
    }

    // ------------------------------------------------------------------ phase 4

    @Test
    void archiveNeedsItsOwnPermissionShowsWhatGoesWithItAndCanBeRestored() throws Exception {
        User user = register("archive");
        Plan plan = plan(user);
        Tokens writeOnly = connect(user, List.of("plan.read", "plan.write"), "plan.read plan.write offline_access");
        assertThat(writeOnly.scope()).doesNotContain("plan.archive");
        assertThat(rpc(writeOnly.access(), "tools/list", Map.of()).at("/result/tools").values().stream().map(tool -> tool.get("name").asString()).toList())
                .contains("update_dream", "preview_plan_changes", "undo_change").doesNotContain("archive_item");
        // AC-72.1-08
        assertError(tool(writeOnly.access(), "archive_item", Map.of("item", plan.dreamCode())), "Archive and restore items");

        // Archive is never approved without write.
        Tokens readArchive = connect(user, List.of("plan.read", "plan.archive"), WRITE);
        assertThat(readArchive.scope()).doesNotContain("plan.archive");

        // AC-72.1-09
        Tokens full = connect(user, List.of("plan.read", "plan.write", "plan.archive"), WRITE);
        JsonNode tools = rpc(full.access(), "tools/list", Map.of());
        assertThat(tools.toString()).contains("archive_item");
        JsonNode first = tool(full.access(), "archive_item", Map.of("item", plan.dreamCode()));
        assertThat(result(first).get("archived").asBoolean()).isFalse();
        assertThat(result(first).at("/goes_with_it/goals").asInt()).isEqualTo(1);
        assertThat(api(user, "/api/dreams/" + plan.dreamId()).get("archived").asBoolean()).isFalse();
        JsonNode confirmed = tool(full.access(), "archive_item", Map.of("item", plan.dreamCode(), "confirmed", true, "reason", "Not now"));
        assertOk(confirmed);
        assertThat(api(user, "/api/dreams/" + plan.dreamId()).get("archived").asBoolean()).isTrue();
        assertError(tool(full.access(), "archive_item", Map.of("item", plan.dreamCode(), "confirmed", true)), "already archived");
        assertOk(tool(full.access(), "restore_item", Map.of("item", plan.dreamCode())));
        assertThat(api(user, "/api/dreams/" + plan.dreamId()).get("archived").asBoolean()).isFalse();
        assertError(tool(full.access(), "restore_item", Map.of("item", plan.dreamCode())), "not archived");

        // Items without a code are found by kind and id.
        Plan fresh = plan(user);
        JsonNode obstacle = tool(full.access(), "add_obstacle", Map.of("step", fresh.stepCode(), "title", "No time", "type", "TIME"));
        long obstacleId = result(obstacle).at("/added/id").asLong();
        assertOk(tool(full.access(), "archive_item", Map.of("kind", "obstacle", "id", obstacleId)));
        assertError(tool(full.access(), "archive_item", Map.of("kind", "obstacle")), "kind and id");
    }

    @Test
    void changesAreUndoneFromClaudeOrConnectedAppsButNeverOverALaterChange() throws Exception {
        User user = register("undo");
        Plan plan = plan(user);
        String token = connect(user, List.of("plan.read", "plan.write"), WRITE).access();
        assertOk(tool(token, "update_goal", Map.of("goal", plan.goalCode(), "title", "First title", "target_date", d(30))));
        JsonNode changes = tool(token, "list_my_changes", Map.of());
        long changeId = result(changes).at("/changes/0/change_id").asLong();
        assertThat(result(changes).at("/changes/0/fields").toString()).contains("title").contains("target_date");
        assertThat(result(changes).at("/changes/0/can_undo").asBoolean()).isTrue();

        // AC-72.1-07: a newer change is named and blocks the undo.
        assertOk(tool(token, "update_goal", Map.of("goal", plan.goalCode(), "title", "Second title")));
        long newer = result(tool(token, "list_my_changes", Map.of())).at("/changes/0/change_id").asLong();
        assertError(tool(token, "undo_change", Map.of("change_id", changeId)), "change " + newer);
        assertOk(tool(token, "undo_change", Map.of("change_id", newer)));
        assertThat(api(user, "/api/goals/" + plan.goalId()).get("title").asString()).isEqualTo("First title");
        assertError(tool(token, "undo_change", Map.of("change_id", newer)), "already undone");
        JsonNode undone = tool(token, "undo_change", Map.of("change_id", changeId));
        assertOk(undone);
        JsonNode goal = api(user, "/api/goals/" + plan.goalId());
        assertThat(goal.get("title").asString()).isEqualTo("A goal");
        assertThat(goal.get("targetDate").isNull()).isTrue();

        // A change made in the app since blocks the undo too (BR-72.1-06).
        assertOk(tool(token, "update_step", Map.of("step", plan.stepCode(), "title", "Changed by Claude")));
        long stepChange = result(tool(token, "list_my_changes", Map.of())).at("/changes/0/change_id").asLong();
        send(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put("/api/v1/steps/" + plan.stepId()), user.token(),
                Map.of("goalId", plan.goalId(), "title", "Changed in the app", "owner", "Me", "sequenceNumber", 1, "complex", false,
                        "priority", "MEDIUM", "status", "NOT_STARTED")).andExpect(status().isOk());
        assertError(tool(token, "undo_change", Map.of("change_id", stepChange)), "changed in the app since (title)");

        // Order, progress, adds and a whole timeline are undone from Connected apps.
        long second = step(user.token(), plan.goalId(), "Second step");
        String secondCode = api(user, "/api/steps/" + second).get("code").asString();
        assertOk(tool(token, "reorder", Map.of("parent", plan.goalCode(), "items", List.of(secondCode, plan.stepCode()))));
        assertOk(tool(token, "set_progress", Map.of("item", plan.goalCode(), "percent", 70)));
        assertOk(tool(token, "add_goal", Map.of("dream", plan.dreamCode(), "title", "Added by Claude")));
        JsonNode preview = tool(token, "preview_plan_changes", Map.of("changes", List.of(
                Map.of("item", plan.dreamCode(), "target_date", d(100)),
                Map.of("add_goal_to", plan.dreamCode(), "title", "From the timeline"))));
        assertOk(tool(token, "apply_plan_changes", Map.of("preview_id", result(preview).get("preview_id").asString())));

        JsonNode status = objectMapper.readTree(mockMvc.perform(get("/api/v1/connector/status")
                        .header("Authorization", "Bearer " + user.token()))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
        JsonNode timeline = null;
        for (JsonNode change : status.get("recentChanges")) {
            if (!change.get("batchId").isNull() && timeline == null) {
                timeline = change;
            }
        }
        assertThat(timeline).isNotNull();
        assertThat(timeline.get("canUndo").asBoolean()).isTrue();
        User stranger = register("undo-stranger");
        mockMvc.perform(post("/api/v1/connector/changes/" + timeline.get("id").asLong() + "/undo")
                        .header("Authorization", "Bearer " + stranger.token()))
                .andExpect(status().isNotFound());
        mockMvc.perform(post("/api/v1/connector/changes/" + timeline.get("id").asLong() + "/undo")
                        .header("Authorization", "Bearer " + user.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.changes").value(2));
        assertThat(api(user, "/api/dreams/" + plan.dreamId()).get("targetDate").isNull()).isTrue();
        assertThat(jdbcTemplate.queryForObject("select archived from goals where title = 'From the timeline'", Boolean.class)).isTrue();

        for (JsonNode change : status.get("recentChanges")) {
            if (change.get("batchId").isNull() && change.get("canUndo").asBoolean()
                    && List.of("added", "progress", "reordered").contains(change.get("action").asString())) {
                mockMvc.perform(post("/api/v1/connector/changes/" + change.get("id").asLong() + "/undo")
                                .header("Authorization", "Bearer " + user.token()))
                        .andExpect(status().isOk());
            }
        }
        assertThat(jdbcTemplate.queryForObject("select archived from goals where title = 'Added by Claude'", Boolean.class)).isTrue();
        assertThat(api(user, "/api/goals/" + plan.goalId()).get("progressCustom").asBoolean()).isFalse();
        assertThat(api(user, "/api/steps/" + plan.stepId()).get("sequenceNumber").asInt()).isEqualTo(1);

        // Older than 7 days, or Today's focus, cannot be undone.
        jdbcTemplate.update("update connector_changes set changed_at = changed_at - interval '8' day where id = ?", stepChange);
        assertError(tool(token, "undo_change", Map.of("change_id", stepChange)), "last 7 days");
        assertOk(tool(token, "add_to_today", Map.of("items", List.of(plan.taskCode()))));
        long focused = result(tool(token, "list_my_changes", Map.of())).at("/changes/0/change_id").asLong();
        assertError(tool(token, "undo_change", Map.of("change_id", focused)), "Today");
    }

    @Test
    void anotherUsersItemsCannotBeChangedMovedIntoArchivedOrUndone() throws Exception {
        User owner = register("owner72");
        Plan theirs = plan(owner);
        User stranger = register("stranger72");
        Plan mine = plan(stranger);
        String token = connect(stranger, List.of("plan.read", "plan.write", "plan.archive"), WRITE).access();
        // AC-72.1-10, NFR-72.1-01: ids of another person's items are not found; codes only reach one's own.
        assertError(tool(token, "update_dream", Map.of("dream", String.valueOf(theirs.dreamId()), "title", "Mine now")), "");
        assertError(tool(token, "move_item", Map.of("item", mine.stepCode(), "to", String.valueOf(theirs.goalId()))), "");
        assertError(tool(token, "archive_item", Map.of("kind", "dream", "id", theirs.dreamId(), "confirmed", true)), "");
        assertError(tool(token, "preview_plan_changes", Map.of("changes", List.of(
                Map.of("add_goal_to", String.valueOf(theirs.dreamId()), "title", "Sneaky")))), "");
        assertThat(api(owner, "/api/dreams/" + theirs.dreamId()).get("title").asString()).isEqualTo("Lead a backend team");
        assertThat(api(owner, "/api/dreams/" + theirs.dreamId()).get("archived").asBoolean()).isFalse();
        String ownerToken = connect(owner, List.of("plan.read", "plan.write"), WRITE).access();
        assertOk(tool(ownerToken, "update_goal", Map.of("goal", theirs.goalCode(), "title", "Owner change")));
        long ownerChange = result(tool(ownerToken, "list_my_changes", Map.of())).at("/changes/0/change_id").asLong();
        assertError(tool(token, "undo_change", Map.of("change_id", ownerChange)), "No change");
    }

    /** V102 (FR-102-11, AC-102-18): the numbers of the app, a question for older records, and undo of both. */
    @Test
    void restoreBringsBackTheGroupAndAsksForOlderRecords() throws Exception {
        User user = register("restore-group");
        Plan plan = plan(user);
        String token = connect(user, List.of("plan.read", "plan.write", "plan.archive"), WRITE).access();
        List<String> all = List.of("/api/goals/" + plan.goalId(), "/api/steps/" + plan.stepId(), "/api/tasks/" + plan.taskId());

        JsonNode archived = result(tool(token, "archive_item", Map.of("item", plan.goalCode(), "confirmed", true, "reason", "Not now")));
        assertThat(archived.get("undo").asString()).contains("all of it");
        JsonNode numbers = api(user, "/api/goals/" + plan.goalId() + "/restore-impact").get("comesBack");
        JsonNode restored = result(tool(token, "restore_item", Map.of("item", plan.goalCode())));
        assertThat(restored.get("came_back")).isEqualTo(numbers);
        assertThat(numbers.get("goals").asInt() + numbers.get("steps").asInt() + numbers.get("tasks").asInt()).isEqualTo(3);
        assertArchived(user, all, false);

        // Undo of the restore archives the same records with their reason; undo of the archive brings all of them back.
        long restoreId = result(tool(token, "list_my_changes", Map.of())).at("/changes/0/change_id").asLong();
        assertOk(tool(token, "undo_change", Map.of("change_id", restoreId)));
        assertArchived(user, all, true);
        assertThat(api(user, all.get(2)).get("archiveReason").asString()).isEqualTo("Not now");
        JsonNode task = result(tool(token, "restore_item", Map.of("item", plan.taskCode())));
        assertThat(task.has("still_archived")).isFalse();

        // An archive undone after a part came back in the app brings back the rest too.
        result(tool(token, "archive_item", Map.of("item", plan.goalCode(), "confirmed", true)));
        long archiveId = result(tool(token, "list_my_changes", Map.of())).at("/changes/0/change_id").asLong();
        send(post("/api/goals/" + plan.goalId() + "/restore"), user.token(), Map.of()).andExpect(status().isNoContent());
        send(post("/api/steps/" + plan.stepId() + "/archive"), user.token(), Map.of()).andExpect(status().isNoContent());
        send(post("/api/steps/" + plan.stepId() + "/restore"), user.token(), Map.of()).andExpect(status().isNoContent());
        assertOk(tool(token, "undo_change", Map.of("change_id", archiveId)));
        assertArchived(user, all, false);

        // A record from before V102: it answers with the numbers and does not decide.
        assertOk(tool(token, "archive_item", Map.of("item", plan.goalCode(), "confirmed", true)));
        for (String table : List.of("goals", "vision_steps", "task_items")) {
            jdbcTemplate.update("update " + table + " set archive_group = null");
        }
        JsonNode asked = result(tool(token, "restore_item", Map.of("item", plan.goalCode())));
        assertThat(asked.get("restored").asBoolean(true)).isFalse();
        assertThat(asked.at("/also_archived_under_it/steps").asInt()).isEqualTo(1);
        assertThat(asked.at("/also_archived_under_it/tasks").asInt()).isEqualTo(1);
        assertArchived(user, all, true);
        assertThat(result(tool(token, "restore_item", Map.of("item", plan.goalCode(), "include_below", true))).at("/came_back/tasks").asInt()).isEqualTo(1);
        assertArchived(user, all, false);
    }

    private void assertArchived(User user, List<String> paths, boolean archived) throws Exception {
        for (String path : paths) {
            assertThat(api(user, path).get("archived").asBoolean()).as(path).isEqualTo(archived);
        }
    }

    // ------------------------------------------------------------------ helpers

    private record User(String token, String email) {
    }

    private record Tokens(String access, String scope) {
    }

    private record Plan(long dreamId, String dreamCode, long goalId, String goalCode, long stepId, String stepCode,
                        long taskId, String taskCode) {
    }

    private static String d(int days) {
        return START.plusDays(days).toString();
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
                        .content(json(Map.of("fullName", "V72 Test User", "email", email, "password", PASSWORD))))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return new User(objectMapper.readTree(content).get("token").asString(), email);
    }
}
