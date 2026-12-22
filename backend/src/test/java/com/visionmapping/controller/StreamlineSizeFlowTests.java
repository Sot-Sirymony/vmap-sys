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
 * V82 (BRD 82, Phase 3, FR-82-10 to FR-82-12): the size check on the start
 * preview and on the rule cards.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class StreamlineSizeFlowTests {

    private static final String PASSWORD = "Steady-Harbor-Lamp-42";
    private static final String FULL_NAME = "Dara Kim";
    private static final String BASE = "/api/streamline-reviews";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbc;

    private record Plan(String token, long goalId, List<Long> stepIds) {
    }

    @Test
    void ac82_01_aGoalWithFifteenOpenTasksIsBigAndAnOldStepWithThreeIsSmall() throws Exception {
        Plan plan = plan(2, 8);
        JsonNode big = preview(plan, "goalId=" + plan.goalId());
        assertThat(big.get("size").toString()).contains("BIG");
        assertThat(big.get("sizeReasons").get(0).asString()).isEqualTo("18 open items");

        Plan small = plan(1, 3);
        long stepId = small.stepIds().get(0);
        jdbc.update("update vision_steps set created_at = ? where id = ?", java.sql.Timestamp.from(java.time.Instant.now().minusSeconds(90L * 86400)), stepId);
        JsonNode result = preview(small, "stepId=" + stepId);
        assertThat(result.get("size")).hasSize(1);
        assertThat(result.get("size").get(0).asString()).isEqualTo("SMALL");
        assertThat(result.get("sizeReasons")).isEmpty();
    }

    @Test
    void aNewStepWithNothingFinishedIsNewAndABlockedOneIsStuck() throws Exception {
        Plan plan = plan(1, 2);
        long stepId = plan.stepIds().get(0);
        JsonNode fresh = preview(plan, "stepId=" + stepId);
        assertThat(fresh.get("size").get(0).asString()).isEqualTo("NEW");

        Long task = jdbc.queryForObject("select min(id) from task_items where step_id = ?", Long.class, stepId);
        jdbc.update("update task_items set status = 'BLOCKED', blocker_reason = 'Waiting on the bank' where id = ?", task);
        JsonNode stuck = preview(plan, "stepId=" + stepId);
        assertThat(stuck.get("size").toString()).contains("NEW", "STUCK");
        assertThat(stuck.get("sizeReasons").toString()).contains("1 item is blocked");

        jdbc.update("update task_items set status = 'NOT_STARTED', blocker_reason = null, due_date = ? where id = ?",
                java.sql.Date.valueOf(LocalDate.now().minusDays(20)), task);
        assertThat(preview(plan, "stepId=" + stepId).get("sizeReasons").toString()).contains("overdue by more than 14 days");
    }

    @Test
    void ruleCardsCarryTheSize() throws Exception {
        Plan plan = plan(1, 11);
        JsonNode cards = read(mockMvc.perform(get(BASE + "/candidates").header("Authorization", "Bearer " + plan.token()))
                .andExpect(status().isOk()));
        assertThat(cards).isNotEmpty();
        assertThat(cards.get(0).get("size").toString()).contains("BIG");
    }

    private JsonNode preview(Plan plan, String query) throws Exception {
        return read(mockMvc.perform(get(BASE + "/preview?" + query).header("Authorization", "Bearer " + plan.token()))
                .andExpect(status().isOk()));
    }

    private Plan plan(int steps, int tasksPerStep) throws Exception {
        String email = "streamline-size-" + UUID.randomUUID() + "@example.com";
        String token = register(email);
        long area = id(send(post("/api/vision-areas"), token, Map.of("name", "Finance", "priority", "HIGH", "status", "ACTIVE")));
        long dream = id(send(post("/api/dreams"), token, Map.of("visionAreaId", area, "title", "Own a home", "whyImportant", "It matters",
                "successDefinition", "Keys in hand", "dreamType", "LONG_TERM", "priority", "HIGH",
                "targetDate", LocalDate.now().plusMonths(6).toString(), "status", "ACTIVE", "scheduleMode", "BOTTOM_UP")));
        long goal = id(send(post("/api/goals"), token, Map.of("dreamId", dream, "title", "Save a deposit", "priority", "HIGH",
                "status", "IN_PROGRESS", "moonshot", false, "scheduleMode", "BOTTOM_UP")));
        List<Long> stepIds = new ArrayList<>();
        for (int index = 1; index <= steps; index++) {
            long stepId = id(send(post("/api/steps"), token, Map.of("goalId", goal, "title", "Step " + index, "owner", "Me",
                    "sequenceNumber", index, "complex", false, "priority", "MEDIUM",
                    "targetDate", LocalDate.now().plusDays(30).toString(), "status", "NOT_STARTED")));
            stepIds.add(stepId);
            for (int number = 1; number <= tasksPerStep; number++) {
                Map<String, Object> task = new HashMap<>(Map.of("stepId", stepId, "title", "Task " + number, "owner", "Me",
                        "priority", "MEDIUM", "estimatedHours", 1, "dueDate", LocalDate.now().plusDays(10).toString(),
                        "status", "NOT_STARTED", "progressPercent", 0));
                id(send(post("/api/tasks"), token, task));
            }
        }
        return new Plan(token, goal, stepIds);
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
