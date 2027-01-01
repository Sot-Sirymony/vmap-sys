package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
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
import tools.jackson.databind.node.ObjectNode;

/**
 * V149 (BRD V149): Build my plan by conversation (phases 1 and 2), the plan's
 * one-press actions (phase 3) and the strengths and restore gaps (phase 4).
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ClaudeConnectorV149FlowTests {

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

    @Test
    void aPlanIsBuiltChangedCheckedAddedAndTakenBack() throws Exception {
        User user = register("build");
        Plan plan = plan(user);
        String token = connect(user, SCOPES, ALL).access();
        String dream = plan.dreamCode();

        String goal = key(build(token, dream, "add_goal", Map.of("items", List.of(Map.of("title", "Publish a concept note",
                "success_criteria", "Sent to a mentor", "target_date", START.plusDays(60).toString())))));
        String step = key(build(token, dream, "add_step", Map.of("goal", goal, "items", List.of(Map.of("title", "Define the gap",
                "owner", "Me", "target_date", START.plusDays(30).toString(), "resources", "Library", "estimated_hours", 4)))));
        String task = key(build(token, dream, "add_task", Map.of("step", step, "items", List.of(Map.of("title", "Read 5 papers",
                "due_date", START.plusDays(10).toString())))));
        String spare = key(build(token, dream, "add_task", Map.of("step", step, "items", List.of(Map.of("title", "Spare")))));

        // A cost typed in the app stays through Claude's edits and never leaves (BR-149-02).
        JsonNode stored = api(user, "/api/v1/ai/plan/drafts/" + plan.dreamId());
        ObjectNode content = (ObjectNode) stored.get("content");
        ((ObjectNode) content.at("/goals/0/steps/0")).put("estimatedCost", 125);
        send(put("/api/v1/ai/plan/drafts/" + plan.dreamId()), user.token(), Map.of("stage", "TASKS", "content", content))
                .andExpect(status().isOk());

        JsonNode edited = build(token, dream, "update_item", Map.of("key", step, "fields",
                Map.of("title", "Define the research gap", "resources", "")));
        assertThat(edited.toString()).contains("Define the research gap").doesNotContain("Library").doesNotContain("estimated_cost");
        assertThat(api(user, "/api/v1/ai/plan/drafts/" + plan.dreamId()).at("/content/goals/0/steps/0/estimatedCost").asInt())
                .isEqualTo(125);
        build(token, dream, "remove_item", Map.of("key", spare));

        assertError(run(token, "plan_draft", plan.dreamId(), "update_item", Map.of("key", task, "fields", Map.of("deadline", "x"))),
                "no field named deadline");
        assertError(run(token, "plan_draft", plan.dreamId(), "add_task",
                Map.of("step", step, "items", List.of(Map.of("title", "T", "priority", "URGENT")))), "priority");
        JsonNode read = result(tool(token, "get_record", Map.of("kind", "plan_draft", "id", dream)));
        assertThat(read.at("/content/goals/0/steps/0/tasks")).hasSize(1);
        assertThat(read.toString()).doesNotContain("deadline").doesNotContain("estimated_cost");

        // The task has no owner yet: the rules say so and the add is refused (AC-149-04).
        JsonNode check = planView(token, dream, "check");
        assertThat(check.at("/value/problems").toString()).contains("MUST").contains(task);
        assertError(run(token, "plan_draft", plan.dreamId(), "add_to_plan", Map.of()), "Fix this before saving");
        build(token, dream, "update_item", Map.of("key", task, "fields", Map.of("owner", "Me")));
        planView(token, dream, "load");
        planView(token, dream, "dates");

        List<Map<String, Object>> keep = new ArrayList<>();
        planView(token, dream, "check").at("/value/problems").forEach(problem -> {
            if ("SHOULD".equals(problem.get("level").asString())) {
                keep.add(problem.has("item_key")
                        ? Map.of("rule", problem.get("rule").asString(), "kind", problem.get("kind").asString(),
                                "item_key", problem.get("item_key").asString())
                        : Map.of("rule", problem.get("rule").asString(), "kind", problem.get("kind").asString()));
            }
        });
        JsonNode added = build(token, dream, "add_to_plan", Map.of("keep", keep));
        assertThat(added.at("/goals")).hasSize(1);
        assertThat(added.at("/tasks")).hasSize(1);
        assertThat(api(user, "/api/tasks").toString()).contains("Read 5 papers");
        assertThat(planView(token, dream, "last_add").at("/value/tasks").asInt()).isEqualTo(1);
        build(token, dream, "undo_last_add", Map.of());
        assertThat(api(user, "/api/tasks").toString()).doesNotContain("Read 5 papers");
    }

    @Test
    void aSavedGoalTakesNewStepsAndADraftIsTheOwnersOnly() throws Exception {
        User user = register("owner");
        Plan plan = plan(user);
        String token = connect(user, SCOPES, ALL).access();
        String goal = key(build(token, plan.dreamCode(), "add_goal", Map.of("items", List.of(Map.of("existing", plan.goalCode())))));
        build(token, plan.dreamCode(), "add_step", Map.of("goal", goal, "items", List.of(Map.of("existing", plan.stepCode()))));
        build(token, plan.dreamCode(), "add_helper", Map.of("items", List.of(Map.of("role", "Mentor", "on", goal))));
        build(token, plan.dreamCode(), "add_risk", Map.of("items", List.of(Map.of("title", "No time", "obstacle_type", "TIME"))));
        build(token, plan.dreamCode(), "set_stage", Map.of("stage", "REVIEW"));
        build(token, plan.dreamCode(), "keep", Map.of());
        assertThat(result(tool(token, "list_records", Map.of("kind", "plan_draft"))).get("records")).hasSize(1);

        User other = register("other");
        String theirs = connect(other, SCOPES, ALL).access();
        assertError(tool(theirs, "get_record", Map.of("kind", "plan_draft", "id", String.valueOf(plan.dreamId()))), "ream");
        assertError(run(theirs, "plan_draft", plan.dreamId(), "remove_item", Map.of("key", goal)), "ream");

        assertError(run(token, "plan_draft", plan.dreamId(), "discard", Map.of("confirm", false)), "confirm true");
        build(token, plan.dreamCode(), "discard", Map.of("confirm", true));
        assertThat(result(tool(token, "list_records", Map.of("kind", "plan_draft"))).get("records")).isEmpty();

        assertOk(tool(token, "update_record", Map.of("kind", "plan_capacity", "fields", Map.of("hours_per_week", 6))));
        assertThat(result(tool(token, "get_record", Map.of("kind", "plan_capacity"))).get("hours_per_week").asDouble()).isEqualTo(6);
        assertThat(text(tool(token, "describe_kinds", Map.of())).getBytes(StandardCharsets.UTF_8)).hasSizeLessThan(8 * 1024);
    }

    @Test
    void thePlansOnePressActionsWork() throws Exception {
        User user = register("shape");
        Plan plan = plan(user);
        String token = connect(user, SCOPES, ALL).access();

        JsonNode split = ran(token, "task", plan.taskId(), "split", Map.of("original", "REPLACE", "rows", List.of(
                Map.of("title", "Search by topic", "due_date", START.plusDays(3).toString()),
                Map.of("title", "Save the best", "due_date", START.plusDays(4).toString()))));
        assertThat(split.at("/created")).hasSize(2);

        long obstacle = result(tool(token, "add_obstacle", Map.of("step", plan.stepCode(), "title", "No access",
                "type", "KNOWLEDGE"))).at("/added/id").asLong();
        JsonNode asked = ran(token, "obstacle", obstacle, "ask_for_help", Map.of("person_name", "Sokha",
                "message_body", "Could you show me the database?", "mark_sent", true));
        assertThat(asked.toString()).contains("message");
        String helper = result(tool(token, "add_helper", Map.of("name", "Librarian", "kind", "PERSON", "category", "KNOWLEDGE")))
                .at("/added/code").asString();
        assertOk(tool(token, "link_helper", Map.of("obstacle_id", obstacle, "helper", helper)));
        JsonNode answered = ran(token, "obstacle", obstacle, "record_answer", Map.of("helper", helper, "answer", "WILL_HELP"));
        ran(token, "obstacle", obstacle, "undo_answer", Map.of("undo", answered.at("/undo")));

        JsonNode help = ran(token, "obstacle", obstacle, "find_help_step",
                Map.of("title", "Find a database guide", "target_date", START.plusDays(20).toString()));
        assertThat(help.at("/step/code").asString()).startsWith("S-");
        assertOk(tool(token, "update_step", Map.of("step", plan.stepCode(), "resources", "Money for a database")));
        JsonNode gap = ran(token, "step", plan.stepId(), "find_help_step",
                Map.of("title", "Ask for funding", "target_date", START.plusDays(21).toString()));
        assertThat(gap.at("/step").toString()).contains("Ask for funding");
        long helperId = result(tool(token, "get_item", Map.of("code", helper))).get("id").asLong();
        ran(token, "helper", helperId, "link_partner", Map.of());

        String first = areaCode(user, plan);
        String second = result(tool(token, "add_vision_area", Map.of("name", "Health"))).at("/added/code").asString();
        JsonNode order = result(tool(token, "reorder", Map.of("parent", "vision_areas", "items", List.of(second, first))));
        assertThat(order.at("/order/0/code").asString()).isEqualTo(second);
    }

    @Test
    void aGapIsCoveredAndASetbackComesBack() throws Exception {
        User user = register("gaps");
        Plan plan = plan(user);
        send(put("/api/v1/ai/consent"), user.token(), Map.of("consent", true)).andExpect(status().isOk());
        String token = connect(user, ALL_CHOSEN, ALL).access();

        long item = result(tool(token, "add_record", Map.of("kind", "self_assessment", "parent", plan.dreamCode(),
                "fields", Map.of("kind", "WEAKNESS", "description", "Public speaking")))).at("/added/id").asLong();
        ran(token, "self_assessment", item, "cover", Map.of("method", "ACCEPT", "note", "Not needed this year"));
        ran(token, "self_assessment", item, "remove_cover", Map.of());
        ran(token, "self_assessment", item, "set_top_gap", Map.of("top_gap", true));
        ran(token, "self_assessment", item, "set_next_action", Map.of("step", plan.stepCode()));
        ran(token, "strengths", plan.dreamId(), "set_about_work", Map.of("about_work", true));

        JsonNode logged = tool(token, "add_record", Map.of("kind", "setback", "fields",
                Map.of("goal_id", plan.goalId(), "what_happened", "Rejected", "status", "OPEN")));
        assertOk(logged);
        long setback = result(logged).at("/added/id").asLong();
        assertOk(tool(token, "archive_item", Map.of("record_kind", "setback", "id", setback)));
        assertOk(tool(token, "restore_item", Map.of("record_kind", "setback", "id", setback)));
    }

    // ------------------------------------------------------------------ helpers

    private static final List<String> ALL_CHOSEN = List.of("plan.read", "plan.write", "plan.archive", "reflections");

    private JsonNode build(String token, String dream, String action, Map<String, Object> inputs) throws Exception {
        JsonNode response = tool(token, "run_action", Map.of("kind", "plan_draft", "action", action, "id", dream, "inputs", inputs));
        assertOk(response);
        return result(response).path("result");
    }

    private static String key(JsonNode changed) {
        return changed.at("/keys/0").asString();
    }

    private JsonNode planView(String token, String dream, String view) throws Exception {
        JsonNode response = tool(token, "get_record", Map.of("kind", "plan_draft", "id", dream, "view", view));
        assertOk(response);
        return result(response);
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
