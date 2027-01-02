package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.visionmapping.support.PlanFixture;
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

/** V19 report sharing through the connector: links and the coach, with the app's own rules and the share links box. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ClaudeConnectorReportShareFlowTests {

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

    private static final List<String> SHARING = List.of("plan.read", "plan.write", "sharing");

    @Test
    void aFinalReportGetsALinkThatCanBeStopped() throws Exception {
        User user = register("report-link");
        long id = report(user.token());
        String token = connect(user, SHARING, ALL).access();

        assertError(run(token, "create_link", id, Map.of()), "final report");
        send(post("/api/reports/saved/" + id + "/finalize"), user.token(), Map.of()).andExpect(status().isOk());
        assertError(run(token, "create_link", id, Map.of("expires_in_days", 5)), "7, 30 or 90");
        JsonNode made = run(token, "create_link", id, Map.of("expires_in_days", 7, "sections", List.of("COMMENTARY")));
        assertOk(made);
        String link = result(made).at("/result/link").asString();
        String shareToken = link.substring(link.lastIndexOf('/') + 1);
        assertThat(link).contains("/shared-report/");
        mockMvc.perform(get("/api/public/reports/" + shareToken)).andExpect(status().isOk());

        JsonNode links = view(token, id, "share_links");
        assertThat(links.at("/value/0/open").asBoolean()).isTrue();
        assertThat(links.toString()).doesNotContain(shareToken);
        assertOk(run(token, "revoke_link", id, Map.of("share_id", links.at("/value/0/id").asLong())));
        mockMvc.perform(get("/api/public/reports/" + shareToken)).andExpect(status().isNotFound());
    }

    @Test
    void theCoachSeesAReportOnlyThroughACohort() throws Exception {
        User user = register("report-coach");
        long id = report(user.token());
        send(post("/api/reports/saved/" + id + "/finalize"), user.token(), Map.of()).andExpect(status().isOk());
        String token = connect(user, SHARING, ALL).access();

        assertError(run(token, "share_with_coach", id, Map.of()), "cohort");
        User coach = register("report-the-coach");
        User admin = register("report-admin");
        jdbcTemplate.update("update app_users set role = 'ADMIN' where email = ?", admin.email());
        String cohort = send(post("/api/admin/cohorts"), admin.token(), Map.of("name", "Cohort", "coachEmail", coach.email()))
                .andReturn().getResponse().getContentAsString();
        send(post("/api/cohort/join"), user.token(), Map.of("joinCode", objectMapper.readTree(cohort).get("joinCode").asString())).andExpect(status().is2xxSuccessful());

        assertOk(run(token, "share_with_coach", id, Map.of("sections", List.of("COMMENTARY"))));
        assertThat(view(token, id, "coach_share").at("/value/shared").asBoolean()).isTrue();
        assertOk(run(token, "unshare_coach", id, Map.of()));
        assertThat(view(token, id, "coach_share").at("/value/shared").asBoolean()).isFalse();
    }

    @Test
    void sharingNeedsItsBoxAndAnothersReportStaysTheirs() throws Exception {
        User owner = register("report-owner");
        long id = report(owner.token());
        send(post("/api/reports/saved/" + id + "/finalize"), owner.token(), Map.of()).andExpect(status().isOk());

        String noSharing = connect(owner, List.of("plan.read", "plan.write"), ALL).access();
        assertError(run(noSharing, "create_link", id, Map.of()), "share links");
        assertError(run(noSharing, "share_with_coach", id, Map.of()), "share links");

        String stranger = connect(register("report-stranger"), SHARING, ALL).access();
        assertError(run(stranger, "create_link", id, Map.of()), "not found");
        assertError(run(stranger, "unshare_coach", id, Map.of()), "not found");
        assertError(tool(stranger, "get_record", Map.of("kind", "saved_report", "id", String.valueOf(id), "view", "share_links")),
                "not found");
    }

    private long report(String token) throws Exception {
        PlanFixture.branch(mockMvc, objectMapper, token);
        return idOf(send(post("/api/reports/saved"), token, Map.of()));
    }

    private JsonNode run(String token, String action, long id, Map<String, Object> inputs) throws Exception {
        return tool(token, "run_action", Map.of("kind", "saved_report", "action", action, "id", String.valueOf(id),
                "inputs", inputs));
    }

    private JsonNode view(String token, long id, String view) throws Exception {
        JsonNode answer = tool(token, "get_record", Map.of("kind", "saved_report", "id", String.valueOf(id), "view", view));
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
