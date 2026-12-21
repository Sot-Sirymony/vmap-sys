package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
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
 * V82 (BRD 82, Phase 2): the Boil it down stage before stage 1 of a
 * Streamline review: its answers, the order of stages, the skip, the cost gap,
 * the test of a new answer, ownership, and reviews started before V82.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class StreamlineGroundFlowTests {

    private static final String PASSWORD = "Steady-Harbor-Lamp-42";
    private static final String FULL_NAME = "Dara Kim";
    private static final String BASE = "/api/streamline-reviews";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbc;

    private record Plan(String token, long goalId, List<Long> stepIds, List<Long> taskIds) {
    }

    // ---------- FR-82-08: left out, the stage is skipped as before V82 ----------

    @Test
    void startingWithoutTheFlagSkipsBoilItDown() throws Exception {
        Plan plan = plan();
        JsonNode review = start(plan, false);
        JsonNode ground = review.get("ground");
        assertThat(ground.get("state").asString()).isEqualTo("NOT_NEEDED");
        assertThat(ground.get("reason").asString()).isEqualTo("Small problem: went straight to Question.");
        long reviewId = review.get("id").asLong();
        long item = review.get("items").get(0).get("id").asLong();
        send(put(BASE + "/" + reviewId + "/items/" + item), plan.token(), Map.of("verdict", "NEEDED")).andExpect(status().isOk());
        // The stage cannot be opened again once it was skipped.
        send(put(BASE + "/" + reviewId + "/ground"), plan.token(), Map.of("realGoal", "Cut the wait"))
                .andExpect(status().isOk());
        send(post(BASE + "/" + reviewId + "/ground/complete"), plan.token(), Map.of()).andExpect(status().isBadRequest());
    }

    // ---------- FR-82-01, FR-82-07: the stage comes first and needs its answers ----------

    @Test
    void boilItDownMustBeFinishedBeforeStageOne() throws Exception {
        Plan plan = plan();
        JsonNode review = start(plan, true);
        long reviewId = review.get("id").asLong();
        JsonNode ground = review.get("ground");
        assertThat(ground.get("state").asString()).isEqualTo("PENDING");
        assertThat(review.get("cancellable").asBoolean()).isTrue();
        long item = review.get("items").get(0).get("id").asLong();

        JsonNode locked = read(send(put(BASE + "/" + reviewId + "/items/" + item), plan.token(), Map.of("verdict", "NEEDED"))
                .andExpect(status().isBadRequest()));
        assertThat(locked.get("detail").asString()).contains("Finish Boil it down first");
        send(post(BASE + "/" + reviewId + "/stages/1/complete"), plan.token(), Map.of()).andExpect(status().isBadRequest());

        JsonNode refused = read(send(post(BASE + "/" + reviewId + "/ground/complete"), plan.token(), Map.of())
                .andExpect(status().isBadRequest()));
        assertThat(refused.get("detail").asString()).contains("the real goal", "at least 3 beliefs", "at least one new answer");
        assertThat(ground.get("missing")).hasSize(3);

        send(put(BASE + "/" + reviewId + "/ground"), plan.token(), Map.of("realGoal", "Get the deposit saved by June"))
                .andExpect(status().isOk());
        JsonNode inherited = read(send(post(BASE + "/" + reviewId + "/beliefs"), plan.token(),
                belief("The bank needs three meetings", "INHERITED", item)).andExpect(status().isOk()));
        JsonNode first = inherited.get("ground").get("beliefs").get(0);
        assertThat(first.get("itemId").asLong()).isEqualTo(item);
        assertThat(first.get("itemCode").isNull()).isFalse();
        assertThat(inherited.get("cancellable").asBoolean()).isFalse();
        send(post(BASE + "/" + reviewId + "/beliefs"), plan.token(), belief("Rent cannot go down", "CHECKED", null))
                .andExpect(status().isOk());
        send(post(BASE + "/" + reviewId + "/beliefs"), plan.token(), belief("I must save every month", "NOT_SURE", null))
                .andExpect(status().isOk());
        JsonNode still = read(send(post(BASE + "/" + reviewId + "/ground/complete"), plan.token(), Map.of())
                .andExpect(status().isBadRequest()));
        assertThat(still.get("detail").asString()).isEqualTo("Boil it down still needs at least one new answer.");

        send(post(BASE + "/" + reviewId + "/options"), plan.token(), Map.of("text", "Ask for a smaller deposit", "nobodyUses", true))
                .andExpect(status().isOk());
        JsonNode done = read(send(post(BASE + "/" + reviewId + "/ground/complete"), plan.token(), Map.of()).andExpect(status().isOk()));
        assertThat(done.get("ground").get("state").asString()).isEqualTo("DONE");
        assertThat(done.get("ground").get("missing")).isEmpty();
        send(put(BASE + "/" + reviewId + "/items/" + item), plan.token(), Map.of("verdict", "NEEDED")).andExpect(status().isOk());
        send(post(BASE + "/" + reviewId + "/ground/complete"), plan.token(), Map.of()).andExpect(status().isBadRequest());
        Integer refusals = jdbc.queryForObject("select refused_completions from streamline_reviews where id = ?", Integer.class, reviewId);
        assertThat(refusals).isEqualTo(2);
    }

    @Test
    void skippingNeedsAReason() throws Exception {
        Plan plan = plan();
        long reviewId = start(plan, true).get("id").asLong();
        send(post(BASE + "/" + reviewId + "/ground/not-needed"), plan.token(), Map.of("reason", "short")).andExpect(status().isBadRequest());
        JsonNode skipped = read(send(post(BASE + "/" + reviewId + "/ground/not-needed"), plan.token(),
                Map.of("reason", "We already know the real goal")).andExpect(status().isOk()));
        assertThat(skipped.get("ground").get("state").asString()).isEqualTo("NOT_NEEDED");
        assertThat(skipped.get("ground").get("reason").asString()).isEqualTo("We already know the real goal");
        long item = skipped.get("items").get(0).get("id").asLong();
        send(put(BASE + "/" + reviewId + "/items/" + item), plan.token(), Map.of("verdict", "NEEDED")).andExpect(status().isOk());
    }

    // ---------- FR-82-05: parts and the cost gap ----------

    @Test
    void partsShowTheCostGap() throws Exception {
        Plan plan = plan();
        long reviewId = start(plan, true).get("id").asLong();
        send(put(BASE + "/" + reviewId + "/ground"), plan.token(), Map.of("usualCost", 600)).andExpect(status().isBadRequest());
        send(put(BASE + "/" + reviewId + "/ground"), plan.token(), Map.of("usualCost", 600, "costUnit", "MONEY")).andExpect(status().isOk());
        JsonNode review = null;
        for (int cost : new int[] {30, 20, 30}) {
            review = read(send(post(BASE + "/" + reviewId + "/parts"), plan.token(), Map.of("name", "Part " + cost, "cost", cost))
                    .andExpect(status().isOk()));
        }
        JsonNode ground = review.get("ground");
        assertThat(ground.get("parts")).hasSize(3);
        assertThat(ground.get("partsTotal").decimalValue()).isEqualByComparingTo("80");
        assertThat(ground.get("gap").decimalValue()).isEqualByComparingTo("520");
        assertThat(ground.get("sharePercent").asInt()).isEqualTo(13);

        long part = ground.get("parts").get(0).get("id").asLong();
        JsonNode archived = read(send(delete(BASE + "/" + reviewId + "/parts/" + part), plan.token(), Map.of()).andExpect(status().isOk()));
        assertThat(archived.get("ground").get("partsTotal").decimalValue()).isEqualByComparingTo("50");
        JsonNode restored = read(send(post(BASE + "/" + reviewId + "/parts/" + part + "/restore"), plan.token(), Map.of())
                .andExpect(status().isOk()));
        assertThat(restored.get("ground").get("partsTotal").decimalValue()).isEqualByComparingTo("80");
        send(post(BASE + "/" + reviewId + "/parts"), plan.token(), Map.of("name", "Bad", "cost", -1)).andExpect(status().isBadRequest());
    }

    // ---------- FR-82-03, FR-82-04: beliefs and limits ----------

    @Test
    void aPersonLimitNamesThePersonAndAPlainBeliefHasNoSource() throws Exception {
        Plan plan = plan();
        long reviewId = start(plan, true).get("id").asLong();
        Map<String, Object> person = new HashMap<>(Map.of("text", "The manager signs every form", "basis", "INHERITED",
                "limit", true, "limitSource", "PERSON"));
        send(post(BASE + "/" + reviewId + "/beliefs"), plan.token(), person).andExpect(status().isBadRequest());
        person.put("ownerUnnamed", true);
        JsonNode added = read(send(post(BASE + "/" + reviewId + "/beliefs"), plan.token(), person).andExpect(status().isOk()));
        JsonNode belief = added.get("ground").get("beliefs").get(0);
        assertThat(belief.get("limit").asBoolean()).isTrue();
        assertThat(belief.get("ownerUnnamed").asBoolean()).isTrue();

        Map<String, Object> plain = new HashMap<>(Map.of("text", "The manager signs every form", "basis", "CHECKED",
                "limit", false, "limitSource", "PERSON", "ownerName", "Vanna"));
        JsonNode cleared = read(send(put(BASE + "/" + reviewId + "/beliefs/" + belief.get("id").asLong()), plan.token(), plain)
                .andExpect(status().isOk())).get("ground").get("beliefs").get(0);
        assertThat(cleared.get("limit").asBoolean()).isFalse();
        assertThat(cleared.get("limitSource").isNull()).isTrue();
        assertThat(cleared.get("ownerName").isNull()).isTrue();

        // A belief can only point at an item of this review.
        Plan other = plan();
        long foreignItem = start(other, false).get("items").get(0).get("id").asLong();
        send(post(BASE + "/" + reviewId + "/beliefs"), plan.token(), belief("Not mine", "CHECKED", foreignItem))
                .andExpect(status().isBadRequest());
    }

    @Test
    void beliefsHaveALimitAndCanBeArchivedRestoredAndOrdered() throws Exception {
        Plan plan = plan();
        long reviewId = start(plan, true).get("id").asLong();
        List<Long> ids = new ArrayList<>();
        for (int index = 1; index <= 30; index++) {
            JsonNode review = read(send(post(BASE + "/" + reviewId + "/beliefs"), plan.token(), belief("Belief " + index, "CHECKED", null))
                    .andExpect(status().isOk()));
            JsonNode beliefs = review.get("ground").get("beliefs");
            ids.add(beliefs.get(beliefs.size() - 1).get("id").asLong());
        }
        JsonNode tooMany = read(send(post(BASE + "/" + reviewId + "/beliefs"), plan.token(), belief("Belief 31", "CHECKED", null))
                .andExpect(status().isBadRequest()));
        assertThat(tooMany.get("detail").asString()).contains("Up to 30 beliefs");

        long first = ids.get(0);
        JsonNode archived = read(send(delete(BASE + "/" + reviewId + "/beliefs/" + first), plan.token(), Map.of()).andExpect(status().isOk()));
        assertThat(archived.get("ground").get("beliefs")).hasSize(29);
        Integer kept = jdbc.queryForObject("select count(*) from streamline_beliefs where id = ? and archived = true", Integer.class, first);
        assertThat(kept).isEqualTo(1);
        send(post(BASE + "/" + reviewId + "/beliefs"), plan.token(), belief("Belief 31", "CHECKED", null)).andExpect(status().isOk());
        send(post(BASE + "/" + reviewId + "/beliefs/" + first + "/restore"), plan.token(), Map.of()).andExpect(status().isBadRequest());

        Plan small = plan();
        long smallReview = start(small, true).get("id").asLong();
        List<Long> three = new ArrayList<>();
        for (String text : List.of("A", "B", "C")) {
            JsonNode beliefs = read(send(post(BASE + "/" + smallReview + "/beliefs"), small.token(), belief(text, "CHECKED", null))
                    .andExpect(status().isOk())).get("ground").get("beliefs");
            three.add(beliefs.get(beliefs.size() - 1).get("id").asLong());
        }
        send(put(BASE + "/" + smallReview + "/beliefs/order"), small.token(), Map.of("ids", List.of(three.get(0))))
                .andExpect(status().isBadRequest());
        JsonNode ordered = read(send(put(BASE + "/" + smallReview + "/beliefs/order"), small.token(),
                Map.of("ids", List.of(three.get(2), three.get(0), three.get(1)))).andExpect(status().isOk()));
        JsonNode beliefs = ordered.get("ground").get("beliefs");
        assertThat(beliefs.get(0).get("text").asString()).isEqualTo("C");
        assertThat(beliefs.get(1).get("text").asString()).isEqualTo("A");
        assertThat(beliefs.get(2).get("text").asString()).isEqualTo("B");
    }

    // ---------- FR-82-06: test a new answer small ----------

    @Test
    void testingAnAnswerOnAStepMakesATask() throws Exception {
        Plan plan = plan();
        long stepId = plan.stepIds().get(0);
        JsonNode review = read(send(post(BASE), plan.token(), Map.of("stepId", stepId, "boilItDown", true)).andExpect(status().isCreated()));
        long reviewId = review.get("id").asLong();
        long option = read(send(post(BASE + "/" + reviewId + "/options"), plan.token(), Map.of("text", "Pay the fee online", "nobodyUses", false))
                .andExpect(status().isOk())).get("ground").get("options").get(0).get("id").asLong();
        String due = LocalDate.now().plusDays(7).toString();
        JsonNode tested = read(send(post(BASE + "/" + reviewId + "/options/" + option + "/test"), plan.token(), Map.of("dueDate", due))
                .andExpect(status().isOk()));
        JsonNode test = tested.get("ground").get("options").get(0);
        assertThat(test.get("testTaskId").isNull()).isFalse();
        assertThat(test.get("testCode").asString()).startsWith("T-");
        assertThat(test.get("testStatus").asString()).isEqualTo("NOT_STARTED");
        assertThat(test.get("testDueDate").asString()).isEqualTo(due);
        Long onStep = jdbc.queryForObject("select step_id from task_items where id = ?", Long.class, test.get("testTaskId").asLong());
        assertThat(onStep).isEqualTo(stepId);

        JsonNode again = read(send(post(BASE + "/" + reviewId + "/options/" + option + "/test"), plan.token(), Map.of("dueDate", due))
                .andExpect(status().isBadRequest()));
        assertThat(again.get("detail").asString()).isEqualTo("This answer already has a test.");
        send(post(BASE + "/" + reviewId + "/options/" + option + "/test"), plan.token(), Map.of()).andExpect(status().isBadRequest());
    }

    @Test
    void testingAnAnswerOnAGoalMakesAStepOrUsesOneOfItsSteps() throws Exception {
        Plan plan = plan();
        long reviewId = start(plan, true).get("id").asLong();
        JsonNode options = null;
        for (String text : List.of("Try a shared account", "Ask the bank once")) {
            options = read(send(post(BASE + "/" + reviewId + "/options"), plan.token(), Map.of("text", text, "nobodyUses", false))
                    .andExpect(status().isOk())).get("ground").get("options");
        }
        long newStep = options.get(0).get("id").asLong();
        long onStep = options.get(1).get("id").asLong();
        String due = LocalDate.now().plusDays(5).toString();

        JsonNode made = read(send(post(BASE + "/" + reviewId + "/options/" + newStep + "/test"), plan.token(), Map.of("dueDate", due))
                .andExpect(status().isOk()));
        JsonNode test = made.get("ground").get("options").get(0);
        assertThat(test.get("testStepId").isNull()).isFalse();
        assertThat(test.get("testCode").asString()).startsWith("S-");
        Integer sequence = jdbc.queryForObject("select sequence_number from vision_steps where id = ?", Integer.class,
                test.get("testStepId").asLong());
        assertThat(sequence).isEqualTo(3);

        Plan other = plan();
        send(post(BASE + "/" + reviewId + "/options/" + onStep + "/test"), plan.token(),
                Map.of("dueDate", due, "stepId", other.stepIds().get(0))).andExpect(status().isNotFound());
        long goalTwo = goal(plan.token(), plan.goalId());
        long foreignStep = step(plan.token(), goalTwo, 1);
        send(post(BASE + "/" + reviewId + "/options/" + onStep + "/test"), plan.token(),
                Map.of("dueDate", due, "stepId", foreignStep)).andExpect(status().isBadRequest());
        JsonNode used = read(send(post(BASE + "/" + reviewId + "/options/" + onStep + "/test"), plan.token(),
                Map.of("dueDate", due, "stepId", plan.stepIds().get(1))).andExpect(status().isOk()));
        assertThat(used.get("ground").get("options").get(1).get("testTaskId").isNull()).isFalse();
    }

    // ---------- FR-82-09: ownership ----------

    @Test
    void anotherUserGetsNotFound() throws Exception {
        Plan owner = plan();
        long reviewId = start(owner, true).get("id").asLong();
        Plan stranger = plan();
        send(put(BASE + "/" + reviewId + "/ground"), stranger.token(), Map.of("realGoal", "Mine now")).andExpect(status().isNotFound());
        send(post(BASE + "/" + reviewId + "/beliefs"), stranger.token(), belief("Mine", "CHECKED", null)).andExpect(status().isNotFound());
        send(post(BASE + "/" + reviewId + "/parts"), stranger.token(), Map.of("name", "Mine")).andExpect(status().isNotFound());
        send(post(BASE + "/" + reviewId + "/options"), stranger.token(), Map.of("text", "Mine")).andExpect(status().isNotFound());
        send(post(BASE + "/" + reviewId + "/ground/complete"), stranger.token(), Map.of()).andExpect(status().isNotFound());
        send(post(BASE + "/" + reviewId + "/ground/not-needed"), stranger.token(), Map.of("reason", "Not my review at all"))
                .andExpect(status().isNotFound());
        JsonNode own = read(mockMvc.perform(get(BASE + "/" + reviewId).header("Authorization", "Bearer " + owner.token()))
                .andExpect(status().isOk()));
        assertThat(own.get("ground").get("realGoal").isNull()).isTrue();
    }

    // ---------- NFR-82: reviews started before V82 ----------

    @Test
    void aReviewStartedBeforeV82HasNoBoilItDown() throws Exception {
        Plan plan = plan();
        JsonNode review = start(plan, true);
        long reviewId = review.get("id").asLong();
        jdbc.update("update streamline_reviews set ground_state = null where id = ?", reviewId);
        JsonNode old = read(mockMvc.perform(get(BASE + "/" + reviewId).header("Authorization", "Bearer " + plan.token()))
                .andExpect(status().isOk()));
        assertThat(old.get("ground").isNull()).isTrue();
        JsonNode refused = read(send(post(BASE + "/" + reviewId + "/beliefs"), plan.token(), belief("Old", "CHECKED", null))
                .andExpect(status().isBadRequest()));
        assertThat(refused.get("detail").asString()).contains("started before Boil it down");
        long item = old.get("items").get(0).get("id").asLong();
        send(put(BASE + "/" + reviewId + "/items/" + item), plan.token(), Map.of("verdict", "NEEDED")).andExpect(status().isOk());
    }

    @Test
    void aReviewWithAnAnswerCannotBeCancelled() throws Exception {
        Plan plan = plan();
        long reviewId = start(plan, true).get("id").asLong();
        JsonNode answered = read(send(post(BASE + "/" + reviewId + "/beliefs"), plan.token(), belief("Rent is fixed", "CHECKED", null))
                .andExpect(status().isOk()));
        assertThat(answered.get("cancellable").asBoolean()).isFalse();
        send(post(BASE + "/" + reviewId + "/cancel"), plan.token(), Map.of()).andExpect(status().isBadRequest());

        Plan empty = plan();
        long emptyReview = start(empty, true).get("id").asLong();
        send(post(BASE + "/" + emptyReview + "/cancel"), empty.token(), Map.of()).andExpect(status().isOk());
    }

    // ---------- Helpers ----------

    private static Map<String, Object> belief(String text, String basis, Long itemId) {
        Map<String, Object> body = new HashMap<>(Map.of("text", text, "basis", basis, "limit", false));
        if (itemId != null) {
            body.put("itemId", itemId);
        }
        return body;
    }

    private JsonNode start(Plan plan, boolean boilItDown) throws Exception {
        Map<String, Object> body = new HashMap<>(Map.of("goalId", plan.goalId(), "origin", "PLAN"));
        if (boilItDown) {
            body.put("boilItDown", true);
        }
        return read(send(post(BASE), plan.token(), body).andExpect(status().isCreated()));
    }

    private Plan plan() throws Exception {
        String email = "streamline-ground-" + UUID.randomUUID() + "@example.com";
        String token = register(email);
        long area = id(send(post("/api/vision-areas"), token, Map.of("name", "Finance", "priority", "HIGH", "status", "ACTIVE")));
        long dream = id(send(post("/api/dreams"), token, Map.of("visionAreaId", area, "title", "Own a home", "whyImportant", "It matters",
                "successDefinition", "Keys in hand", "dreamType", "LONG_TERM", "priority", "HIGH",
                "targetDate", LocalDate.now().plusMonths(6).toString(), "status", "ACTIVE", "scheduleMode", "BOTTOM_UP")));
        long goal = id(send(post("/api/goals"), token, Map.of("dreamId", dream, "title", "Save a deposit", "priority", "HIGH",
                "status", "IN_PROGRESS", "moonshot", false, "scheduleMode", "BOTTOM_UP")));
        List<Long> stepIds = new ArrayList<>();
        List<Long> taskIds = new ArrayList<>();
        for (int index = 1; index <= 2; index++) {
            stepIds.add(step(token, goal, index));
        }
        for (long stepId : stepIds) {
            Map<String, Object> task = new HashMap<>(Map.of("stepId", stepId, "title", "Task", "owner", "Me",
                    "priority", "MEDIUM", "estimatedHours", 2, "dueDate", LocalDate.now().plusDays(10).toString(),
                    "status", "NOT_STARTED", "progressPercent", 0));
            taskIds.add(id(send(post("/api/tasks"), token, task)));
        }
        return new Plan(token, goal, stepIds, taskIds);
    }

    /** A second goal under the same dream as the given goal. */
    private long goal(String token, long sameDreamAs) throws Exception {
        Long dream = jdbc.queryForObject("select dream_id from goals where id = ?", Long.class, sameDreamAs);
        return id(send(post("/api/goals"), token, Map.of("dreamId", dream, "title", "Raise income", "priority", "MEDIUM",
                "status", "IN_PROGRESS", "moonshot", false, "scheduleMode", "BOTTOM_UP")));
    }

    private long step(String token, long goal, int sequence) throws Exception {
        return id(send(post("/api/steps"), token, Map.of("goalId", goal, "title", "Step " + sequence, "owner", "Me",
                "sequenceNumber", sequence, "complex", false, "priority", "MEDIUM",
                "targetDate", LocalDate.now().plusDays(30).toString(), "status", "NOT_STARTED")));
    }

    private long id(ResultActions result) throws Exception {
        return read(result.andExpect(status().isCreated())).get("id").asLong();
    }

    private String register(String email) throws Exception {
        return read(mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("fullName", FULL_NAME, "email", email, "password", PASSWORD))))
                .andExpect(status().isCreated())).get("token").asString();
    }

    private ResultActions send(MockHttpServletRequestBuilder request, String token, Object body) throws Exception {
        return mockMvc.perform(request.header("Authorization", "Bearer " + token).contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(body)));
    }

    private JsonNode read(ResultActions result) throws Exception {
        return objectMapper.readTree(result.andReturn().getResponse().getContentAsString());
    }
}
