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

/** V107 through the connector: a journal entry remembers the task it led to, with the app's own rules. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ClaudeConnectorEntryTaskFlowTests {

    private static final String REDIRECT = "https://claude.ai/api/mcp/auth_callback";
    private static final String PASSWORD = "Steady-Harbor-Lamp-42";
    private static final String VERIFIER = "a-very-long-pkce-verifier-0123456789-abcdefghijklmnop";
    private static final String ALL = "plan.read plan.write plan.archive reflections sharing criticism offline_access";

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

    private static final List<String> ALL_SCOPES = List.of("plan.read", "plan.write", "reflections", "criticism");

    @Test
    void aJournalEntryIsLinkedToATaskAndForgetsIt() throws Exception {
        User user = register("journal-link");
        consent(user);
        long taskId = task(user.token(), "Send the outline");
        String code = api(user, "/api/tasks/" + taskId).get("code").asString();
        String token = connect(user, ALL_SCOPES, ALL).access();
        Map<String, Long> entries = Map.of(
                "setback", idOf(send(post("/api/growth/setbacks"), user.token(),
                        Map.of("whatHappened", "Asked too late", "nextTry", "Ask early", "status", "OPEN"))),
                "fear", idOf(send(post("/api/fear-entries"), user.token(),
                        Map.of("fear", "A talk", "worstCase", "Silence", "likelihood", "LOW", "firstTest", "Rehearse"))),
                "criticism_entry", idOf(send(post("/api/growth/criticism-entries"), user.token(),
                        Map.of("source", "Dara", "whatSaid", "Too long", "changePlanned", "Cut it"))));

        for (Map.Entry<String, Long> entry : entries.entrySet()) {
            String kind = entry.getKey();
            long id = entry.getValue();
            JsonNode linked = link(token, kind, id, code);
            assertOk(linked);
            assertThat(result(linked).at("/result/task/code").asString()).isEqualTo(code);
            assertThat(view(token, kind, id).at("/value/task/title").asString()).isEqualTo("Send the outline");

            JsonNode forgotten = link(token, kind, id, "");
            assertOk(forgotten);
            assertThat(result(forgotten).at("/result/previous_task").asString()).isEqualTo(code);
            assertThat(view(token, kind, id).at("/value/task").isNull()).isTrue();
        }
    }

    @Test
    void aWeekChainActionIsLinkedToATask() throws Exception {
        User user = register("week-link");
        long taskId = task(user.token(), "Practise the talk");
        String code = api(user, "/api/tasks/" + taskId).get("code").asString();
        String body = send(put("/api/growth/chain-plans/fearScore"), user.token(),
                Map.of("weekAction", "Rehearse", "status", "IN_PROGRESS")).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        long action = 0;
        for (JsonNode plan : objectMapper.readTree(body)) {
            if ("fearScore".equals(plan.get("chainKey").asString())) {
                action = plan.get("weekActionId").asLong();
            }
        }
        String token = connect(user, ALL_SCOPES, ALL).access();

        assertOk(tool(token, "run_action", Map.of("kind", "chain_plan", "action", "link_task",
                "inputs", Map.of("week_action_id", action, "task", code))));
        JsonNode links = result(tool(token, "get_record", Map.of("kind", "chain_plan", "view", "linked_tasks")));
        assertThat(links.at("/value/0/week_action_id").asLong()).isEqualTo(action);
        assertThat(links.at("/value/0/task/code").asString()).isEqualTo(code);
    }

    @Test
    void anothersEntryAnArchivedTaskAndAMissingPermissionAreRefused() throws Exception {
        User owner = register("journal-owner");
        consent(owner);
        long entry = idOf(send(post("/api/growth/setbacks"), owner.token(),
                Map.of("whatHappened", "Asked too late", "nextTry", "Ask early", "status", "OPEN")));
        long taskId = task(owner.token(), "Old task");
        send(delete("/api/tasks/" + taskId), owner.token(), Map.of()).andExpect(status().is2xxSuccessful());
        String token = connect(owner, ALL_SCOPES, ALL).access();
        assertError(link(token, "setback", entry, String.valueOf(taskId)), "archived");

        User stranger = register("journal-stranger");
        consent(stranger);
        long theirs = task(stranger.token(), "Their task");
        String strangerToken = connect(stranger, ALL_SCOPES, ALL).access();
        assertError(link(strangerToken, "setback", entry, String.valueOf(theirs)), "not found");
        assertError(link(token, "setback", entry, String.valueOf(theirs)), "not found");

        String planOnly = connect(owner, List.of("plan.read", "plan.write"), ALL).access();
        assertError(link(planOnly, "setback", entry, ""), "reflections");
    }

    private void consent(User user) {
        jdbcTemplate.update("update app_users set ai_consent_at = now() where email = ?", user.email());
    }

    private JsonNode link(String token, String kind, long id, String task) throws Exception {
        return tool(token, "run_action", Map.of("kind", kind, "action", "link_task", "id", String.valueOf(id),
                "inputs", Map.of("task", task)));
    }

    private JsonNode view(String token, String kind, long id) throws Exception {
        JsonNode answer = tool(token, "get_record", Map.of("kind", kind, "id", String.valueOf(id), "view", "task"));
        assertOk(answer);
        return result(answer);
    }

    // ------------------------------------------------------------------ helpers

    private record User(String token, String email) {
    }

    private record Tokens(String access, String scope) {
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

    private long task(String token, String title) throws Exception {
        long area = idOf(send(post("/api/vision-areas"), token, Map.of("name", "Life", "priority", "HIGH", "status", "ACTIVE")));
        long dream = idOf(send(post("/api/dreams"), token, Map.of("visionAreaId", area, "title", "A dream", "dreamType",
                "LONG_TERM", "priority", "MEDIUM", "status", "ACTIVE", "moonshot", false, "scheduleMode", "BOTTOM_UP",
                "whyImportant", "Growth", "successDefinition", "Done well")));
        long goal = idOf(send(post("/api/goals"), token, Map.of("dreamId", dream, "title", "A goal", "priority", "MEDIUM",
                "status", "NOT_STARTED", "moonshot", false, "scheduleMode", "BOTTOM_UP")));
        long step = idOf(send(post("/api/steps"), token, Map.of("goalId", goal, "title", "A step", "owner", "Me",
                "sequenceNumber", 1, "complex", false, "priority", "MEDIUM", "status", "NOT_STARTED")));
        return idOf(send(post("/api/tasks"), token, Map.of("stepId", step, "title", title, "owner", "Me", "priority", "MEDIUM",
                "dueDate", "2027-01-31", "status", "NOT_STARTED", "progressPercent", 0)));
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
                        .content(json(Map.of("fullName", "Journal Link User", "email", email, "password", PASSWORD))))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return new User(objectMapper.readTree(content).get("token").asString(), email);
    }
}
