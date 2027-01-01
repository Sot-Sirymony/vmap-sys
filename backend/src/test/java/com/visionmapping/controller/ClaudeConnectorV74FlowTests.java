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
 * V74 (BRD V74.0.0): the connector gaps. Bigger previews with bulk records and
 * outside plans (phase 2), checks and matches (phase 3), calendar, email-ready
 * and changes since (phase 4), resources, prompts, completion and structured
 * output (phase 5), the sharing and criticism permissions (phase 6) and the
 * three growth systems (phase 7). Still 54 tools (D-74-01).
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ClaudeConnectorV74FlowTests {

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

    // ------------------------------------------------------------------ phase 2

    @Test
    void anOutsidePlanComesInThroughOnePreviewAndOneUndo() throws Exception {
        User user = register("outside");
        Plan plan = plan(user);
        String token = connect(user, List.of("plan.read", "plan.write"), ALL).access();
        String area = api(user, "/api/dreams/" + plan.dreamId()).get("visionAreaId").asString();
        String areaCode = api(user, "/api/vision-areas/" + area).get("code").asString();

        List<Object> changes = new ArrayList<>();
        changes.add(Map.of("add_dream_to", areaCode, "ref", "d1", "title", "Run a half marathon", "target_date",
                START.plusMonths(6).toString()));
        changes.add(Map.of("add_goal_to", "new:d1", "ref", "g1", "title", "Build a base"));
        changes.add(Map.of("add_step_to", "new:g1", "ref", "s1", "title", "Run three times a week"));
        changes.add(Map.of("add_task_to", "new:s1", "title", "Buy shoes", "due_date", START.plusDays(3).toString()));
        // FR-74-10: an item whose title already sits under the same parent is matched, not added again.
        changes.add(Map.of("add_step_to", plan.goalCode(), "title", "search literature"));
        // FR-74-09: a bulk record in the same preview.
        changes.add(Map.of("add_record", Map.of("kind", "milestone", "parent", plan.dreamCode(),
                "fields", Map.of("title", "First 5 km", "achieved_on", START.toString()))));

        JsonNode preview = result(tool(token, "preview_plan_changes", Map.of("changes", changes)));
        assertThat(preview.get("would_be_refused").size()).as(preview.toString()).isZero();
        assertThat(preview.toString()).contains("already_there").contains("milestone");
        JsonNode applied = result(tool(token, "apply_plan_changes", Map.of("preview_id", preview.get("preview_id").asString())));
        assertThat(applied.get("added").size()).as(applied.toString()).isEqualTo(5);
        assertThat(text(tool(token, "find_items", Map.of("query", "Buy shoes")))).contains("Buy shoes");
        assertThat(text(tool(token, "list_records", Map.of("kind", "milestone")))).contains("First 5 km");

        // One undo takes the whole batch back.
        assertOk(tool(token, "undo_change", Map.of("change_id", changeId(token, "apply_plan_changes"))));
        assertThat(text(tool(token, "find_items", Map.of("query", "Buy shoes")))).doesNotContain("Buy shoes");

        // A parent ref no earlier row gave, a duplicate ref, and a kind that is not bulk are refused.
        assertError(tool(token, "preview_plan_changes", Map.of("changes", List.of(Map.of("add_goal_to", "new:zz", "title", "X")))),
                "no earlier row");
        assertError(tool(token, "preview_plan_changes", Map.of("changes", List.of(
                Map.of("add_goal_to", plan.dreamCode(), "ref", "a", "title", "X"),
                Map.of("add_goal_to", plan.dreamCode(), "ref", "a", "title", "Y")))), "Two rows");
        assertError(tool(token, "preview_plan_changes", Map.of("changes", List.of(Map.of("add_record",
                Map.of("kind", "issue_report", "fields", Map.of()))))), "cannot be added in a preview");
        assertError(tool(token, "preview_plan_changes", Map.of("changes", List.of(Map.of("add_dream_to", areaCode,
                "title", "X", "due_date", START.toString())))), "target_date");
    }

    // ------------------------------------------------------------------ phase 3 and 4

    @Test
    void checksMatchesCalendarAndChangesSince() throws Exception {
        User user = register("views");
        Plan plan = plan(user);
        String token = connect(user, List.of("plan.read", "plan.write"), ALL).access();

        JsonNode dream = result(tool(token, "get_insight", Map.of("view", "check_item", "id", plan.dreamCode()))).get("data");
        assertThat(dream.get("verdict").asString()).isIn("pass", "warn", "fail");
        assertThat(dream.has("ask_the_user")).isTrue();
        JsonNode task = result(tool(token, "get_insight", Map.of("view", "check_item", "id", plan.taskCode()))).get("data");
        assertThat(task.get("verdict").asString()).isIn("pass", "warn");
        JsonNode draft = result(tool(token, "get_insight", Map.of("view", "check_item", "type", "dream",
                "draft", Map.of("title", "Be happy")))).get("data");
        assertThat(draft.get("verdict").asString()).isEqualTo("fail");

        assertOk(tool(token, "get_insight", Map.of("view", "support_match", "type", "KNOWLEDGE")));
        assertOk(tool(token, "get_insight", Map.of("view", "priorities")));
        assertOk(tool(token, "get_insight", Map.of("view", "daily_routine")));
        assertOk(tool(token, "get_insight", Map.of("view", "growth_settings")));
        assertOk(tool(token, "get_insight", Map.of("view", "time_check")));
        JsonNode since = result(tool(token, "get_insight", Map.of("view", "changes_since", "since", "last_visit"))).get("data");
        assertThat(since.toString()).contains("Search Google Scholar");

        JsonNode calendar = result(tool(token, "get_insight", Map.of("view", "calendar", "from", START.toString(),
                "to", START.plusDays(30).toString()))).get("data");
        assertThat(calendar.toString()).contains(plan.taskCode());
        JsonNode file = result(tool(token, "export_file", Map.of("what", "calendar", "from", START.toString(),
                "to", START.plusDays(30).toString())));
        String path = URI.create(file.get("download_url").asString()).getPath();
        String ics = mockMvc.perform(get(path)).andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        assertThat(ics).contains("BEGIN:VCALENDAR").contains("UID:vms-").contains("@visionmapping");
        // FR-74-19: the account file holds reflections, so it needs that permission.
        assertError(tool(token, "export_file", Map.of("what", "account")), "reflections");

        // FR-74-51: the next dream step comes first on Today.
        assertThat(result(tool(token, "get_today", Map.of())).has("next_dream_step")).isTrue();
    }

    @Test
    void messagesComeEmailReadyFromATemplate() throws Exception {
        User user = register("email");
        Plan plan = plan(user);
        String token = connect(user, List.of("plan.read", "plan.write"), ALL).access();
        JsonNode partner = result(tool(token, "add_partner", Map.of("name", "Dara", "email", "dara@example.com",
                "support_type", "MENTOR", "brings", "Race experience", "i_offer", "Help with the club website")));
        String partnerCode = partner.at("/added/code").asString();
        JsonNode drafted = result(tool(token, "draft_message", Map.of("partner", partnerCode, "subject", "Training plan",
                "template", "request", "request", "Thirty minutes to review my plan", "related", plan.goalCode())));
        assertThat(drafted.at("/email_ready/to").asString()).isEqualTo("dara@example.com");
        assertThat(drafted.at("/email_ready/mailto").asString()).startsWith("mailto:");
        assertThat(drafted.at("/email_ready/body").asString()).contains("Thirty minutes");
    }

    // ------------------------------------------------------------------ phase 5

    @Test
    void resourcesPromptsCompletionAndStructuredOutput() throws Exception {
        User user = register("resources");
        Plan plan = plan(user);
        String token = connect(user, List.of("plan.read"), ALL).access();

        JsonNode init = rpc(token, "initialize", Map.of("protocolVersion", "2025-06-18"));
        assertThat(init.at("/result/capabilities/resources").isObject()).isTrue();
        assertThat(init.at("/result/capabilities/completions").isObject()).isTrue();

        JsonNode resources = rpc(token, "resources/list", Map.of()).at("/result/resources");
        assertThat(resources.size()).isEqualTo(10);
        assertThat(resources.toString()).doesNotContain(user.email());
        for (JsonNode resource : resources) {
            JsonNode read = rpc(token, "resources/read", Map.of("uri", resource.get("uri").asString()));
            assertThat(read.at("/result/contents/0/text").asString()).as(resource.get("uri").asString()).isNotBlank();
        }
        assertThat(rpc(token, "resources/read", Map.of("uri", "vms://growth/six-chains")).at("/result/contents/0/text").asString())
                .contains("Fear of failure").contains("not therapy");
        assertThat(rpc(token, "resources/templates/list", Map.of()).at("/result/resourceTemplates").size()).isEqualTo(3);
        assertThat(rpc(token, "resources/read", Map.of("uri", "vms://plan/" + plan.dreamCode())).at("/result/contents/0/text")
                .asString()).contains("Search literature");
        assertThat(rpc(token, "resources/read", Map.of("uri", "vms://today")).at("/result/contents/0/text").asString()).isNotBlank();
        assertThat(rpc(token, "resources/read", Map.of("uri", "vms://week")).at("/result/contents/0/text").asString()).isNotBlank();
        assertThat(rpc(token, "resources/read", Map.of("uri", "vms://nothing")).at("/error/code").asInt()).isEqualTo(-32002);

        JsonNode completion = rpc(token, "completion/complete", Map.of("ref", Map.of("type", "ref/prompt", "name", "plan_12_months"),
                "argument", Map.of("name", "dream", "value", "lead")));
        assertThat(completion.at("/result/completion/values").toString()).contains(plan.dreamCode());
        for (String argument : List.of("goal", "step", "task", "partner", "colour")) {
            assertThat(rpc(token, "completion/complete", Map.of("argument", Map.of("name", argument, "value", "")))
                    .at("/result/completion/values").isArray()).isTrue();
        }

        JsonNode tools = rpc(token, "tools/list", Map.of()).at("/result/tools");
        assertThat(tools.size()).isLessThan(60);
        int structured = 0;
        for (JsonNode tool : tools) {
            if (tool.has("outputSchema")) {
                structured++;
            }
        }
        // V90: get_plan_batch too.
        assertThat(structured).isEqualTo(8);
        assertThat(tool(token, "get_today", Map.of()).at("/result/structuredContent").isObject()).isTrue();
        assertThat(tool(token, "list_dreams", Map.of()).at("/result/structuredContent").isObject()).isTrue();

        JsonNode prompts = rpc(token, "prompts/list", Map.of()).at("/result/prompts");
        List<String> names = new ArrayList<>();
        prompts.forEach(prompt -> names.add(prompt.get("name").asString()));
        assertThat(names).contains("get_unstuck", "clarify_dream", "break_down", "partner_outreach", "plan_my_week",
                "bring_in_my_plan", "wisdom_morning", "wisdom_evening", "mentoring_session", "chain_cutting_week",
                "growth_weekly_review", "growth_monthly_review");
        JsonNode unstuck = rpc(token, "prompts/get", Map.of("name", "get_unstuck", "arguments", Map.of("item", plan.taskCode())));
        assertThat(unstuck.at("/result/messages/0/content/text").asString()).contains(plan.taskCode()).contains("Ask me before");
    }

    // ------------------------------------------------------------------ phase 6

    @Test
    void sharingAndCriticismNeedTheirOwnBoxesAndCanBeStopped() throws Exception {
        User user = register("scopes");
        consent(user);
        Plan plan = plan(user);
        // Without plan.write, sharing is dropped; without reflections, criticism is dropped.
        Tokens readOnly = connect(user, List.of("plan.read", "sharing", "criticism"), ALL);
        assertThat(readOnly.scope()).doesNotContain("sharing").doesNotContain("criticism");

        Tokens full = connect(user, List.of("plan.read", "plan.write", "reflections", "sharing", "criticism"), ALL);
        assertThat(full.scope()).contains("sharing").contains("criticism");
        String token = full.access();
        JsonNode linkCall = tool(token, "run_action", Map.of("kind", "plan_share", "action", "create_link",
                "inputs", Map.of("dream", plan.dreamCode())));
        assertOk(linkCall);
        JsonNode link = result(linkCall);
        assertThat(link.toString()).contains("/shared/");
        // FR-74-50: who said it is never sent, so Claude may not set it.
        assertError(tool(token, "add_record", Map.of("kind", "criticism_entry", "fields", Map.of(
                "what_said", "Too ambitious", "source", "My uncle"))), "no field Claude may set named source");
        JsonNode entryCall = tool(token, "add_record", Map.of("kind", "criticism_entry", "fields", Map.of(
                "what_said", "Too ambitious", "useful_part", "Start smaller")));
        assertOk(entryCall);
        assertThat(result(entryCall).has("source")).isFalse();

        JsonNode status = api(user, "/api/v1/connector/status");
        long grantId = -1;
        for (JsonNode app : status.get("apps")) {
            if (app.get("scopes").toString().contains("criticism")) {
                grantId = app.get("id").asLong();
            }
        }
        assertThat(grantId).isPositive();
        mockMvc.perform(delete("/api/v1/connector/grants/" + grantId + "/criticism").header("Authorization", "Bearer " + user.token()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.scopes").value(org.hamcrest.Matchers.not(
                        org.hamcrest.Matchers.hasItem("criticism"))));
        mockMvc.perform(delete("/api/v1/connector/grants/" + grantId + "/sharing").header("Authorization", "Bearer " + user.token()))
                .andExpect(status().isOk());
        User other = register("intruder");
        mockMvc.perform(delete("/api/v1/connector/grants/" + grantId + "/sharing").header("Authorization", "Bearer " + other.token()))
                .andExpect(status().isNotFound());
        mockMvc.perform(delete("/api/v1/connector/grants/" + grantId + "/criticism").header("Authorization", "Bearer " + other.token()))
                .andExpect(status().isNotFound());

        JsonNode coverage = api(user, "/api/v1/connector/coverage");
        assertThat(coverage.get("resources").size()).isEqualTo(13);
        assertThat(coverage.get("prompts").size()).isEqualTo(20);
        assertThat(coverage.get("growth").size()).isEqualTo(3);
        assertThat(coverage.get("growth").toString()).contains("\"change\"").contains("\"read\"");
    }

    // ------------------------------------------------------------------ phase 7

    @Test
    void theGrowthSystemsAreReachable() throws Exception {
        User user = register("growth");
        consent(user);
        Plan plan = plan(user);
        String token = connect(user, List.of("plan.read", "plan.write", "reflections"), ALL).access();

        JsonNode verse = result(tool(token, "add_record", Map.of("kind", "verse", "fields", Map.of("reference", "Proverbs 4:23",
                "own_words", "Guard what you let in."))));
        assertThat(verse.toString()).contains("Proverbs 4:23");
        List<Integer> answers = new ArrayList<>();
        for (int i = 0; i < 18; i++) {
            answers.add(i < 3 ? 9 : 4);
        }
        JsonNode check = result(tool(token, "add_record", Map.of("kind", "chain_full_check", "fields", Map.of("answers", answers))));
        assertThat(check.toString()).contains("not therapy");
        assertError(tool(token, "add_record", Map.of("kind", "chain_full_check", "fields", Map.of("answers", answers))), "opens on");
        assertOk(tool(token, "update_record", Map.of("kind", "passion_check", "fields", Map.of("energy", 2,
                "why_matters", "It keeps me healthy"))));
        JsonNode gap = tool(token, "add_record", Map.of("kind", "goal_gap", "parent", plan.goalCode(),
                "fields", Map.of("gap_type", "SKILL", "description", "Learn interval training")));
        assertOk(gap);
        assertOk(tool(token, "update_step", Map.of("step", plan.stepCode(), "backup_path", "Ask the library",
                "switch_trigger", "No access by May")));
        assertOk(tool(token, "get_record", Map.of("kind", "daily_plan_parts", "id", LocalDate.now().toString())));
        assertOk(tool(token, "get_record", Map.of("kind", "monthly_check")));
        assertOk(tool(token, "list_records", Map.of("kind", "chain_plan")));
        assertOk(tool(token, "get_record", Map.of("kind", "today_preferences")));
        assertOk(tool(token, "get_insight", Map.of("view", "growth_dashboard")));

        // Criticism stays out without its own box.
        assertThat(text(tool(token, "describe_kinds", Map.of()))).doesNotContain("criticism_entry");
        assertError(tool(token, "list_records", Map.of("kind", "criticism_entry")), "criticism");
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
                        .content(json(Map.of("fullName", "V74 Test User", "email", email, "password", PASSWORD))))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return new User(objectMapper.readTree(content).get("token").asString(), email);
    }
}
