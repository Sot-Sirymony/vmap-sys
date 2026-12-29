package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.visionmapping.support.FlowClient;
import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/** V134 phase 4 (FR-134-25 to FR-134-32): what steps cost, the money for a dream, and early warnings. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class DreamMoneyFlowTests {

    private static final LocalDate TODAY = LocalDate.now();
    private static final LocalDate NEXT_MONTH = TODAY.withDayOfMonth(1).plusMonths(1);

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbc;

    private FlowClient client;
    private String token;
    private long dream;
    private long goal;

    @BeforeEach
    void aDreamWithAGoal() throws Exception {
        client = new FlowClient(mockMvc, objectMapper);
        token = client.register("Money");
        long area = id(post("/api/vision-areas"), Map.of("name", "Career", "priority", "HIGH", "status", "ACTIVE"));
        dream = newDream(area, "Work as a data analyst");
        goal = newGoal(dream);
    }

    /** AC-134-08, with the plan of 6.6 moved to this year's months. */
    @Test
    void theFirstShortMonthIsNamedAndMovingTheCourseSolvesIt() throws Exception {
        cost(step("Books", TODAY), "300");
        cost(step("Laptop", NEXT_MONTH), "500");
        long course = step("Course", NEXT_MONTH.plusDays(9));
        cost(course, "900");
        cost(step("Exam", NEXT_MONTH.plusMonths(6)), "400");
        assertThat(warnings()).isEmpty();

        JsonNode saved = client.read(money("USD", "1500", "100").andExpect(status().isOk()));
        assertThat(saved.get("total").decimalValue()).isEqualByComparingTo("2100");
        assertThat(saved.get("withoutCost").asInt()).isZero();
        assertThat(saved.get("goals").get(0).get("total").decimalValue()).isEqualByComparingTo("2100");

        JsonNode shortage = warning("MONEY_SHORT").orElseThrow();
        assertThat(shortage.get("on").asString()).isEqualTo(NEXT_MONTH.toString());
        assertThat(shortage.get("amount").decimalValue()).isEqualByComparingTo("100");
        assertThat(shortage.get("currency").asString()).isEqualTo("USD");
        assertThat(shortage.get("items").valueStream().map(item -> item.get("title").asString()).toList()).containsExactly("Course", "Laptop", "Books");
        assertThat(shortage.get("items").get(0).get("fitsFrom").asString()).isEqualTo(NEXT_MONTH.plusMonths(1).toString());

        // FR-134-31: hidden while the figures are the same, and back when they change.
        Map<String, Object> hide = Map.of("kind", "MONEY_SHORT", "figures", shortage.get("figures").asString(), "hidden", true);
        client.send(put(warningsPath()), token, hide).andExpect(status().isNoContent());
        client.send(put(warningsPath()), token, hide).andExpect(status().isNoContent());
        assertThat(warning("MONEY_SHORT").orElseThrow().get("hidden").asBoolean()).isTrue();
        cost(course, "950");
        assertThat(warning("MONEY_SHORT").orElseThrow().get("hidden").asBoolean()).isFalse();
        client.send(put(warningsPath()), token, Map.of("kind", "MONEY_SHORT", "figures", "x", "hidden", false)).andExpect(status().isNoContent());

        cost(course, "900");
        client.send(put("/api/steps/" + course), token, stepBody("Course", NEXT_MONTH.plusMonths(1))).andExpect(status().isOk());
        assertThat(warnings()).isEmpty();
    }

    /** AC-134-09, FR-134-26: no cost is "not known", 0 is free, and a payment can be taken back. */
    @Test
    void noCostIsNamedAndAPaymentCanBeUndone() throws Exception {
        long unknown = step("Ask around", TODAY);
        long free = step("Free talk", TODAY);
        long undated = client.read(client.send(post("/api/steps"), token, stepBody("Some day", null)).andExpect(status().isCreated())).get("id").asLong();
        cost(free, "0");
        cost(undated, "75.50");
        client.send(get("/api/steps/" + unknown + "/cost"), token, null).andExpect(jsonPath("$.estimatedCost").isEmpty())
                .andExpect(jsonPath("$.currency").value("USD"));
        // No money is given, so there is nothing to warn about yet.
        assertThat(warnings()).isEmpty();
        JsonNode saved = client.read(money("USD", "100", null).andExpect(status().isOk()));
        assertThat(saved.get("withoutCost").asInt()).isEqualTo(1);
        assertThat(saved.get("withoutDate").decimalValue()).isEqualByComparingTo("75.50");
        assertThat(warning("COSTS_MISSING").orElseThrow().get("items").get(0).get("id").asLong()).isEqualTo(unknown);
        assertThat(warning("MONEY_SHORT")).isEmpty();

        pay(unknown, "130", TODAY.plusDays(2)).andExpect(status().isBadRequest());
        pay(unknown, "130", TODAY).andExpect(status().isOk()).andExpect(jsonPath("$.paidOn").value(TODAY.toString()));
        JsonNode after = client.read(client.send(get(moneyPath()), token, null));
        assertThat(after.get("leftNow").decimalValue()).isEqualByComparingTo("-30");
        assertThat(after.get("paid").decimalValue()).isEqualByComparingTo("130");
        assertThat(warning("MONEY_SHORT").orElseThrow().get("amount").decimalValue()).isEqualByComparingTo("30");
        assertThat(warning("COSTS_MISSING")).isEmpty();

        // The amount left is what is left today, so a payment that was there already is in it.
        assertThat(client.read(money("USD", "20", null)).get("leftNow").decimalValue()).isEqualByComparingTo("20");
        client.send(delete("/api/steps/" + unknown + "/payment"), token, null).andExpect(status().isOk()).andExpect(jsonPath("$.paidCost").isEmpty());
        assertThat(jdbc.queryForObject("select count(*) from step_costs where step_id = ?", Integer.class, unknown)).isZero();

        pay(free, "5", TODAY.minusDays(3)).andExpect(status().isOk());
        client.send(delete("/api/steps/" + free + "/payment"), token, null).andExpect(jsonPath("$.estimatedCost").value(0.0));
        client.send(put("/api/steps/" + free + "/cost"), token, new HashMap<>()).andExpect(jsonPath("$.estimatedCost").isEmpty());
        // A monthly amount alone says nothing.
        money("USD", null, "10").andExpect(status().isBadRequest());
        money("USD", null, null).andExpect(status().isOk()).andExpect(jsonPath("$.leftNow").isEmpty());
        assertThat(warnings()).isEmpty();
    }

    /** NFR-134-09, D-134-5: one currency for each dream, and riel without cents. */
    @Test
    void aDreamHasOneCurrency() throws Exception {
        long books = step("Books", TODAY);
        cost(books, "10.50");
        money("KHR", "40000", null).andExpect(status().isBadRequest()).andExpect(jsonPath("$.message").value(containsString("Riel")));
        cost(books, "10");
        money("KHR", "40000", null).andExpect(status().isOk()).andExpect(jsonPath("$.steps[0].currency").value("KHR"));
        client.send(put("/api/steps/" + books + "/cost"), token, Map.of("estimatedCost", "0.5")).andExpect(status().isBadRequest());
        client.send(put("/api/steps/" + books + "/cost"), token, Map.of("estimatedCost", "-1")).andExpect(status().isBadRequest());
        pay(books, "12000", TODAY).andExpect(status().isOk());

        // Under a dream with another currency the amount is not counted, and it is not changed without a word.
        long area = id(post("/api/vision-areas"), Map.of("name", "Home", "priority", "HIGH", "status", "ACTIVE"));
        long other = newDream(area, "Own a home");
        Map<String, Object> moved = stepBody("Books", TODAY);
        moved.put("goalId", newGoal(other));
        client.send(put("/api/steps/" + books), token, moved).andExpect(status().isOk());
        client.send(get("/api/dreams/" + other + "/money"), token, null).andExpect(jsonPath("$.total").value(0))
                .andExpect(jsonPath("$.withoutCost").value(1));
        client.send(put("/api/steps/" + books + "/cost"), token, Map.of("estimatedCost", "3")).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(containsString("another currency")));
        client.send(delete("/api/steps/" + books + "/payment"), token, null).andExpect(status().isOk());
        client.send(put("/api/steps/" + books + "/cost"), token, Map.of("estimatedCost", "3")).andExpect(jsonPath("$.currency").value("USD"));
    }

    /** 6.5: the warnings that are not about money. */
    @Test
    void hoursGapsAndObstaclesWarnToo() throws Exception {
        long work = step("Practise", TODAY.plusDays(1));
        jdbc.update("update app_users set plan_hours_per_week = 1 where id = (select user_id from vision_steps where id = ?)", work);
        jdbc.update("update vision_steps set estimated_hours = 30 where id = ?", work);
        long gap = id(post("/api/self-assessment-items"), Map.of("dreamId", dream, "kind", "WEAKNESS", "description", "SQL",
                "source", "CURRENT_SITUATION", "level", "NOT_SHOWN"));
        client.send(put("/api/self-assessment-items/" + gap + "/top-gap"), token, Map.of("topGap", true)).andExpect(status().isOk());
        id(post("/api/obstacles"), Map.of("title", "No teacher", "obstacleType", "SKILL", "severity", "MEDIUM", "status", "OPEN",
                "relatedStepId", work, "relatedDreamId", dream));

        assertThat(warning("HOURS").orElseThrow().get("count").asInt()).isPositive();
        assertThat(warning("TOP_GAP").orElseThrow().get("items").get(0).get("title").asString()).isEqualTo("SQL");
        assertThat(warning("NO_HELPER").orElseThrow().get("items").get(0).get("title").asString()).isEqualTo("No teacher");
        assertThat(warning("SITUATION_OLD")).isEmpty();

        client.send(post("/api/current-situation/still-right"), token, null).andExpect(status().isOk());
        jdbc.update("update current_situations set checked_at = ? where user_id = (select user_id from dreams where id = ?)",
                java.sql.Timestamp.from(Instant.now().minus(40, ChronoUnit.DAYS)), dream);
        assertThat(warning("SITUATION_OLD")).isPresent();

        jdbc.update("update dreams set archived = true where id = ?", dream);
        assertThat(warnings()).isEmpty();
    }

    /** FR-134-32, NFR-134-07, BR-134-3. */
    @Test
    void theOwnersFilesHaveTheAmountsAndSharedPagesDoNot() throws Exception {
        long course = step("Course", NEXT_MONTH);
        cost(course, "734.56");
        pay(course, "745.61", TODAY).andExpect(status().isOk());
        money("USD", "1838.27", "29.43").andExpect(status().isOk());

        byte[] workbook = client.send(post("/api/excel/export"), token, null).andExpect(status().isOk()).andReturn().getResponse().getContentAsByteArray();
        String importer = client.register("Importer");
        mockMvc.perform(multipart("/api/excel/import").file(new MockMultipartFile("file", "plan.xlsx",
                        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", workbook)).header("Authorization", "Bearer " + importer))
                .andExpect(status().isOk()).andExpect(jsonPath("$.skippedRecords").value(0));
        long imported = client.read(client.send(get("/api/dreams"), importer, null)).get(0).get("id").asLong();
        JsonNode amounts = client.read(client.send(get("/api/dreams/" + imported + "/money"), importer, null)).get("steps").get(0);
        assertThat(amounts.get("estimatedCost").decimalValue()).isEqualByComparingTo("734.56");
        assertThat(amounts.get("paidCost").decimalValue()).isEqualByComparingTo("745.61");
        assertThat(amounts.get("paidOn").asString()).isEqualTo(TODAY.toString());

        String shared = client.read(client.send(post("/api/plan-shares"), token, Map.of("dreamId", dream)).andExpect(status().isCreated())).get("token").asString();
        for (String path : List.of("/api/shared-plans/" + shared, "/api/steps", "/api/steps/" + course, "/api/dreams/" + dream, "/api/goals",
                "/api/plan-status/" + dream)) {
            String answer = client.send(get(path), token, null).andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
            assertThat(answer).as(path).doesNotContain("734.56", "745.61", "1838.27", "29.43", "\"estimatedCost\"", "\"paidCost\"");
        }

        String stranger = client.register("Stranger");
        for (String path : List.of(moneyPath(), warningsPath(), "/api/steps/" + course + "/cost")) {
            client.send(get(path), stranger, null).andExpect(status().isNotFound());
        }
    }

    private Optional<JsonNode> warning(String kind) throws Exception {
        return warnings().stream().filter(warning -> warning.get("kind").asString().equals(kind)).findFirst();
    }

    private List<JsonNode> warnings() throws Exception {
        return client.read(client.send(get(warningsPath()), token, null).andExpect(status().isOk())).valueStream().toList();
    }

    private String warningsPath() {
        return "/api/dreams/" + dream + "/early-warnings";
    }

    private String moneyPath() {
        return "/api/dreams/" + dream + "/money";
    }

    private ResultActions money(String currency, String left, String monthly) throws Exception {
        Map<String, Object> body = new HashMap<>(Map.of("currency", currency));
        body.put("moneyLeft", left);
        body.put("moneyMonthly", monthly);
        return client.send(put(moneyPath()), token, body);
    }

    private void cost(long step, String amount) throws Exception {
        client.send(put("/api/steps/" + step + "/cost"), token, Map.of("estimatedCost", amount)).andExpect(status().isOk());
    }

    private ResultActions pay(long step, String amount, LocalDate on) throws Exception {
        return client.send(put("/api/steps/" + step + "/payment"), token, Map.of("paidCost", amount, "paidOn", on.toString()));
    }

    private long step(String title, LocalDate date) throws Exception {
        return id(post("/api/steps"), stepBody(title, date));
    }

    private Map<String, Object> stepBody(String title, LocalDate date) {
        Map<String, Object> body = new HashMap<>(Map.of("goalId", goal, "title", title, "owner", "Me", "sequenceNumber", 1, "complex", false,
                "priority", "MEDIUM", "status", "NOT_STARTED"));
        body.put("targetDate", date == null ? null : date.toString());
        return body;
    }

    private long newDream(long area, String title) throws Exception {
        return id(post("/api/dreams"), Map.of("visionAreaId", area, "title", title, "whyImportant", "A better job", "successDefinition", "Hired",
                "dreamType", "LONG_TERM", "priority", "HIGH", "status", "ACTIVE", "moonshot", false, "scheduleMode", "BOTTOM_UP"));
    }

    private long newGoal(long parent) throws Exception {
        return id(post("/api/goals"), Map.of("dreamId", parent, "title", "Find work", "priority", "MEDIUM", "status", "NOT_STARTED",
                "moonshot", false, "scheduleMode", "BOTTOM_UP"));
    }

    private long id(org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder request, Map<String, Object> body) throws Exception {
        return client.read(client.send(request, token, body).andExpect(status().isCreated())).get("id").asLong();
    }
}
