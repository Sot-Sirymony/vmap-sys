package com.visionmapping.service.batch;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doAnswer;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.visionmapping.service.connector.mcp.McpBatchOps;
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
import org.springframework.dao.QueryTimeoutException;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import tools.jackson.databind.JsonNode;

/** V90 (FR-90-29 to FR-90-33): the same batches from Claude's connector, request ids and error kinds. */
class PlanBatchConnectorFlowTests extends PlanBatchTestSupport {

    private static final String REDIRECT = "https://claude.ai/api/mcp/auth_callback";
    private static final String VERIFIER = "a-very-long-pkce-verifier-0123456789-abcdefghijklmnop";
    private static final String SCOPES = "plan.read plan.write plan.archive offline_access";

    @MockitoSpyBean
    private McpBatchOps ops;

    @BeforeEach
    void everyoneMayConnect() {
        jdbcTemplate.update("update connector_settings set mode = 'ALL' where id = 1");
    }

    @AfterEach
    void backToPilot() {
        jdbcTemplate.update("update connector_settings set mode = 'PILOT' where id = 1");
    }

    @Test
    void thirtyTasksStartAtOnceAndAreFollowedToTheEnd() throws Exception {
        Person person = person("claude30");
        String token = connect(person, List.of("plan.read", "plan.write"), SCOPES).access();
        List<Map<String, Object>> rows = new java.util.ArrayList<>(tasks(person, 30));
        rows.add(Map.of("add_task_to", person.step(), "title", "Bad date", "due_date", "soon"));
        JsonNode answer = tool(token, "start_plan_batch", Map.of("changes", rows, "request_id", "thirty"));
        assertOk(answer);
        JsonNode started = result(answer);
        assertThat(started.get("started").asBoolean()).isTrue();
        assertThat(started.get("saving").asInt()).isEqualTo(30);
        assertThat(started.at("/refused/0/title").asString()).isEqualTo("Bad date");
        assertThat(started.at("/refused/0/failure").asString()).isEqualTo("FIX_INPUT");
        String id = started.get("batch_id").asString();
        // Following it 40 times uses none of the 60 calls a minute of the other tools.
        for (int i = 0; i < 40; i++) {
            assertOk(tool(token, "get_plan_batch", Map.of("batch_id", id)));
        }
        assertThat(result(tool(token, "get_plan_batch", Map.of("batch_id", id))).get("waiting").asInt()).isEqualTo(30);
        // The same request again gives the same batch.
        assertThat(result(tool(token, "start_plan_batch", Map.of("changes", rows, "request_id", "thirty"))).get("batch_id").asString())
                .isEqualTo(id);
        worker.drain();
        JsonNode ended = result(tool(token, "get_plan_batch", Map.of("batch_id", id)));
        assertThat(ended.get("state").asString()).isEqualTo("DONE");
        assertThat(ended.get("done").asInt()).isEqualTo(30);
        assertThat(ended.at("/items/0/code").asString()).startsWith("T-");
        assertThat(titles(person)).hasSize(30).doesNotHaveDuplicates();
        assertOk(tool(token, "list_late", Map.of()));
        // One undo for the whole batch.
        String undo = ended.get("undo").asString();
        long change = Long.parseLong(undo.replaceAll("^.*change_id (\\d+)\\.$", "$1"));
        assertOk(tool(token, "undo_change", Map.of("change_id", change)));
        assertThat(jdbcTemplate.queryForObject("select count(*) from task_items t join app_users u on u.id = t.user_id "
                + "where u.email = ? and t.archived = false", Integer.class, person.email())).isZero();
    }

    /** V147 (FR-147-02): an unknown field refuses its own row, in both row shapes, and the others are saved. */
    @Test
    void aRowWithAnUnknownFieldIsRefusedAndTheOthersAreSaved() throws Exception {
        Person person = person("unknown-field");
        String token = connect(person, List.of("plan.read", "plan.write"), SCOPES).access();
        List<Map<String, Object>> rows = List.of(
                Map.of("add_task_to", person.step(), "title", "Good row", "due_date", "2030-01-01"),
                Map.of("add_task_to", person.step(), "title", "Bad row", "due_date", "2030-01-01", "hours_planned", 2),
                Map.of("tool", "add_task", "input", Map.of("step", person.step(), "title", "Bad tool row", "due", "2030-01-01")));
        JsonNode started = result(tool(token, "start_plan_batch", Map.of("changes", rows)));
        assertThat(started.get("saving").asInt()).as(started.toString()).isEqualTo(1);
        assertThat(started.get("refused").toString()).contains("no field named hours_planned").contains("no field named due");
        worker.drain();
        assertThat(titles(person)).containsExactly("Good row");
    }

    @Test
    void aBatchBelongsToItsConnection() throws Exception {
        Person person = person("grant");
        String token = connect(person, List.of("plan.read", "plan.write"), SCOPES).access();
        String second = connect(person, List.of("plan.read", "plan.write"), SCOPES).access();
        Person other = person("grant-other");
        String theirs = connect(other, List.of("plan.read", "plan.write"), SCOPES).access();
        String id = result(tool(token, "start_plan_batch", Map.of("changes", tasks(person, 2)))).get("batch_id").asString();
        for (String wrong : List.of(second, theirs)) {
            for (String name : List.of("get_plan_batch", "retry_plan_batch", "cancel_plan_batch")) {
                JsonNode refused = tool(wrong, name, Map.of("batch_id", id));
                assertError(refused, "No batch of this connection has that id.");
                assertThat(refused.at("/result/structuredContent/error/kind").asString()).isEqualTo("NOT_FOUND");
            }
        }
        // The person themselves can stop it, from Claude or the app.
        assertThat(result(tool(token, "cancel_plan_batch", Map.of("batch_id", id))).get("cancelled").asInt()).isEqualTo(2);
        worker.drain();
        assertThat(titles(person)).isEmpty();
    }

    @Test
    void failedRowsAreRetriedAndReadOnlyConnectionsStartNothing() throws Exception {
        Person person = person("claude-retry");
        String token = connect(person, List.of("plan.read", "plan.write"), SCOPES).access();
        java.util.concurrent.atomic.AtomicBoolean down = new java.util.concurrent.atomic.AtomicBoolean(true);
        doAnswer(call -> {
            if (call.getArgument(2) != null && down.get()) {
                throw new QueryTimeoutException("slow");
            }
            return call.callRealMethod();
        }).when(ops).save(any(), any(), any(), any());
        String id = result(tool(token, "start_plan_batch", Map.of("changes", tasks(person, 1)))).get("batch_id").asString();
        for (int i = 0; i < 6; i++) {
            worker.drain();
            jdbcTemplate.update("update plan_batch_items set next_try_at = created_at where next_try_at is not null");
        }
        JsonNode failed = result(tool(token, "get_plan_batch", Map.of("batch_id", id)));
        assertThat(failed.get("state").asString()).isEqualTo("PARTLY_DONE");
        assertThat(failed.at("/items/0/failure").asString()).isEqualTo("TEMPORARY");
        assertThat(failed.get("next").asString()).contains("retry_plan_batch");
        down.set(false);
        assertThat(result(tool(token, "retry_plan_batch", Map.of("batch_id", id))).get("waiting").asInt()).isEqualTo(1);
        worker.drain();
        assertThat(titles(person)).hasSize(1);

        String reader = connect(person, List.of("plan.read"), SCOPES).access();
        JsonNode refused = tool(reader, "start_plan_batch", Map.of("changes", tasks(person, 1)));
        assertThat(refused.at("/result/isError").asBoolean(true)).isTrue();
        // An archive needs its own permission: refused in the answer, never saved.
        JsonNode archive = result(tool(token, "start_plan_batch", Map.of("changes",
                List.of(Map.of("tool", "archive_item", "input", Map.of("item", person.goal()))))));
        assertThat(archive.get("started").asBoolean()).isFalse();
        assertThat(archive.at("/refused/0/failure").asString()).isEqualTo("NOT_ALLOWED");
    }

    /** V102 (FR-102-28): an archive in a batch is undone as a whole; a restore that needs an answer is not saved. */
    @Test
    void anArchiveInABatchKeepsItsGroup() throws Exception {
        Person person = person("batch-archive");
        String token = connect(person, List.of("plan.read", "plan.write", "plan.archive"), SCOPES + " plan.archive").access();
        assertOk(tool(token, "add_task", Map.of("step", person.step(), "title", "Goes along", "due_date", TODAY.plusDays(4).toString())));
        JsonNode started = result(tool(token, "start_plan_batch", Map.of("changes",
                List.of(Map.of("tool", "archive_item", "input", Map.of("item", person.goal()))))));
        String id = started.get("batch_id").asString();
        worker.drain();
        assertThat(result(tool(token, "get_plan_batch", Map.of("batch_id", id))).get("state").asString()).isEqualTo("DONE");
        assertThat(jdbcTemplate.queryForObject("select count(distinct archive_group) from task_items where title = 'Goes along' and archived",
                Integer.class)).isEqualTo(1);

        jdbcTemplate.update("update goals set archive_group = null");
        jdbcTemplate.update("update task_items set archive_group = null");
        jdbcTemplate.update("update vision_steps set archive_group = null");
        JsonNode refused = result(tool(token, "start_plan_batch", Map.of("changes",
                List.of(Map.of("tool", "restore_item", "input", Map.of("item", person.goal()))))));
        assertThat(refused.toString()).contains("Restore them as well?");
        assertThat(jdbcTemplate.queryForObject("select archived from task_items where title = 'Goes along'", Boolean.class)).isTrue();
    }

    @Test
    void theSameRequestIdAddsOnce() throws Exception {
        Person person = person("once");
        String token = connect(person, List.of("plan.read", "plan.write"), SCOPES).access();
        Map<String, Object> add = Map.of("step", person.step(), "title", "Once", "due_date", TODAY.plusDays(4).toString(), "request_id", "abc");
        JsonNode first = tool(token, "add_task", add);
        assertOk(first);
        JsonNode second = tool(token, "add_task", add);
        assertOk(second);
        assertThat(result(second)).isEqualTo(result(first));
        assertThat(titles(person)).containsExactly("Once");
        // A failed call leaves the id free; the same id for another tool is refused.
        assertError(tool(token, "add_goal", Map.of("dream", "D-001", "title", "Other", "request_id", "abc")), "already used");
        assertError(tool(token, "add_task", Map.of("step", person.step(), "title", "Late", "due_date", "soon", "request_id", "def")), "Do not retry");
        assertOk(tool(token, "add_task", Map.of("step", person.step(), "title", "Late", "due_date", TODAY.plusDays(4).toString(),
                "request_id", "def")));
        // After a day the id may be used again.
        jdbcTemplate.update("update connector_requests set created_at = created_at - interval '25' hour");
        assertOk(tool(token, "add_task", add));
        assertThat(titles(person)).hasSize(3);
        // Another person's id never meets this one.
        Person other = person("once-other");
        String theirs = connect(other, List.of("plan.read", "plan.write"), SCOPES).access();
        assertOk(tool(theirs, "add_task", Map.of("step", other.step(), "title", "Mine", "due_date", TODAY.plusDays(4).toString(),
                "request_id", "abc")));
        assertThat(titles(other)).containsExactly("Mine");
    }

    @Test
    void aRateLimitSaysHowLongToWait() throws Exception {
        Person person = person("limit");
        String token = connect(person, List.of("plan.read", "plan.write"), SCOPES).access();
        JsonNode last = null;
        for (int i = 0; i < 61; i++) {
            last = tool(token, "list_dreams", Map.of());
        }
        assertThat(last.toString()).contains("Temporary: try this again in").contains("retry_after_seconds");
        // Following a batch has its own allowance.
        assertError(tool(token, "get_plan_batch", Map.of("batch_id", "pb_none")), "No batch of this connection");
    }

    private record Tokens(String access, String scope) {
    }

    private Tokens connect(Person person, List<String> chosen, String requested) throws Exception {
        String clientBody = mockMvc.perform(post("/oauth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("redirect_uris", List.of(REDIRECT), "client_name", "Claude",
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
                        .header("Authorization", "Bearer " + person.token())
                        .contentType(MediaType.APPLICATION_JSON).content(objectMapper.writeValueAsString(Map.of("scopes", chosen))))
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
                        .content(objectMapper.writeValueAsString(message)))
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
}
