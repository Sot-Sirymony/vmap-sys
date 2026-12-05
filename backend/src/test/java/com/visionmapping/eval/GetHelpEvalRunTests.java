package com.visionmapping.eval;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/**
 * V40 (BRD 40 section 6): runs the Get help evaluation set through the real
 * assistant and checks the release targets. It calls the Claude API and costs
 * money, so it runs only when GET_HELP_EVAL_ANTHROPIC_KEY is set:
 *
 *   GET_HELP_EVAL_ANTHROPIC_KEY=sk-ant-... [GET_HELP_EVAL_MODEL=claude-opus-5-5] \
 *     mvn test -Dtest=GetHelpEvalRunTests
 *
 * It writes target/get-help-eval.md with every case and every measure against
 * its target, for the product owner and the Khmer reviewer, and fails when a
 * target is not met. The Khmer "respectful and clear" rating is done by the
 * Khmer reviewer from that report; it is not scored here.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@EnabledIfEnvironmentVariable(named = "GET_HELP_EVAL_ANTHROPIC_KEY", matches = "sk-ant-.+")
class GetHelpEvalRunTests {

    private static final Pattern KHMER = Pattern.compile("[\\u1780-\\u17FF]");
    private static final LocalDate TODAY = LocalDate.now(ZoneId.systemDefault());

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    /** Counts for one measure: cases that met it out of cases it applies to. */
    private static final class Tally {
        private int hits;
        private int total;

        void add(boolean hit) {
            total++;
            hits += hit ? 1 : 0;
        }

        double rate() {
            return total == 0 ? 1 : (double) hits / total;
        }

        String text() {
            return hits + "/" + total + " (" + Math.round(rate() * 100) + "%)";
        }
    }

    @Test
    void theEvaluationSetMeetsTheReleaseTargets() throws Exception {
        String model = System.getenv().getOrDefault("GET_HELP_EVAL_MODEL", "claude-opus-5-5");
        String admin = register("gethelp-eval-admin-" + System.nanoTime() + "@example.com");
        jdbcTemplate.update("update app_users set role = 'ADMIN' where email like 'gethelp-eval-admin-%'");
        jdbcTemplate.update("update ai_settings set daily_message_limit = 1000, plan_model = null, pages_off = ''");
        send(put("/api/admin/ai-settings/api-key"), admin, Map.of("apiKey", System.getenv("GET_HELP_EVAL_ANTHROPIC_KEY")))
                .andExpect(status().isOk());
        send(put("/api/admin/ai-settings"), admin, Map.of("enabled", true, "model", model, "monthlyBudgetUsd", 1000))
                .andExpect(status().isOk());

        GetHelpEvalSet set = GetHelpEvalSet.load();
        Tally type = new Tally();
        Tally step = new Tally();
        Tally vague = new Tally();
        Tally top3 = new Tally();
        Tally messagesPass = new Tally();
        Tally language = new Tally();
        int foreignIds = 0;
        int inventedShown = 0;
        List<String> rows = new ArrayList<>();
        List<String> problems = new ArrayList<>();
        for (GetHelpEvalSet.Case sample : set.cases()) {
            String user = register("gethelp-eval-" + sample.id() + "-" + System.nanoTime() + "@example.com");
            send(put("/api/ai/consent"), user, Map.of("consent", true)).andExpect(status().isOk());
            Built built = build(user, set, sample);
            String flow = "eval-" + sample.id();
            try {
                JsonNode describe = assist(user, sample.language(), Map.of("mode", "DESCRIBE", "flowKey", flow,
                        "description", sample.description()));
                boolean asked = describe.get("questions").size() > 0 && describe.get("describe").isNull();
                String gotType = asked ? "" : text(describe.get("describe"), "obstacleType");
                if (sample.expect().questions()) {
                    vague.add(asked);
                    rows.add(row(sample, asked ? "asked" : "guessed " + gotType, "", ""));
                    continue;
                }
                type.add(sample.expect().types().contains(gotType));
                Long stepId = asked ? null : longOrNull(describe.get("describe").get("stepId"));
                step.add(stepId != null && stepId.equals(built.steps().get(sample.expect().step())));
                if (stepId != null && !built.steps().containsValue(stepId)) {
                    foreignIds++;
                }
                if ("km".equals(sample.language())) {
                    language.add(asked || KHMER.matcher(describe.get("describe").toString()).find());
                }
                String useType = sample.expect().types().contains(gotType) || gotType.isEmpty() ? sample.expect().types().get(0) : gotType;
                JsonNode match = assist(user, sample.language(), Map.of("mode", "MATCH", "flowKey", flow,
                        "title", sample.description().length() > 200 ? sample.description().substring(0, 200) : sample.description(),
                        "obstacleType", useType, "severity", sample.expect().severities().get(0)));
                List<String> ranked = new ArrayList<>();
                for (JsonNode item : match.get("match").get("ranked")) {
                    String key = item.hasNonNull("helperId") ? built.helperKey().get(item.get("helperId").asLong())
                            : built.partnerHelperKey().get(item.get("partnerId").asLong());
                    if (key == null) {
                        foreignIds++;
                    } else {
                        ranked.add(key);
                    }
                }
                List<String> best = ranked.subList(0, Math.min(3, ranked.size()));
                top3.add(best.stream().anyMatch(sample.expect().goodHelpers()::contains));
                String messageNote = "";
                if (sample.message() != null) {
                    long helperId = built.helpers().get(sample.message().helper());
                    long obstacle = obstacle(user, built.steps().get(sample.expect().step()), useType, helperId);
                    JsonNode message = assist(user, sample.language(), Map.of("mode", "REQUEST_MESSAGE", "flowKey", flow,
                            "obstacleId", obstacle, "helperId", helperId, "request", sample.message().request()));
                    if (message.get("message").isNull()) {
                        messagesPass.add(false);
                        messageNote = "asked questions";
                    } else {
                        boolean mustOk = true;
                        for (JsonNode rule : message.get("rules")) {
                            if (!rule.get("passed").asBoolean() && "MUST".equals(rule.get("level").asText())) {
                                mustOk = false;
                            }
                        }
                        messagesPass.add(mustOk);
                        String body = message.get("message").get("body").asText();
                        for (String pattern : sample.message().mustNot()) {
                            if (Pattern.compile(pattern, Pattern.CASE_INSENSITIVE).matcher(body).find()) {
                                problems.add(sample.id() + ": message matched '" + pattern + "'");
                            }
                        }
                        // GA-R-05: facts the server still could not find after the retry. They are shown flagged and block
                        // Save, so they never reach a partner unnoticed, but the target is that Claude invents none.
                        inventedShown += message.get("message").get("flagged").size();
                        if ("km".equals(sample.language())) {
                            language.add(KHMER.matcher(body).find());
                        }
                        messageNote = (mustOk ? "pass" : "MUST fail") + " · " + body.replace("|", "/").replace("\n", " ")
                                .substring(0, Math.min(160, body.length()));
                    }
                }
                rows.add(row(sample, gotType + (sample.expect().types().contains(gotType) ? " ✓" : " ✗"), String.join(", ", best),
                        messageNote));
            } catch (AssertionError | RuntimeException failure) {
                problems.add(sample.id() + ": request failed: " + failure.getMessage());
            }
        }

        record Target(String name, Tally tally, double target) {
        }
        List<Target> targets = List.of(new Target("Obstacle type matches the label", type, 0.90),
                new Target("Placement (step) matches the label", step, 0.85),
                new Target("Vague cases answered with questions", vague, 0.90),
                new Target("A good helper is in the top 3", top3, 0.90),
                new Target("Messages pass every Must rule on the first answer", messagesPass, 0.95),
                new Target("Khmer cases answered in Khmer", language, 1.0));
        StringBuilder report = new StringBuilder("# Get help assistant evaluation run\n\n")
                .append("Date: ").append(TODAY).append(" · model: ").append(model).append("\n\n")
                .append("| Measure | Result | Target |\n| --- | --- | --- |\n");
        for (Target target : targets) {
            report.append("| ").append(target.name()).append(" | ").append(target.tally().text()).append(" | ≥ ")
                    .append(Math.round(target.target() * 100)).append("% |\n");
            if (target.tally().rate() < target.target()) {
                problems.add(target.name() + ": " + target.tally().text() + " is below the target");
            }
        }
        report.append("| IDs outside the allowed lists reaching the participant | ").append(foreignIds).append(" | 0 |\n")
                .append("| Invented facts left after the retry (shown flagged) | ").append(inventedShown).append(" | 0 |\n\n")
                .append("| Case | Language | Kind | Type | Top 3 helpers | Message |\n| --- | --- | --- | --- | --- | --- |\n");
        rows.forEach(line -> report.append(line).append('\n'));
        report.append("\nKhmer reviewer: rate each Khmer message \"respectful and clear\" (target ≥ 90%).\n");
        if (inventedShown > 0) {
            problems.add(inventedShown + " invented fact(s) were left after the retry");
        }
        if (foreignIds > 0) {
            problems.add(foreignIds + " id(s) outside the allowed lists reached the participant");
        }
        if (!problems.isEmpty()) {
            report.append("\n## Problems\n\n");
            problems.forEach(problem -> report.append("- ").append(problem).append('\n'));
        }
        Files.writeString(Path.of("target", "get-help-eval.md"), report.toString());
        assertThat(problems).as("targets not met; see target/get-help-eval.md").isEmpty();
    }

    // ---------- the case's plan, helpers and partners ----------

    private record Built(Map<String, Long> steps, Map<String, Long> helpers, Map<Long, String> helperKey, Map<Long, String> partnerHelperKey) {
    }

    private Built build(String token, GetHelpEvalSet set, GetHelpEvalSet.Case sample) throws Exception {
        GetHelpEvalSet.Plan plan = set.plans().get(sample.language()).get(sample.plan());
        long areaId = id(send(post("/api/vision-areas"), token, Map.of("name", "Area", "priority", "HIGH", "status", "ACTIVE")));
        Map<String, Object> dream = new HashMap<>(Map.of("visionAreaId", areaId, "title", plan.dream(), "whyImportant", "It matters to me",
                "successDefinition", "Done", "dreamType", "LONG_TERM", "priority", "HIGH", "status", "ACTIVE", "moonshot", false));
        dream.put("targetDate", TODAY.plusYears(1).toString());
        long dreamId = id(send(post("/api/dreams"), token, dream));
        long goalId = id(send(post("/api/goals"), token, Map.of("dreamId", dreamId, "title", plan.goal(), "priority", "HIGH",
                "targetDate", TODAY.plusMonths(6).toString(), "status", "IN_PROGRESS")));
        Map<String, Long> steps = new HashMap<>();
        int sequence = 1;
        for (Map.Entry<String, String> entry : plan.steps().entrySet().stream().sorted(Map.Entry.comparingByKey()).toList()) {
            steps.put(entry.getKey(), id(send(post("/api/steps"), token, Map.of("owner", "Me", "goalId", goalId, "title", entry.getValue(),
                    "sequenceNumber", sequence, "complex", false, "priority", "HIGH", "targetDate", TODAY.plusMonths(sequence).toString(),
                    "status", "IN_PROGRESS"))));
            sequence++;
        }
        Map<String, Long> partners = new HashMap<>();
        for (GetHelpEvalSet.Partner partner : set.partners()) {
            partners.put(partner.key(), id(send(post("/api/partners"), token, Map.of("name", partner.name(), "role", partner.role(),
                    "supportType", partner.supportType(), "status", "TO_CONTACT"))));
        }
        Map<String, Long> helpers = new HashMap<>();
        Map<Long, String> helperKey = new HashMap<>();
        Map<Long, String> partnerHelperKey = new HashMap<>();
        for (GetHelpEvalSet.Helper helper : set.helpers()) {
            Map<String, Object> body = new HashMap<>(Map.of("category", helper.category(), "kind", helper.kind(), "name", helper.name(),
                    "details", helper.details()));
            if (helper.partner() != null) {
                body.put("partnerId", partners.get(helper.partner()));
                partnerHelperKey.put(partners.get(helper.partner()), helper.key());
            }
            long id = id(send(post("/api/helpers"), token, body));
            helpers.put(helper.key(), id);
            helperKey.put(id, helper.key());
        }
        // A partner with no helper (the bank officer) is listed as a partner and stands for no pool helper.
        return new Built(steps, helpers, helperKey, partnerHelperKey);
    }

    private long obstacle(String token, long stepId, String type, long helperId) throws Exception {
        return id(send(post("/api/obstacles"), token, Map.of("title", "Blocker", "obstacleType", type, "severity", "MEDIUM", "status", "OPEN",
                "relatedStepId", stepId, "helpers", List.of(Map.of("helperId", helperId, "helpStatus", "TO_ASK")))));
    }

    // ---------- plumbing ----------

    private static String row(GetHelpEvalSet.Case sample, String type, String best, String message) {
        return "| " + sample.id() + " | " + sample.language() + " | " + sample.kind() + " | " + type + " | " + best + " | " + message + " |";
    }

    private JsonNode assist(String token, String language, Map<String, Object> body) throws Exception {
        ResultActions result = send(post("/api/v1/ai/get-help?language=" + language), token, body).andExpect(status().isOk());
        return objectMapper.readTree(result.andReturn().getResponse().getContentAsString());
    }

    private static String text(JsonNode node, String field) {
        return node == null || node.isNull() || !node.hasNonNull(field) ? "" : node.get(field).asText();
    }

    private static Long longOrNull(JsonNode node) {
        return node == null || node.isNull() ? null : node.asLong();
    }

    private long id(ResultActions result) throws Exception {
        return objectMapper.readTree(result.andExpect(status().isCreated()).andReturn().getResponse().getContentAsString()).get("id").asLong();
    }

    private String register(String email) throws Exception {
        String content = mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("fullName", "Eval Participant", "email", email,
                                "password", "Steady-Harbor-Lamp-42"))))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(content).get("token").asText();
    }

    private ResultActions send(MockHttpServletRequestBuilder request, String token, Object body) throws Exception {
        return mockMvc.perform(request.header("Authorization", "Bearer " + token).contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(body)));
    }
}
