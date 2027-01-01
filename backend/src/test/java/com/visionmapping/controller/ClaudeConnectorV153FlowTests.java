package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.DayOfWeek;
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
 * V153 (BRD V153): the guided weekly review by conversation, read and written
 * through the {@code weekly_review} kind.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ClaudeConnectorV153FlowTests {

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
    private static final LocalDate TODAY = LocalDate.now();
    private static final LocalDate MONDAY = TODAY.with(DayOfWeek.MONDAY);

    @Test
    void theWeekIsReadSavedContinuedFinishedAndUndone() throws Exception {
        User user = register("week");
        Plan plan = plan(user);
        String token = connect(user, SCOPES, ALL).access();
        long blocked = task(user.token(), plan.stepId(), "Write the draft", TODAY.plusDays(20));
        long late = task(user.token(), plan.stepId(), "Send the form", TODAY.minusDays(3));
        String blockedCode = code(user, blocked);
        String lateCode = code(user, late);
        assertOk(tool(token, "update_task", Map.of("task", plan.taskCode(), "status", "COMPLETED")));
        assertOk(tool(token, "update_task", Map.of("task", blockedCode, "status", "BLOCKED", "blocker_reason", "No data")));

        // Last week's finished review is what this week starts from.
        ran(token, "weekly_review", MONDAY.minusWeeks(1), "save", Map.of("next_actions", "Call Sokha", "finish", true,
                "next_week_focus", "Finish the draft", "top_items", List.of(lateCode)));

        JsonNode week = read(token, TODAY);
        assertThat(week.get("status").asString()).isEqualTo("none");
        assertThat(week.get("finished_this_week").toString()).contains(plan.taskCode());
        assertThat(week.get("stuck").toString()).contains(blockedCode).contains("No data");
        assertThat(week.get("late").toString()).contains(lateCode);
        assertThat(week.get("last_week").get("nextActions").asString()).isEqualTo("Call Sokha");
        assertThat(week.get("still_empty").toString()).contains("lessons_learned");

        JsonNode first = ran(token, "weekly_review", TODAY, "save", Map.of("lessons_learned", "Start early",
                "extra_moved", "Met my mentor", "in_the_way", "A long commute"));
        assertThat(first.get("status").asString()).isEqualTo("unfinished");
        long id = first.get("review_id").asLong();
        JsonNode review = first.get("review");
        assertThat(review.get("completedTasks").asString()).contains(plan.taskCode() + " Search Google Scholar")
                .contains("Met my mentor");
        assertThat(review.get("blockedTasks").asString()).contains(blockedCode + " Write the draft: No data")
                .contains("A long commute");
        assertThat(review.get("delayedTasks").asString()).contains(lateCode);

        // A second save changes the same review and keeps what was not sent.
        JsonNode second = ran(token, "weekly_review", TODAY, "save",
                Map.of("next_actions", "Book a room", "top_items", List.of(lateCode, blockedCode)));
        assertThat(second.get("review_id").asLong()).isEqualTo(id);
        review = second.get("review");
        assertThat(review.get("lessonsLearned").asString()).isEqualTo("Start early");
        assertThat(review.get("completedTasks").asString()).contains("Met my mentor").contains(plan.taskCode());
        assertThat(review.get("blockedTasks").asString()).contains("A long commute");
        assertThat(review.get("topItems")).hasSize(2);

        // The app's rules refuse, and nothing changes.
        assertError(runWeek(token, Map.of("top_items",
                List.of(lateCode, blockedCode, plan.stepCode(), plan.taskCode()))), "three");
        assertError(runWeek(token, Map.of("lesson", "x")), "lesson");
        assertError(runWeek(token, Map.of("moved", List.of("T-999999"))), "Not finished");

        ran(token, "weekly_review", TODAY, "save", Map.of("moved", List.of(), "extra_moved", "", "finish", true));
        JsonNode finished = read(token, TODAY);
        assertThat(finished.get("status").asString()).isEqualTo("finished");
        assertThat(finished.at("/review/completedTasks").asString("")).isEmpty();
        assertThat(api(user, "/api/reviews/" + id).get("nextActions").asString()).isEqualTo("Book a room");

        // A next action becomes a task, and an inner blocker gets its weekly answer.
        assertOk(tool(token, "add_record", Map.of("kind", "follow_up", "fields", Map.of("source_type", "REVIEW",
                "source_id", id, "kind", "TASK", "title", "Book a room", "owner", "Me", "priority", "MEDIUM",
                "date", TODAY.plusDays(7).toString(), "step_id", plan.stepId(), "source_text", "Book a room"))));
        JsonNode blocker = result(tool(token, "add_record", Map.of("kind", "inner_blocker",
                "fields", Map.of("blocker", "I put it off", "practice", "Start for five minutes"))));
        assertThat(read(token, TODAY).get("inner_blockers").toString()).contains("I put it off");
        assertOk(run(token, "inner_checkin", id, "answer",
                Map.of("inner_blocker_id", blocker.at("/added/id").asLong(), "answer", "YES")));

        JsonNode weeks = result(tool(token, "list_records", Map.of("kind", "weekly_review"))).get("records");
        assertThat(weeks).hasSize(2);
        assertThat(weeks.get(0).get("week_start").asString()).isEqualTo(MONDAY.toString());

        // The last change is taken back: the review is as it was before finishing.
        assertOk(tool(token, "undo_change", Map.of("change_id", changeId(token, "update_review"))));
        JsonNode undone = api(user, "/api/reviews/" + id);
        assertThat(undone.get("draft").asBoolean()).isTrue();
        assertThat(undone.get("completedTasks").asString()).contains("Met my mentor");

        assertOk(tool(token, "archive_item", Map.of("kind", "review", "id", id)));
        assertThat(read(token, TODAY).get("status").asString()).isEqualTo("none");
        assertOk(tool(token, "restore_item", Map.of("kind", "review", "id", id)));
        assertThat(read(token, TODAY).get("status").asString()).isEqualTo("unfinished");
        assertThat(text(tool(token, "describe_kinds", Map.of())).getBytes(StandardCharsets.UTF_8)).hasSizeLessThan(8 * 1024);
    }

    @Test
    void aWeekIsTheOwnersOnlyAndSavingNeedsTheWritePermission() throws Exception {
        User user = register("mine");
        plan(user);
        String token = connect(user, SCOPES, ALL).access();
        ran(token, "weekly_review", TODAY, "save", Map.of("lessons_learned", "Only mine"));

        User other = register("theirs");
        String theirs = connect(other, SCOPES, ALL).access();
        assertThat(read(theirs, TODAY).toString()).doesNotContain("Only mine");
        assertThat(result(tool(theirs, "list_records", Map.of("kind", "weekly_review"))).get("records")).isEmpty();

        String readOnly = connect(user, List.of("plan.read"), ALL).access();
        assertThat(read(readOnly, TODAY).toString()).contains("Only mine");
        assertThat(runWeek(readOnly, Map.of("lessons_learned", "x")).toString())
                .contains("error");
        assertThat(read(token, TODAY).at("/review/lessonsLearned").asString()).isEqualTo("Only mine");
    }

    private JsonNode runWeek(String token, Map<String, Object> inputs) throws Exception {
        return tool(token, "run_action", Map.of("kind", "weekly_review", "id", TODAY.toString(), "action", "save",
                "inputs", inputs));
    }

    private JsonNode read(String token, LocalDate date) throws Exception {
        JsonNode answer = tool(token, "get_record", Map.of("kind", "weekly_review", "id", date.toString()));
        assertOk(answer);
        return result(answer);
    }

    private JsonNode ran(String token, String kind, LocalDate date, String action, Map<String, Object> inputs) throws Exception {
        JsonNode answer = tool(token, "run_action", Map.of("kind", kind, "id", date.toString(), "action", action, "inputs", inputs));
        assertOk(answer);
        return result(answer).get("result");
    }

    private String code(User user, long taskId) throws Exception {
        return api(user, "/api/tasks/" + taskId).get("code").asString();
    }

    private JsonNode run(String token, String kind, Long id, String action, Map<String, Object> inputs) throws Exception {
        Map<String, Object> arguments = new LinkedHashMap<>(Map.of("kind", kind, "action", action, "inputs", inputs));
        if (id != null) {
            arguments.put("id", String.valueOf(id));
        }
        return tool(token, "run_action", arguments);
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
