package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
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
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/**
 * V72 (BRD V72.0.0): Claude connects to a user's plan with Sign in with VMS
 * (OAuth 2.1 with PKCE) and works on it through the MCP tools. Covers the
 * whole path, scopes, refresh rotation and reuse, ending connections, the
 * admin switch, other users' data and private fields (AC-72-01 to AC-72-13).
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ClaudeConnectorFlowTests {

    private static final String REDIRECT = "https://claude.ai/api/mcp/auth_callback";
    private static final String PASSWORD = "Steady-Harbor-Lamp-42";
    private static final String VERIFIER = "a-very-long-pkce-verifier-0123456789-abcdefghijklmnop";
    private static final LocalDate TODAY = LocalDate.now();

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

    // ---------------------------------------------------------------- discovery

    @Test
    void metadataTellsClaudeWhereToSignInAndMcpAsksForAToken() throws Exception {
        mockMvc.perform(get("/.well-known/oauth-protected-resource/mcp"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.resource").value("http://localhost:8080/mcp"))
                .andExpect(jsonPath("$.authorization_servers[0]").value("http://localhost:8080"));
        mockMvc.perform(get("/.well-known/oauth-authorization-server"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code_challenge_methods_supported[0]").value("S256"))
                .andExpect(jsonPath("$.registration_endpoint").value("http://localhost:8080/oauth/register"));
        mockMvc.perform(post("/mcp").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isUnauthorized())
                .andExpect(header().string("WWW-Authenticate",
                        containsString("resource_metadata=\"http://localhost:8080/.well-known/oauth-protected-resource/mcp\"")));
        mockMvc.perform(post("/mcp").header("Authorization", "Bearer not-a-token")
                        .contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isUnauthorized())
                .andExpect(header().string("WWW-Authenticate", containsString("error=\"invalid_token\"")));

        jdbcTemplate.update("update connector_settings set mode = 'OFF' where id = 1");
        mockMvc.perform(get("/.well-known/oauth-authorization-server")).andExpect(status().isNotFound());
    }

    @Test
    void registrationOnlyAcceptsClaudesRedirectAddress() throws Exception {
        mockMvc.perform(post("/oauth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("redirect_uris", List.of("https://evil.example/callback")))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("invalid_redirect_uri"));
        mockMvc.perform(post("/oauth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("redirect_uris", List.of(REDIRECT), "client_name", "Claude"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.client_id").isNotEmpty())
                .andExpect(jsonPath("$.client_secret").isNotEmpty())
                .andExpect(jsonPath("$.token_endpoint_auth_method").value("client_secret_basic"));
    }

    @Test
    void aBadClientOrRedirectIsNeverRedirectedToAndOtherErrorsGoBackToClaude() throws Exception {
        Client client = registerClient();
        mockMvc.perform(get("/oauth/authorize").param("client_id", "unknown").param("redirect_uri", REDIRECT))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("invalid_client"));
        mockMvc.perform(get("/oauth/authorize").param("client_id", client.id()).param("redirect_uri", "https://claude.ai/other"))
                .andExpect(status().isBadRequest());
        String location = mockMvc.perform(get("/oauth/authorize").param("client_id", client.id())
                        .param("redirect_uri", REDIRECT).param("response_type", "code").param("state", "s1"))
                .andExpect(status().isFound()).andReturn().getResponse().getHeader("Location");
        assertThat(location).startsWith(REDIRECT).contains("error=invalid_request").contains("state=s1").contains("iss=");
    }

    // ------------------------------------------------------------- read and write

    @Test
    void readOnlyConnectionSeesThePlanButCannotChangeIt() throws Exception {
        User user = register("reader");
        long dreamId = dream(user.token(), "Run a marathon");
        long goalId = goal(user.token(), dreamId);
        long stepId = step(user.token(), goalId, "Build up to 10 km");
        task(user.token(), stepId, "Run 5 km on Saturday", TODAY.minusDays(1));

        Tokens tokens = connect(user, List.of("plan.read"), "plan.read offline_access");
        assertThat(tokens.scope()).contains("plan.read").doesNotContain("plan.write");

        JsonNode init = rpc(tokens.access(), "initialize", Map.of("protocolVersion", "2025-06-18"));
        assertThat(init.at("/result/protocolVersion").asString()).isEqualTo("2025-06-18");
        assertThat(init.at("/result/capabilities/tools").isObject()).isTrue();

        JsonNode list = rpc(tokens.access(), "tools/list", Map.of());
        List<String> names = list.at("/result/tools").values().stream().map(tool -> tool.get("name").asString()).toList();
        assertThat(names).contains("get_today", "list_dreams", "get_plan", "list_late").doesNotContain("add_task", "update_task");
        assertThat(list.at("/result/tools/0/annotations/readOnlyHint").asBoolean()).isTrue();

        JsonNode dreams = tool(tokens.access(), "list_dreams", Map.of());
        assertThat(text(dreams)).contains("Run a marathon").contains("/dreams/" + dreamId);
        JsonNode late = tool(tokens.access(), "list_late", Map.of());
        assertThat(text(late)).contains("Run 5 km on Saturday");
        JsonNode plan = tool(tokens.access(), "get_plan", Map.of("dream", "marathon"));
        assertThat(text(plan)).contains("Build up to 10 km").contains("Run 5 km on Saturday");

        JsonNode refused = tool(tokens.access(), "add_task", Map.of("step", String.valueOf(stepId), "title", "x", "due_date", TODAY.toString()));
        assertThat(refused.at("/result/isError").asBoolean()).isTrue();
        assertThat(text(refused)).contains("may only read");

        // An app token does not open /mcp, and a connector token does not open /api.
        mockMvc.perform(post("/mcp").header("Authorization", "Bearer " + user.token())
                        .contentType(MediaType.APPLICATION_JSON).content(json(Map.of("jsonrpc", "2.0", "id", 1, "method", "ping"))))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/dreams").header("Authorization", "Bearer " + tokens.access()))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void writeConnectionAddsAndChangesThroughTheSameRulesAndLeavesAViaClaudeTrail() throws Exception {
        User user = register("writer");
        long dreamId = dream(user.token(), "Open a bakery");
        String dreamCode = objectMapper.readTree(mockMvc.perform(get("/api/dreams/" + dreamId)
                        .header("Authorization", "Bearer " + user.token()))
                .andReturn().getResponse().getContentAsString()).get("code").asString();
        Tokens tokens = connect(user, List.of("plan.read", "plan.write"), "plan.read plan.write offline_access");

        JsonNode goal = tool(tokens.access(), "add_goal", Map.of("dream", dreamCode, "title", "Find a place to rent"));
        assertOk(goal);
        String goalCode = result(goal).at("/added/code").asString();
        JsonNode steps = tool(tokens.access(), "add_step", Map.of("goal", goalCode,
                "steps", List.of(Map.of("title", "List three areas"), Map.of("title", "Visit the places"))));
        assertOk(steps);
        String stepCode = result(steps).at("/added/0/code").asString();
        assertThat(result(steps).at("/added/1/owner").asString()).isEqualTo("V72 Test User");

        JsonNode noDue = tool(tokens.access(), "add_task", Map.of("step", stepCode, "title", "Call the agent"));
        assertThat(noDue.at("/result/isError").asBoolean()).isTrue();
        assertThat(text(noDue)).contains("due date");
        JsonNode task = tool(tokens.access(), "add_task", Map.of("step", stepCode, "title", "Call the agent",
                "due_date", TODAY.toString(), "priority", "HIGH", "energy", "CHARGE"));
        assertOk(task);
        String taskCode = result(task).at("/added/code").asString();
        // FR-34.1: a new task can carry its energy, and every task answer shows it.
        assertThat(result(task).at("/added/energy").asString()).isEqualTo("CHARGE");
        assertThat(result(tool(tokens.access(), "get_item", Map.of("code", taskCode))).get("energy").asString()).isEqualTo("CHARGE");
        assertThat(text(tool(tokens.access(), "add_task", Map.of("step", stepCode, "title", "x", "due_date", TODAY.toString(),
                "energy", "SLEEPY")))).contains("energy");

        JsonNode noReason = tool(tokens.access(), "update_task", Map.of("task", taskCode, "status", "BLOCKED"));
        assertThat(noReason.at("/result/isError").asBoolean()).isTrue();
        assertThat(text(noReason)).contains("needs a reason");
        JsonNode blocked = tool(tokens.access(), "update_task", Map.of("task", taskCode, "status", "BLOCKED",
                "blocker_reason", "No phone number yet"));
        assertOk(blocked);
        assertThat(result(blocked).at("/updated/status").asString()).isEqualTo("BLOCKED");

        JsonNode obstacle = tool(tokens.access(), "add_obstacle", Map.of("task", taskCode, "title", "Need the agent's number",
                "type", "PARTNER"));
        assertOk(obstacle);
        JsonNode both = tool(tokens.access(), "add_obstacle", Map.of("task", taskCode, "step", stepCode, "title", "x", "type", "TIME"));
        assertThat(both.at("/result/isError").asBoolean()).isTrue();
        long obstacleId = result(obstacle).at("/added/id").asLong();
        JsonNode helpers = tool(tokens.access(), "list_helpers_and_partners", Map.of("obstacle_id", obstacleId));
        assertOk(helpers);

        JsonNode blockedList = tool(tokens.access(), "list_blocked", Map.of());
        assertThat(text(blockedList)).contains("No phone number yet").contains("Need the agent's number");

        JsonNode moved = tool(tokens.access(), "update_task", Map.of("task", taskCode, "status", "IN_PROGRESS",
                "progress", 40, "next_action", "Ask a neighbour", "note", "Found the number"));
        assertOk(moved);
        assertThat(result(moved).at("/updated/next_action").asString()).isEqualTo("Ask a neighbour");
        assertOk(tool(tokens.access(), "update_step_status", Map.of("step", stepCode, "status", "IN_PROGRESS")));

        JsonNode focus = tool(tokens.access(), "add_to_today", Map.of("items", List.of(taskCode, stepCode)));
        assertOk(focus);
        assertThat(result(focus).get("focus_count").asInt()).isEqualTo(2);
        JsonNode tooMany = tool(tokens.access(), "add_to_today", Map.of("items",
                List.of(result(steps).at("/added/1/code").asString(), goalCode)));
        assertThat(tooMany.at("/result/isError").asBoolean()).isTrue();
        JsonNode today = tool(tokens.access(), "get_today", Map.of());
        assertThat(result(today).at("/focus").size()).isEqualTo(2);

        assertThat(text(tool(tokens.access(), "find_items", Map.of("query", "agent")))).contains(taskCode);
        assertThat(text(tool(tokens.access(), "get_item", Map.of("code", taskCode)))).contains("Ask a neighbour");
        assertThat(text(tool(tokens.access(), "get_item", Map.of("code", goalCode)))).contains("Open a bakery");
        assertThat(text(tool(tokens.access(), "get_item", Map.of("code", stepCode)))).contains("Find a place to rent");
        assertThat(tool(tokens.access(), "get_item", Map.of("code", "X-1")).at("/result/isError").asBoolean()).isTrue();

        mockMvc.perform(get("/api/v1/connector/status").header("Authorization", "Bearer " + user.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.available").value(true))
                .andExpect(jsonPath("$.apps.length()").value(1))
                .andExpect(jsonPath("$.apps[0].scopes[1]").value("plan.write"))
                .andExpect(jsonPath("$.recentChanges[0].appName").value("Claude"))
                .andExpect(jsonPath("$.recentChanges.length()").value(10));
    }

    @Test
    void anotherUsersItemsAndPrivateFieldsNeverReachClaude() throws Exception {
        User owner = register("owner");
        long stepId = step(owner.token(), goal(owner.token(), dream(owner.token(), "Owner dream")), "Owner step");
        long taskId = task(owner.token(), stepId, "Owner task", TODAY);
        mockMvc.perform(post("/api/obstacles").header("Authorization", "Bearer " + owner.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("title", "Tension with my brother", "obstacleType", "PARTNER", "severity", "HIGH",
                                "status", "OPEN", "relatedTaskId", taskId, "conflictPrivateNote", "SECRET-NOTE-123"))))
                .andExpect(status().isCreated());
        jdbcTemplate.update("update task_items set status = 'BLOCKED', blocker_reason = 'Waiting' where id = ?", taskId);
        Tokens ownerTokens = connect(owner, List.of("plan.read"), "plan.read");
        JsonNode blocked = tool(ownerTokens.access(), "list_blocked", Map.of());
        assertThat(text(blocked)).contains("Tension with my brother").doesNotContain("SECRET-NOTE-123");

        User stranger = register("stranger");
        Tokens strangerTokens = connect(stranger, List.of("plan.read", "plan.write"), "plan.read plan.write");
        JsonNode update = tool(strangerTokens.access(), "update_task", Map.of("task", String.valueOf(taskId), "status", "COMPLETED"));
        assertThat(update.at("/result/isError").asBoolean()).isTrue();
        assertThat(text(tool(strangerTokens.access(), "find_items", Map.of("query", "Owner")))).doesNotContain("Owner task");
        assertThat(text(tool(strangerTokens.access(), "list_dreams", Map.of()))).doesNotContain("Owner dream");
    }

    // -------------------------------------------------------------- token life

    @Test
    void refreshTokensRotateAndAReusedOneEndsTheConnection() throws Exception {
        User user = register("refresh");
        Client client = registerClient();
        Tokens first = connectWith(user, client, List.of("plan.read"), "plan.read offline_access");
        Tokens second = refresh(client, first.refresh()).andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", containsString("no-store")))
                .andReturn().getResponse().getContentAsString().transform(this::tokens);
        assertThat(second.access()).isNotEqualTo(first.access());
        assertThat(rpc(second.access(), "ping", Map.of()).has("result")).isTrue();

        refresh(client, first.refresh()).andExpect(status().isBadRequest()).andExpect(jsonPath("$.error").value("invalid_grant"));
        mcp(second.access(), Map.of("jsonrpc", "2.0", "id", 1, "method", "ping")).andExpect(status().isUnauthorized());
        refresh(client, second.refresh()).andExpect(status().isBadRequest());

        mockMvc.perform(post("/oauth/token").contentType(MediaType.APPLICATION_FORM_URLENCODED)
                        .header("Authorization", basic(client.id(), "wrong")).param("grant_type", "refresh_token")
                        .param("refresh_token", "x"))
                .andExpect(status().isUnauthorized()).andExpect(jsonPath("$.error").value("invalid_client"));
        mockMvc.perform(post("/oauth/token").contentType(MediaType.APPLICATION_FORM_URLENCODED)
                        .header("Authorization", basic(client.id(), client.secret())).param("grant_type", "password"))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.error").value("unsupported_grant_type"));
    }

    @Test
    void aCodeWorksOnceAndOnlyWithTheRightVerifier() throws Exception {
        User user = register("code");
        Client client = registerClient();
        String code = approvedCode(user, client, List.of("plan.read"), "plan.read");
        exchange(client, code, "wrong-verifier-0123456789-0123456789-0123456789").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("invalid_grant"));
        String code2 = approvedCode(user, client, List.of("plan.read"), "plan.read");
        Tokens tokens = exchange(client, code2, VERIFIER).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString().transform(this::tokens);
        exchange(client, code2, VERIFIER).andExpect(status().isBadRequest());
        mcp(tokens.access(), Map.of("jsonrpc", "2.0", "id", 1, "method", "ping")).andExpect(status().isUnauthorized());
    }

    @Test
    void disconnectRevokeAndPasswordChangeEndTheConnectionAtOnce() throws Exception {
        User user = register("disconnect");
        Tokens tokens = connect(user, List.of("plan.read"), "plan.read");
        long grantId = objectMapper.readTree(mockMvc.perform(get("/api/v1/connector/status")
                        .header("Authorization", "Bearer " + user.token()))
                .andReturn().getResponse().getContentAsString()).at("/apps/0/id").asLong();
        User other = register("disconnect-other");
        mockMvc.perform(delete("/api/v1/connector/grants/" + grantId).header("Authorization", "Bearer " + other.token()))
                .andExpect(status().isNotFound());
        mockMvc.perform(delete("/api/v1/connector/grants/" + grantId).header("Authorization", "Bearer " + user.token()))
                .andExpect(status().isNoContent());
        mcp(tokens.access(), Map.of("jsonrpc", "2.0", "id", 1, "method", "ping")).andExpect(status().isUnauthorized());

        Client client = registerClient();
        Tokens again = connectWith(user, client, List.of("plan.read"), "plan.read");
        mockMvc.perform(post("/oauth/revoke").contentType(MediaType.APPLICATION_FORM_URLENCODED)
                        .header("Authorization", basic(client.id(), client.secret())).param("token", again.refresh()))
                .andExpect(status().isOk());
        mcp(again.access(), Map.of("jsonrpc", "2.0", "id", 1, "method", "ping")).andExpect(status().isUnauthorized());

        Tokens third = connect(user, List.of("plan.read"), "plan.read");
        mockMvc.perform(post("/api/auth/change-password").header("Authorization", "Bearer " + user.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("currentPassword", PASSWORD, "newPassword", "Another-Harbor-Lamp-77"))))
                .andExpect(status().is2xxSuccessful());
        mcp(third.access(), Map.of("jsonrpc", "2.0", "id", 1, "method", "ping")).andExpect(status().isUnauthorized());
    }

    // -------------------------------------------------------- admin and pilot

    @Test
    void inPilotOnlyListedAccountsAndAdminsMayConnectAndOnlyAdminsChangeIt() throws Exception {
        jdbcTemplate.update("update connector_settings set mode = 'PILOT' where id = 1");
        User user = register("pilot");
        User admin = register("pilot-admin");
        jdbcTemplate.update("update app_users set role = 'ADMIN' where email = ?", admin.email());
        Client client = registerClient();

        String key = consentKey(client, "plan.read");
        mockMvc.perform(get("/api/v1/connector/requests/" + key).header("Authorization", "Bearer " + user.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.appName").value("Claude"))
                .andExpect(jsonPath("$.allowed").value(false));
        mockMvc.perform(post("/api/v1/connector/requests/" + key + "/approve").header("Authorization", "Bearer " + user.token())
                        .contentType(MediaType.APPLICATION_JSON).content(json(Map.of("scopes", List.of("plan.read")))))
                .andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/v1/admin/connector").header("Authorization", "Bearer " + user.token()))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/v1/admin/connector").header("Authorization", "Bearer " + admin.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.mode").value("PILOT"))
                .andExpect(jsonPath("$.mcpUrl").value("http://localhost:8080/mcp"));
        String body = mockMvc.perform(post("/api/v1/admin/connector/pilot-users").header("Authorization", "Bearer " + admin.token())
                        .contentType(MediaType.APPLICATION_JSON).content(json(Map.of("email", user.email()))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.pilotUsers.length()").value(1))
                .andReturn().getResponse().getContentAsString();
        long userId = objectMapper.readTree(body).at("/pilotUsers/0/userId").asLong();
        Tokens tokens = connectWith(user, client, List.of("plan.read"), "plan.read");
        assertThat(rpc(tokens.access(), "ping", Map.of()).has("result")).isTrue();

        mockMvc.perform(delete("/api/v1/admin/connector/pilot-users/" + userId).header("Authorization", "Bearer " + admin.token()))
                .andExpect(status().isOk());
        mcp(tokens.access(), Map.of("jsonrpc", "2.0", "id", 1, "method", "ping")).andExpect(status().isUnauthorized());

        String created = mockMvc.perform(post("/api/v1/admin/connector/clients").header("Authorization", "Bearer " + admin.token())
                        .contentType(MediaType.APPLICATION_JSON).content(json(Map.of("name", "Team Claude"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.clientSecret").isNotEmpty())
                .andExpect(jsonPath("$.client.redirectUris[0]").value(REDIRECT))
                .andReturn().getResponse().getContentAsString();
        long clientRowId = objectMapper.readTree(created).at("/client/id").asLong();
        mockMvc.perform(get("/api/v1/admin/connector/clients").header("Authorization", "Bearer " + admin.token()))
                .andExpect(status().isOk()).andExpect(jsonPath("$[0].name").value("Team Claude"));
        mockMvc.perform(post("/api/v1/admin/connector/clients/" + clientRowId + "/disable").header("Authorization", "Bearer " + admin.token()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.disabled").value(true));
        mockMvc.perform(post("/api/v1/admin/connector/clients").header("Authorization", "Bearer " + admin.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("name", "Bad", "redirectUris", List.of("http://insecure.example/cb")))))
                .andExpect(status().isBadRequest());

        mockMvc.perform(put("/api/v1/admin/connector/mode").header("Authorization", "Bearer " + admin.token())
                        .contentType(MediaType.APPLICATION_JSON).content(json(Map.of("mode", "OFF"))))
                .andExpect(status().isOk()).andExpect(jsonPath("$.mode").value("OFF"));
        String deniedLocation = mockMvc.perform(get("/oauth/authorize").param("client_id", client.id()).param("redirect_uri", REDIRECT)
                        .param("response_type", "code").param("code_challenge", challenge(VERIFIER))
                        .param("code_challenge_method", "S256"))
                .andExpect(status().isFound()).andReturn().getResponse().getHeader("Location");
        assertThat(deniedLocation).contains("error=access_denied");
    }

    @Test
    void mcpAnswersProtocolErrorsAndRefusesOtherSites() throws Exception {
        User user = register("protocol");
        Tokens tokens = connect(user, List.of("plan.read"), "plan.read");
        mockMvc.perform(post("/mcp").header("Authorization", "Bearer " + tokens.access())
                        .contentType(MediaType.APPLICATION_JSON).content("{not json"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.error.code").value(-32700));
        mcp(tokens.access(), Map.of("jsonrpc", "2.0", "id", 2, "method", "nope"))
                .andExpect(jsonPath("$.error.code").value(-32601));
        mcp(tokens.access(), Map.of("jsonrpc", "2.0", "id", 3, "method", "tools/call", "params", Map.of("name", "nope")))
                .andExpect(jsonPath("$.error.code").value(-32602));
        mcp(tokens.access(), Map.of("jsonrpc", "2.0", "method", "notifications/initialized"))
                .andExpect(status().isAccepted());
        mcp(tokens.access(), Map.of("jsonrpc", "1.0", "id", 4, "method", "ping"))
                .andExpect(jsonPath("$.error.code").value(-32600));
        mockMvc.perform(get("/mcp").header("Authorization", "Bearer " + tokens.access()))
                .andExpect(status().isMethodNotAllowed());
        mockMvc.perform(post("/mcp").header("Authorization", "Bearer " + tokens.access()).header("Origin", "https://evil.example")
                        .contentType(MediaType.APPLICATION_JSON).content(json(Map.of("jsonrpc", "2.0", "id", 5, "method", "ping"))))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/mcp").header("Authorization", "Bearer " + tokens.access()).header("Origin", "https://claude.ai")
                        .contentType(MediaType.APPLICATION_JSON).content(json(Map.of("jsonrpc", "2.0", "id", 6, "method", "ping"))))
                .andExpect(status().isOk());
        mockMvc.perform(post("/mcp").header("Authorization", "Bearer " + tokens.access()).header("MCP-Protocol-Version", "1999-01-01")
                        .contentType(MediaType.APPLICATION_JSON).content(json(Map.of("jsonrpc", "2.0", "id", 7, "method", "ping"))))
                .andExpect(status().isBadRequest());
        // One JSON-RPC message is capped at 256 KB.
        mockMvc.perform(post("/mcp").header("Authorization", "Bearer " + tokens.access())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"pad\":\"" + "x".repeat(256 * 1024) + "\"}"))
                .andExpect(status().isContentTooLarge());
        JsonNode badDate = tool(tokens.access(), "get_today", Map.of("date", "tomorrow"));
        assertThat(badDate.at("/result/isError").asBoolean()).isTrue();
        assertThat(text(tool(tokens.access(), "get_plan", Map.of("dream", "no such dream")))).contains("No dream matches");
    }

    // ------------------------------------------------------------------ helpers

    private record User(String token, String email) {
    }

    private record Client(String id, String secret) {
    }

    private record Tokens(String access, String refresh, String scope) {
    }

    private Tokens connect(User user, List<String> chosen, String requested) throws Exception {
        return connectWith(user, registerClient(), chosen, requested);
    }

    private Tokens connectWith(User user, Client client, List<String> chosen, String requested) throws Exception {
        String code = approvedCode(user, client, chosen, requested);
        return exchange(client, code, VERIFIER).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString().transform(this::tokens);
    }

    private String approvedCode(User user, Client client, List<String> chosen, String requested) throws Exception {
        String key = consentKey(client, requested);
        String body = mockMvc.perform(post("/api/v1/connector/requests/" + key + "/approve")
                        .header("Authorization", "Bearer " + user.token())
                        .contentType(MediaType.APPLICATION_JSON).content(json(Map.of("scopes", chosen))))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        URI redirect = URI.create(objectMapper.readTree(body).get("redirectUrl").asString());
        assertThat(redirect.toString()).startsWith(REDIRECT).contains("state=xyz");
        return query(redirect).get("code");
    }

    private String consentKey(Client client, String scope) throws Exception {
        MvcResult result = mockMvc.perform(get("/oauth/authorize")
                        .param("response_type", "code").param("client_id", client.id()).param("redirect_uri", REDIRECT)
                        .param("scope", scope).param("state", "xyz").param("code_challenge", challenge(VERIFIER))
                        .param("code_challenge_method", "S256").param("resource", "http://localhost:8080/mcp"))
                .andExpect(status().isFound()).andReturn();
        URI location = URI.create(result.getResponse().getHeader("Location"));
        assertThat(location.toString()).startsWith("http://localhost:5173/connect?request=");
        return query(location).get("request");
    }

    private ResultActions exchange(Client client, String code, String verifier) throws Exception {
        return mockMvc.perform(post("/oauth/token").contentType(MediaType.APPLICATION_FORM_URLENCODED)
                .header("Authorization", basic(client.id(), client.secret()))
                .param("grant_type", "authorization_code").param("code", code)
                .param("redirect_uri", REDIRECT).param("code_verifier", verifier));
    }

    private ResultActions refresh(Client client, String refreshToken) throws Exception {
        return mockMvc.perform(post("/oauth/token").contentType(MediaType.APPLICATION_FORM_URLENCODED)
                .param("client_id", client.id()).param("client_secret", client.secret())
                .param("grant_type", "refresh_token").param("refresh_token", refreshToken));
    }

    private Client registerClient() throws Exception {
        String body = mockMvc.perform(post("/oauth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("redirect_uris", List.of(REDIRECT), "client_name", "Claude",
                                "grant_types", List.of("authorization_code", "refresh_token")))))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        JsonNode node = objectMapper.readTree(body);
        return new Client(node.get("client_id").asString(), node.get("client_secret").asString());
    }

    private Tokens tokens(String body) {
        JsonNode node = objectMapper.readTree(body);
        assertThat(node.get("token_type").asString()).isEqualTo("Bearer");
        return new Tokens(node.get("access_token").asString(), node.get("refresh_token").asString(), node.get("scope").asString());
    }

    private ResultActions mcp(String accessToken, Map<String, Object> message) throws Exception {
        return mockMvc.perform(post("/mcp").header("Authorization", "Bearer " + accessToken)
                .contentType(MediaType.APPLICATION_JSON).accept(MediaType.APPLICATION_JSON, MediaType.TEXT_EVENT_STREAM)
                .content(json(message)));
    }

    private JsonNode rpc(String accessToken, String method, Map<String, Object> params) throws Exception {
        Map<String, Object> message = new LinkedHashMap<>();
        message.put("jsonrpc", "2.0");
        message.put("id", 1);
        message.put("method", method);
        message.put("params", params);
        String body = mcp(accessToken, message).andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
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

    private static Map<String, String> query(URI uri) {
        Map<String, String> values = new HashMap<>();
        for (String pair : uri.getRawQuery().split("&")) {
            int equals = pair.indexOf('=');
            values.put(URLDecoder.decode(pair.substring(0, equals), StandardCharsets.UTF_8),
                    URLDecoder.decode(pair.substring(equals + 1), StandardCharsets.UTF_8));
        }
        return values;
    }

    private static String challenge(String verifier) throws Exception {
        byte[] digest = MessageDigest.getInstance("SHA-256").digest(verifier.getBytes(StandardCharsets.US_ASCII));
        return Base64.getUrlEncoder().withoutPadding().encodeToString(digest);
    }

    private static String basic(String id, String secret) {
        return "Basic " + Base64.getEncoder().encodeToString((id + ":" + secret).getBytes(StandardCharsets.UTF_8));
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
