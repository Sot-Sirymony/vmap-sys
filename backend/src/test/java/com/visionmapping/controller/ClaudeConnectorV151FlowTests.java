package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.LocalDate;
import java.time.ZoneOffset;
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
 * V151 (BRD V151): the monthly review through the connector: read the month,
 * change one detail, finish, archive and restore.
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

    @Test
    void aMonthIsReadReviewedAndOneDetailChangedAtATime() throws Exception {
        User user = register("monthly");
        long dreamId = dream(user.token(), "Lead a backend team");
        long otherId = dream(user.token(), "Run a marathon");
        long goalId = goal(user.token(), dreamId);
        long stepId = step(user.token(), goalId, "Search literature");
        long done = task(user.token(), stepId, "Read five papers", START);
        long open = task(user.token(), stepId, "Write the summary", START);
        send(patch("/api/tasks/" + done + "/status"), user.token(), Map.of("status", "COMPLETED")).andExpect(status().isOk());
        String dream = api(user, "/api/dreams/" + dreamId).get("code").asString();
        String other = api(user, "/api/dreams/" + otherId).get("code").asString();
        String task = api(user, "/api/tasks/" + open).get("code").asString();
        String token = connect(user, SCOPES, ALL).access();
        String today = LocalDate.now(ZoneOffset.UTC).toString();

        JsonNode before = monthOf(token, today);
        assertThat(before.get("review").isNull()).isTrue();
        assertThat(before.get("dreams_to_decide")).hasSize(2);
        assertThat(before.get("completed").toString()).contains("Read five papers");
        assertThat(before.get("next").asString()).contains("add_review");

        JsonNode added = tool(token, "add_review", Map.of("review_type", "MONTHLY", "draft", true, "summary", "A steady month",
                "dream_decisions", List.of(Map.of("dream", dream, "decision", "KEEP", "note", "On track"))));
        assertOk(added);
        long review = result(added).at("/added/id").asLong();

        // One detail at a time: the rest stays as it is (AC-151-02).
        assertOk(change(token, review, Map.of("set_dream_decisions", List.of(Map.of("dream", other, "decision", "REVISE")))));
        assertOk(change(token, review, Map.of("set_dream_decisions", List.of(Map.of("dream", dream, "decision", "REVISE")))));
        assertOk(change(token, review, Map.of("add_top_items", List.of(task), "add_lines",
                Map.of("summary", List.of("Slept better", "A steady month"), "next_actions", List.of("Book a mentor")))));
        JsonNode read = monthOf(token, today);
        assertThat(read.at("/review/summary").asString()).isEqualTo("A steady month\nSlept better");
        assertThat(read.at("/review/next_actions").asString()).isEqualTo("Book a mentor");
        assertThat(read.at("/review/top_items")).hasSize(1);
        assertThat(read.at("/review/dream_decisions")).hasSize(2);
        assertThat(read.get("dreams_to_decide").toString()).contains("\"note\":\"On track\"");

        assertOk(change(token, review, Map.of("remove_dream_decisions", List.of(other), "remove_top_items", List.of(task),
                "remove_lines", Map.of("summary", List.of("Slept better")))));
        read = monthOf(token, today);
        assertThat(read.at("/review/dream_decisions")).hasSize(1);
        assertThat(read.at("/review").has("top_items")).isFalse();
        assertThat(read.at("/review/summary").asString()).isEqualTo("A steady month");

        // Undo puts the removed details back (AC-151-03).
        assertOk(tool(token, "undo_change", Map.of("change_id", changeId(token, "update_review"))));
        read = monthOf(token, today);
        assertThat(read.at("/review/dream_decisions")).hasSize(2);
        assertThat(read.at("/review/top_items")).hasSize(1);
        assertThat(read.at("/review/summary").asString()).contains("Slept better");

        assertError(change(token, review, Map.of("remove_lines", Map.of("summary", List.of("Never written")))), "no line");
        assertError(change(token, review, Map.of("summary", "x", "add_lines", Map.of("summary", List.of("y")))), "not both");
        assertError(change(token, review, Map.of("remove_top_items", List.of(api(user, "/api/steps/" + stepId).get("code")
                .asString()))), "not in this review");
        assertError(change(token, review, Map.of("add_top_item", List.of(task))), "add_top_item");

        // Finishing with Pause acts on the dream and says so (AC-151-04).
        JsonNode finished = change(token, review, Map.of("draft", false,
                "set_dream_decisions", List.of(Map.of("dream", other, "decision", "PAUSE", "note", ""))));
        assertOk(finished);
        assertThat(result(finished).get("paused_dreams").toString()).contains(other);
        assertThat(api(user, "/api/dreams/" + otherId).get("status").asString()).isEqualTo("PAUSED");

        JsonNode second = tool(token, "add_review", Map.of("review_type", "MONTHLY", "summary", "Again"));
        assertOk(second);
        assertThat(result(second).get("note").asString()).contains("review_id " + review);
        assertThat(monthOf(token, today).get("other_review_ids")).hasSize(1);
    }

    @Test
    void aReviewIsArchivedFoundAgainAndStaysTheOwners() throws Exception {
        User user = register("archive-monthly");
        String token = connect(user, SCOPES, ALL).access();
        long review = result(tool(token, "add_review", Map.of("review_type", "MONTHLY", "summary", "Private words",
                "review_date", "2026-03-31"))).at("/added/id").asLong();

        assertOk(tool(token, "archive_item", Map.of("kind", "review", "id", review)));
        assertThat(result(tool(token, "list_records", Map.of("kind", "monthly_review"))).toString()).doesNotContain("2026-03");
        JsonNode all = result(tool(token, "list_records", Map.of("kind", "monthly_review", "include_archived", true)));
        assertThat(all.at("/records/0/month").asString()).isEqualTo("2026-03");
        assertThat(all.at("/records/0/archived").asBoolean()).isTrue();
        assertOk(tool(token, "restore_item", Map.of("kind", "review", "id", review)));
        assertThat(monthOf(token, "2026-03-05").at("/review/summary").asString()).isEqualTo("Private words");
        assertThat(monthOf(token, "2026-03-05").at("/vision_check/opens_on").asString()).isEqualTo("2026-03-31");

        User second = register("archive-other");
        String stranger = connect(second, SCOPES, ALL).access();
        assertThat(monthOf(stranger, "2026-03-05").toString()).doesNotContain("Private words");
        assertThat(result(tool(stranger, "list_records", Map.of("kind", "monthly_review"))).toString()).doesNotContain("2026-03");
        assertError(tool(stranger, "update_review", Map.of("review_id", review, "add_lines",
                Map.of("summary", List.of("x")))), "not found");
        assertError(tool(token, "get_record", Map.of("kind", "monthly_review", "id", "March")), "YYYY-MM-DD");
    }

    // ------------------------------------------------------------------ helpers

    private record User(String token, String email) {
    }

    private record Tokens(String access, String scope) {
    }

    private JsonNode monthOf(String token, String date) throws Exception {
        JsonNode answer = tool(token, "get_record", Map.of("kind", "monthly_review", "id", date));
        assertOk(answer);
        return result(answer);
    }

    private JsonNode change(String token, long review, Map<String, Object> fields) throws Exception {
        Map<String, Object> arguments = new LinkedHashMap<>(fields);
        arguments.put("review_id", review);
        return tool(token, "update_review", arguments);
    }


    private JsonNode api(User user, String path) throws Exception {
        return objectMapper.readTree(mockMvc.perform(get(path).header("Authorization", "Bearer " + user.token()))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
    }

    private long changeId(String token, String tool) throws Exception {
        for (JsonNode change : result(tool(token, "list_my_changes", Map.of())).get("changes")) {
            if (tool.equals(change.get("tool").asString()) && !change.has("undone")) {
                return change.get("change_id").asLong();
            }
        }
        throw new AssertionError("No change by " + tool);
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
                "priority", "MEDIUM", "status", "ACTIVE", "moonshot", false, "scheduleMode", "BOTTOM_UP",
                "whyImportant", "Growth", "successDefinition", "Done well", "targetDate", START.plusDays(300).toString())));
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
