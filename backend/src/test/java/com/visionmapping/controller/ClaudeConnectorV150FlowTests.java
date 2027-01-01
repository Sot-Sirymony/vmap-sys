package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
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
 * V150 (BRD V150): My situation, step costs, the money for a dream, early warnings and the way a gap becomes an
 * action, through the connector. Private ones need their own permission and the AI consent.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ClaudeConnectorV150FlowTests {

    private static final String REDIRECT = "https://claude.ai/api/mcp/auth_callback";
    private static final String PASSWORD = "Steady-Harbor-Lamp-42";
    private static final String VERIFIER = "a-very-long-pkce-verifier-0123456789-abcdefghijklmnop";
    private static final String ALL = "plan.read plan.write plan.archive reflections sharing criticism situation offline_access";
    private static final LocalDate START = LocalDate.now().plusDays(7);
    private static final List<String> SCOPES = List.of("plan.read", "plan.write", "plan.archive", "situation");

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
    void mySituationNeedsItsOwnPermissionAndTheAiConsentAndCanBeStopped() throws Exception {
        User user = register("perm");
        String without = connect(user, List.of("plan.read", "plan.write"), ALL).access();
        consent(user);
        assertError(tool(without, "get_record", Map.of("kind", "my_situation")), "Read and change My situation and money");
        assertThat(text(tool(without, "describe_kinds", Map.of()))).doesNotContain("my_situation", "dream_money");

        User second = register("noai");
        String token = connect(second, SCOPES, ALL).access();
        assertError(tool(token, "get_record", Map.of("kind", "my_situation")), "Turn on AI");
        consent(second);
        assertOk(tool(token, "get_record", Map.of("kind", "my_situation")));
        String listed = text(tool(token, "describe_kinds", Map.of()));
        assertThat(listed).contains("my_situation", "step_cost", "dream_money", "early_warning");
        assertThat(listed.length()).isLessThan(8192);

        long grant = api(second, "/api/v1/connector/status").get("apps").get(0).get("id").asLong();
        mockMvc.perform(delete("/api/v1/connector/grants/" + grant + "/situation").header("Authorization", "Bearer " + user.token()))
                .andExpect(status().isNotFound());
        mockMvc.perform(delete("/api/v1/connector/grants/" + grant + "/situation").header("Authorization", "Bearer " + second.token()))
                .andExpect(status().isOk());
        assertError(tool(token, "get_record", Map.of("kind", "my_situation")), "Read and change My situation and money");

        // Reading needs no permission to change.
        User reader = register("reader");
        String readOnly = connect(reader, List.of("plan.read", "situation"), ALL).access();
        consent(reader);
        assertOk(tool(readOnly, "get_record", Map.of("kind", "my_situation")));
        assertError(run(readOnly, "my_situation", null, "still_right", Map.of()), "Add and change items");
    }

    // ------------------------------------------------------------------ phase 2

    @Test
    void rowsAndFieldsAreAddedChangedAndRemovedOneAtATime() throws Exception {
        User user = register("rows");
        String token = connected(user);

        ran(token, "my_situation", null, "update_part", Map.of("part", "WORK", "role_title", "Support engineer",
                "organisation", "A bank", "role_since", "2024-03-01"));
        ran(token, "my_situation", null, "update_part", Map.of("part", "WORK", "duties", "L2 support"));
        JsonNode now = situation(token);
        assertThat(now.get("role_title").asString()).isEqualTo("Support engineer");
        assertThat(now.get("duties").asString()).isEqualTo("L2 support");
        ran(token, "my_situation", null, "update_part", Map.of("part", "WORK", "organisation", ""));
        assertThat(situation(token).has("organisation")).isFalse();
        assertError(run(token, "my_situation", null, "update_part", Map.of("part", "WORK", "tools", "A laptop")), "the part WORK takes");

        long java = ran(token, "my_situation", null, "add_row", Map.of("row_kind", "SKILL", "title", "Java")).at("/result/added/0/id").asLong();
        long sql = ran(token, "my_situation", null, "add_row", Map.of("row_kind", "SKILL", "title", "SQL")).at("/result/added/0/id").asLong();
        JsonNode changed = ran(token, "my_situation", null, "change_row", Map.of("row", java, "evidence", "Built an API"));
        assertThat(changed.at("/result/now/title").asString()).isEqualTo("Java");
        assertThat(changed.at("/result/now/evidence").asString()).isEqualTo("Built an API");
        assertThat(ran(token, "my_situation", null, "remove_row", Map.of("row", sql)).at("/result/removed/title").asString()).isEqualTo("SQL");
        assertThat(api(user, "/api/v1/current-situation").get("entries")).hasSize(1);

        long field = ran(token, "my_situation", null, "add_field", Map.of("name", "Money for tools", "type", "MONEY", "value", "200",
                "currency", "USD", "effect", "LIMITS")).at("/result/added/0/id").asLong();
        assertThat(ran(token, "my_situation", null, "change_field", Map.of("field", field, "value", "250")).at("/result/now/value").asString())
                .isEqualTo("250");
        ran(token, "my_situation", null, "remove_field", Map.of("field", field));
        assertThat(api(user, "/api/v1/current-situation").get("fields")).isEmpty();

        // The text is not kept in the change history.
        assertThat(jdbcTemplate.queryForList("select before_values, after_values from connector_changes where record_kind = 'SITUATION'")
                .toString()).doesNotContain("Java", "L2 support");
    }

    @Test
    void whatIsMarkedDoNotSendNeverReachesClaudeAndStaysAsItWas() throws Exception {
        User user = register("marked");
        String token = connected(user);
        send(put("/api/v1/current-situation/parts/BACKGROUND"), user.token(), Map.of("background", "Secret background",
                "entries", List.of(Map.of("kind", "EDUCATION", "title", "Secret school")), "noAi", true, "keepPrivate", false))
                .andExpect(status().isOk());
        send(put("/api/v1/current-situation/fields"), user.token(), Map.of("fields", List.of(
                Map.of("name", "Secret field", "type", "TEXT", "value", "hidden", "effect", "INFO", "noAi", true, "keepPrivate", false))))
                .andExpect(status().isOk());
        JsonNode saved = api(user, "/api/v1/current-situation");
        long row = saved.at("/entries/0/id").asLong();
        long field = saved.at("/fields/0/id").asLong();

        JsonNode now = situation(token);
        assertThat(now.toString()).doesNotContain("Secret", "hidden");
        assertThat(now.get("not_sent").get(0).asString()).isEqualTo("BACKGROUND");
        assertError(run(token, "my_situation", null, "update_part", Map.of("part", "BACKGROUND", "background", "x")), "Don't send to AI");
        assertError(run(token, "my_situation", null, "add_row", Map.of("row_kind", "LANGUAGE", "title", "Khmer")), "Don't send to AI");
        assertError(run(token, "my_situation", null, "remove_row", Map.of("row", row)), "Don't send to AI");
        assertError(run(token, "my_situation", null, "remove_field", Map.of("field", field)), "No own field");

        ran(token, "my_situation", null, "add_field", Map.of("name", "Car", "type", "YES_NO", "value", "YES", "effect", "HELPS"));
        assertThat(api(user, "/api/v1/current-situation").get("fields").toString()).contains("Secret field", "Car");
    }

    // ------------------------------------------------------------------ phase 3

    @Test
    void costsMoneyAndWarningsAreSetPaidHiddenAndShown() throws Exception {
        User user = register("money");
        Plan plan = plan(user);
        String token = connected(user);
        // The money check counts only costs with a date (V134, rule 4).
        jdbcTemplate.update("update vision_steps set target_date = ? where id = ?", START, plan.stepId());
        send(put("/api/v1/steps/" + plan.stepId() + "/cost"), user.token(), Map.of("estimatedCost", 500)).andExpect(status().isOk());

        JsonNode saved = ran(token, "dream_money", plan.dreamId(), "save", Map.of("money_left", "100", "money_monthly", "50"));
        assertThat(saved.at("/result/now/total_cost").asInt()).isEqualTo(500);
        // The monthly amount stays when it is not sent.
        assertThat(ran(token, "dream_money", plan.dreamId(), "save", Map.of("money_left", "120")).at("/result/now/money_monthly").asInt())
                .isEqualTo(50);

        JsonNode cost = ran(token, "step_cost", plan.stepId(), "set_cost", Map.of("estimated_cost", "900"));
        assertThat(cost.at("/result/before/estimated_cost").asInt()).isEqualTo(500);
        assertThat(cost.at("/result/now/estimated_cost").asInt()).isEqualTo(900);
        assertThat(ran(token, "step_cost", plan.stepId(), "pay", Map.of("paid_cost", 880, "paid_on", LocalDate.now().toString()))
                .at("/result/now/paid_cost").asInt()).isEqualTo(880);
        assertThat(ran(token, "step_cost", plan.stepId(), "undo_payment", Map.of()).at("/result/now").has("paid_cost")).isFalse();

        ran(token, "step_cost", plan.stepId(), "set_cost", Map.of("estimated_cost", "5000"));
        JsonNode warnings = result(tool(token, "get_record", Map.of("kind", "early_warning", "id", plan.dreamCode())));
        assertThat(warnings.toString()).contains("MONEY_SHORT");
        ran(token, "early_warning", plan.dreamId(), "hide", Map.of("warning", "MONEY_SHORT"));
        assertThat(api(user, "/api/v1/dreams/" + plan.dreamId() + "/early-warnings").toString()).contains("\"hidden\":true");
        ran(token, "early_warning", plan.dreamId(), "show", Map.of("warning", "MONEY_SHORT"));
        assertThat(api(user, "/api/v1/dreams/" + plan.dreamId() + "/early-warnings").toString()).doesNotContain("\"hidden\":true");

        ran(token, "step_cost", plan.stepId(), "set_cost", Map.of("estimated_cost", ""));
        assertThat(result(tool(token, "get_record", Map.of("kind", "step_cost", "id", plan.stepCode())))
                .get("estimated_cost").isNull()).isTrue();
        // BR-150-02: the plan's own tools still leave money out.
        assertThat(text(tool(token, "get_item", Map.of("code", plan.stepCode())))).doesNotContain("cost");
    }

    // ------------------------------------------------------------------ phase 4

    @Test
    void aGapGoesIntoTheTopThreeAndGetsAnActionAndACover() throws Exception {
        User user = register("gaps");
        Plan plan = plan(user);
        String token = connected(user);
        long gap = result(tool(token, "add_record", Map.of("kind", "self_assessment", "parent", plan.dreamCode(), "fields",
                Map.of("kind", "WEAKNESS", "description", "No cloud skill", "relevance", "HIGH")))).at("/added/id").asLong();

        assertThat(ran(token, "self_assessment", gap, "set_top_gap", Map.of("top_gap", true)).at("/result/top_gap").asBoolean()).isTrue();
        assertThat(ran(token, "self_assessment", gap, "set_next_action", Map.of("step", plan.stepCode()))
                .at("/result/next_action/stepId").asLong()).isEqualTo(plan.stepId());
        assertThat(ran(token, "self_assessment", gap, "set_cover", Map.of("method", "ACCEPT", "note", "Not needed yet"))
                .at("/result/cover_method").asString()).isEqualTo("ACCEPT");
        assertOk(tool(token, "get_record", Map.of("kind", "self_assessment", "id", String.valueOf(gap), "view", "helper_matches")));
        ran(token, "self_assessment", gap, "remove_cover", Map.of());
        ran(token, "strengths", plan.dreamId(), "set_about_work", Map.of("about_work", true));

        String limited = connect(user, List.of("plan.read", "plan.write"), ALL).access();
        assertError(run(limited, "self_assessment", gap, "remove_cover", Map.of("remove_linked", true)), "Archive and restore");
    }

    @Test
    void aStepsGapAndAnObstacleBecomeFindHelpSteps() throws Exception {
        User user = register("help");
        Plan plan = plan(user);
        String token = connected(user);
        assertOk(tool(token, "update_step", Map.of("step", plan.stepCode(), "resources", "Library card")));
        JsonNode made = ran(token, "step", plan.stepId(), "add_gap_step", Map.of("title", "Get a library card",
                "target_date", START.toString(), "create_partner", true));
        assertThat(made.at("/result/step/title").asString()).isEqualTo("Get a library card");
        assertThat(made.at("/result/partner").isMissingNode()).isFalse();

        long obstacle = idOf(send(post("/api/obstacles"), user.token(), Map.of("title", "No time", "obstacleType", "TIME",
                "severity", "HIGH", "status", "OPEN", "relatedStepId", plan.stepId())));
        JsonNode converted = ran(token, "obstacle", obstacle, "convert_to_step", Map.of("title", "Free two evenings",
                "target_date", START.toString()));
        assertThat(converted.at("/result/step/title").asString()).isEqualTo("Free two evenings");

        // Another person cannot reach any of it (AC-148-08).
        User other = register("other");
        String theirs = connected(other);
        assertError(run(theirs, "step", plan.stepId(), "add_gap_step", Map.of("title", "x", "target_date", START.toString())), "");
        assertError(run(theirs, "step_cost", plan.stepId(), "set_cost", Map.of("estimated_cost", "1")), "");
        assertError(tool(theirs, "get_record", Map.of("kind", "dream_money", "id", String.valueOf(plan.dreamId()))), "");
    }

    // ------------------------------------------------------------------ calls

    private void consent(User user) {
        jdbcTemplate.update("update app_users set ai_consent_at = now() where email = ?", user.email());
    }

    private String connected(User user) throws Exception {
        String token = connect(user, SCOPES, ALL).access();
        consent(user);
        return token;
    }

    private JsonNode situation(String token) throws Exception {
        return result(tool(token, "get_record", Map.of("kind", "my_situation")));
    }

    private JsonNode run(String token, String kind, Long id, String action, Map<String, Object> inputs) throws Exception {
        Map<String, Object> arguments = new LinkedHashMap<>(Map.of("kind", kind, "action", action, "inputs", inputs));
        if (id != null) {
            arguments.put("id", String.valueOf(id));
        }
        return tool(token, "run_action", arguments);
    }

    private JsonNode ran(String token, String kind, Long id, String action, Map<String, Object> inputs) throws Exception {
        JsonNode response = run(token, kind, id, action, inputs);
        assertOk(response);
        return result(response);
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
                        .content(json(Map.of("fullName", "V150 Test User", "email", email, "password", PASSWORD))))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return new User(objectMapper.readTree(content).get("token").asString(), email);
    }
}
