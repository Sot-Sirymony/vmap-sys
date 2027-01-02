package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.visionmapping.config.CacheConfig;
import com.visionmapping.dto.response.DailyPlanResponse;
import com.visionmapping.dto.response.GrowthResponses.GrowthDashboardResponse;
import com.visionmapping.dto.response.NavResponses.NavAttentionResponse;
import com.visionmapping.dto.response.PagedResponse;
import com.visionmapping.dto.response.TaskItemResponse;
import com.visionmapping.entity.TaskItem;
import com.visionmapping.repository.TaskItemRepository;
import java.time.LocalDate;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.data.redis.serializer.JacksonJsonRedisSerializer;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.support.TransactionTemplate;
import tools.jackson.databind.JavaType;
import tools.jackson.databind.ObjectMapper;

/** V130 (WP6): a kept answer is never shown after a change, and every kept shape survives Redis's JSON. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class CachedViewsFlowTests {

    private static final String DAY = LocalDate.now().toString();

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private TaskItemRepository tasks;

    @Autowired
    private TransactionTemplate transaction;

    @Autowired
    private org.springframework.cache.CacheManager cacheManager;

    private String token;
    private long stepId;
    private long taskId;

    @BeforeEach
    void plan() throws Exception {
        String content = mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("fullName", "Cached Views",
                                "email", "cached-" + System.nanoTime() + "@example.com",
                                "password", "Steady-Harbor-Lamp-42"))))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        token = objectMapper.readTree(content).get("token").asString();
        long area = create("vision-areas", Map.of("name", "Area", "priority", "MEDIUM", "status", "ACTIVE"));
        long dream = create("dreams", Map.of("visionAreaId", area, "title", "Dream", "whyImportant", "Why",
                "successDefinition", "Done", "letterRank", "A", "dreamType", "LONG_TERM", "moonshot", false,
                "scheduleMode", "BOTTOM_UP", "priority", "MEDIUM", "status", "ACTIVE"));
        long goal = create("goals", Map.of("dreamId", dream, "title", "Goal", "priority", "HIGH",
                "status", "IN_PROGRESS", "moonshot", false, "scheduleMode", "BOTTOM_UP"));
        stepId = create("steps", Map.of("goalId", goal, "title", "Step", "owner", "Me", "sequenceNumber", 1,
                "complex", false, "priority", "MEDIUM", "targetDate", DAY, "status", "NOT_STARTED"));
        taskId = create("tasks", Map.of("stepId", stepId, "title", "Before", "owner", "Me", "priority", "MEDIUM",
                "dueDate", DAY, "status", "NOT_STARTED", "progressPercent", 0));
    }

    @Test
    void aSaveByThePersonShowsOnTheNextRead() throws Exception {
        assertThat(read("/api/v1/daily-plan?compact=true&date=" + DAY)).contains("Before");
        mockMvc.perform(put("/api/v1/tasks/" + taskId).header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON).content(objectMapper.writeValueAsString(Map.of(
                                "stepId", stepId, "title", "After", "owner", "Me", "priority", "MEDIUM",
                                "dueDate", DAY, "status", "NOT_STARTED", "progressPercent", 0))))
                .andExpect(status().isOk());

        assertThat(read("/api/v1/daily-plan?compact=true&date=" + DAY)).contains("After").doesNotContain("Before");
        assertThat(read("/api/v1/tasks?page=0")).contains("After");
    }

    @Test
    void aSaveWithNobodySignedInShowsOnTheNextRead() throws Exception {
        assertThat(read("/api/v1/tasks?page=0")).contains("Before");

        // As a timed job would: no caller, only the record says whose it is.
        transaction.executeWithoutResult(status -> tasks.findById(taskId).orElseThrow().setTitle("By a job"));

        assertThat(read("/api/v1/tasks?page=0")).contains("By a job");
    }

    @Test
    void theNoteOfTheDayIsAnsweredButNeverKept() throws Exception {
        mockMvc.perform(put("/api/v1/attitude-checkins/" + DAY).header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"score\":4,\"note\":\"only mine\"}"))
                .andExpect(status().is2xxSuccessful());

        assertThat(read("/api/v1/daily-plan?date=" + DAY)).contains("only mine");
        assertThat(read("/api/v1/daily-plan?date=" + DAY)).contains("only mine");
        var cache = cacheManager.getCache(CacheConfig.DAILY_PLAN_CACHE);
        assertThat(((java.util.concurrent.ConcurrentMap<?, ?>) cache.getNativeCache()).values().toString())
                .isNotEmpty().doesNotContain("only mine");
    }

    @Test
    void everyKeptShapeComesBackFromRedisJsonUnchanged() throws Exception {
        roundTrip(read("/api/v1/daily-plan?date=" + DAY), objectMapper.constructType(DailyPlanResponse.class));
        roundTrip(read("/api/v1/growth/dashboard"), objectMapper.constructType(GrowthDashboardResponse.class));
        roundTrip(read("/api/v1/nav/attention"), objectMapper.constructType(NavAttentionResponse.class));
        roundTrip(read("/api/v1/tasks?page=0"),
                objectMapper.getTypeFactory().constructParametricType(PagedResponse.class, TaskItemResponse.class));
    }

    private void roundTrip(String json, JavaType type) {
        Object value = objectMapper.readValue(json, type);
        JacksonJsonRedisSerializer<Object> serializer = new JacksonJsonRedisSerializer<>(objectMapper, type);
        assertThat(serializer.deserialize(serializer.serialize(value))).isEqualTo(value);
    }

    private String read(String path) throws Exception {
        return mockMvc.perform(get(path).header("Authorization", "Bearer " + token))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
    }

    private long create(String kind, Map<String, Object> body) throws Exception {
        String content = mockMvc.perform(post("/api/v1/" + kind).header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON).content(objectMapper.writeValueAsString(body)))
                .andExpect(status().is2xxSuccessful()).andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(content).get("id").asLong();
    }
}
