package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import jakarta.persistence.EntityManagerFactory;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.hibernate.SessionFactory;
import org.hibernate.stat.Statistics;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import tools.jackson.databind.ObjectMapper;

/**
 * V130 (FR-130-20): the database queries of a list do not grow with the number of rows, and the menu and growth
 * figures stay within their limit (FR-130-06). The cache is off, so every call shows its true cost.
 */
@SpringBootTest(properties = {"spring.jpa.properties.hibernate.generate_statistics=true", "spring.cache.type=none",
        "logging.level.org.hibernate.engine.internal.StatisticalLoggingSessionEventListener=warn"})
@AutoConfigureMockMvc
@ActiveProfiles("test")
class QueryCountFlowTests {

    private static final List<String> LISTS = List.of("/api/v1/vision-areas", "/api/v1/dreams", "/api/v1/goals",
            "/api/v1/steps", "/api/v1/tasks", "/api/v1/obstacles", "/api/v1/partners");

    private static final int FIGURE_LIMIT = 25;

    /** V159 (FR-159-12): calls that once asked again for every dream, goal or week, and their limit. */
    private static final List<String> HEAVY = List.of("/api/v1/plan-status", "/api/v1/streamline-reviews/candidates",
            "/api/v1/growth/where-i-am", "/api/v1/growth/monthly", "/api/v1/daily-plan");
    private static final Map<String, Integer> HEAVY_LIMITS = Map.of("/api/v1/plan-status", 20,
            "/api/v1/streamline-reviews/candidates", 20, "/api/v1/growth/where-i-am", 20,
            "/api/v1/growth/monthly", 20, "/api/v1/daily-plan", 40);

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private EntityManagerFactory entityManagerFactory;

    private String token;

    @Test
    void listsUseTheSameQueriesForAnyNumberOfRows() throws Exception {
        String content = mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("fullName", "Query Count",
                                "email", "queries-" + System.nanoTime() + "@example.com",
                                "password", "Steady-Harbor-Lamp-42"))))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        token = objectMapper.readTree(content).get("token").asString();

        branch(0);
        Map<String, Long> few = counts();
        for (int number = 1; number <= 6; number++) {
            branch(number);
        }
        Map<String, Long> many = counts();

        System.out.println("QUERIES few=" + few + " many=" + many);
        for (String list : LISTS) {
            assertThat(many.get(list)).as(list).isLessThanOrEqualTo(few.get(list));
            assertThat(many.get(list + "?page=0")).as(list + " paged").isLessThanOrEqualTo(few.get(list + "?page=0"));
        }
        assertThat(many.get("/api/v1/plan-names")).as("plan names").isLessThanOrEqualTo(few.get("/api/v1/plan-names"));
        assertThat(many.get("/api/v1/nav/attention")).as("menu numbers").isLessThanOrEqualTo(FIGURE_LIMIT);
        assertThat(many.get("/api/v1/growth/dashboard")).as("growth figures").isLessThanOrEqualTo(FIGURE_LIMIT);
        for (String heavy : HEAVY) {
            // Today reads a few related rows in groups of fifty, so it is held to its limit only.
            if (!heavy.equals("/api/v1/daily-plan")) {
                assertThat(many.get(heavy)).as(heavy + " grows").isLessThanOrEqualTo(few.get(heavy));
            }
            assertThat(many.get(heavy)).as(heavy).isLessThanOrEqualTo(HEAVY_LIMITS.get(heavy).longValue());
        }
    }

    private Map<String, Long> counts() throws Exception {
        Statistics statistics = entityManagerFactory.unwrap(SessionFactory.class).getStatistics();
        Map<String, Long> counts = new LinkedHashMap<>();
        for (String list : LISTS) {
            counts.put(list, count(statistics, list));
            counts.put(list + "?page=0", count(statistics, list + "?page=0"));
        }
        for (String figure : List.of("/api/v1/nav/attention", "/api/v1/growth/dashboard", "/api/v1/daily-plan?date=" + LocalDate.now(),
                "/api/v1/dashboard", "/api/v1/plan-names", "/api/v1/plan-status", "/api/v1/streamline-reviews/candidates",
                "/api/v1/growth/where-i-am", "/api/v1/growth/monthly")) {
            counts.put(figure.replaceFirst("\\?.*", ""), count(statistics, figure));
        }
        return counts;
    }

    private long count(Statistics statistics, String path) throws Exception {
        statistics.clear();
        mockMvc.perform(get(path).header("Authorization", "Bearer " + token)).andExpect(status().isOk());
        return statistics.getPrepareStatementCount();
    }

    /** One area with a dream, goal, step, task, obstacle and person of its own. */
    private void branch(int number) throws Exception {
        String day = LocalDate.now().plusDays(number).toString();
        long area = create("vision-areas", Map.of("name", "Area " + number, "priority", "MEDIUM", "status", "ACTIVE"));
        long dream = create("dreams", Map.of("visionAreaId", area, "title", "Dream " + number, "whyImportant", "Why",
                "successDefinition", "Done", "letterRank", "A", "dreamType", "LONG_TERM", "moonshot", false,
                "scheduleMode", "BOTTOM_UP", "priority", "MEDIUM", "status", "ACTIVE"));
        if (number == 0) {
            mockMvc.perform(put("/api/v1/dreams/" + dream + "/current").header("Authorization", "Bearer " + token))
                    .andExpect(status().isOk());
        }
        long goal = create("goals", Map.of("dreamId", dream, "title", "Goal " + number, "priority", "HIGH",
                "status", "IN_PROGRESS", "moonshot", false, "scheduleMode", "BOTTOM_UP"));
        long step = create("steps", Map.of("goalId", goal, "title", "Step " + number, "owner", "Me",
                "sequenceNumber", 1, "complex", false, "priority", "MEDIUM", "targetDate", day, "status", "NOT_STARTED"));
        create("tasks", Map.of("stepId", step, "title", "Task " + number, "owner", "Me", "priority", "MEDIUM",
                "dueDate", day, "status", "NOT_STARTED", "progressPercent", 0));
        create("obstacles", Map.of("relatedStepId", step, "title", "Obstacle " + number, "obstacleType", "MONEY",
                "severity", "HIGH", "status", "OPEN"));
        create("partners", Map.of("name", "Person " + number, "supportType", "MENTOR", "status", "AGREED",
                "relatedDreamId", dream));
    }

    private long create(String kind, Map<String, Object> body) throws Exception {
        String content = mockMvc.perform(post("/api/v1/" + kind).header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON).content(objectMapper.writeValueAsString(body)))
                .andExpect(status().is2xxSuccessful()).andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(content).get("id").asLong();
    }
}
