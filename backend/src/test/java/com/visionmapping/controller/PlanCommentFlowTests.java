package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.visionmapping.support.FlowClient;
import java.time.LocalDate;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.ObjectMapper;

/** V138: a person's own comments on goals and steps; V139: on dreams too. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class PlanCommentFlowTests {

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
    private long step;

    @BeforeEach
    void aGoalWithAStep() throws Exception {
        client = new FlowClient(mockMvc, objectMapper);
        token = client.register("Writer");
        long area = id(post("/api/vision-areas"), Map.of("name", "Home", "priority", "HIGH", "status", "ACTIVE"));
        dream = id(post("/api/dreams"), Map.of("visionAreaId", area, "title", "Own a home", "whyImportant", "For my family",
                "successDefinition", "Keys in hand", "dreamType", "LONG_TERM", "priority", "HIGH", "status", "ACTIVE", "moonshot", false,
                "scheduleMode", "BOTTOM_UP"));
        goal = id(post("/api/goals"), Map.of("dreamId", dream, "title", "Save a deposit", "priority", "HIGH", "status", "IN_PROGRESS",
                "moonshot", false, "scheduleMode", "BOTTOM_UP"));
        step = id(post("/api/steps"), Map.of("goalId", goal, "title", "Compare loans", "owner", "Me", "sequenceNumber", 1, "complex", false,
                "priority", "HIGH", "targetDate", LocalDate.now().plusDays(9).toString(), "status", "NOT_STARTED"));
    }

    @Test
    void eachGoalAndStepHasItsOwnCommentsNewestFirst() throws Exception {
        add("STEP", step, "  The first bank was closed  ").andExpect(status().isCreated()).andExpect(header().exists("Location"))
                .andExpect(jsonPath("$.body").value("The first bank was closed"));
        add("STEP", step, "The second one answered").andExpect(status().isCreated());
        add("GOAL", goal, "Half of it is there").andExpect(status().isCreated());

        list("STEP", step).andExpect(jsonPath("$.length()").value(2)).andExpect(jsonPath("$[0].body").value("The second one answered"))
                .andExpect(jsonPath("$[0].place").value("STEP")).andExpect(jsonPath("$[0].recordId").value(step));
        list("GOAL", goal).andExpect(jsonPath("$.length()").value(1)).andExpect(jsonPath("$[0].recordId").value(goal));
    }

    @Test
    void aDreamHasItsOwnComments() throws Exception {
        long comment = client.read(add("DREAM", dream, "Start with the deposit").andExpect(status().isCreated())).get("id").asLong();
        add("GOAL", goal, "On the goal").andExpect(status().isCreated());

        list("DREAM", dream).andExpect(jsonPath("$.length()").value(1)).andExpect(jsonPath("$[0].place").value("DREAM"))
                .andExpect(jsonPath("$[0].recordId").value(dream)).andExpect(jsonPath("$[0].body").value("Start with the deposit"));
        client.send(delete("/api/plan-comments/" + comment), token, null).andExpect(status().isNoContent());
        list("DREAM", dream).andExpect(jsonPath("$.length()").value(0));
        client.send(post("/api/plan-comments/" + comment + "/restore"), token, null).andExpect(jsonPath("$.place").value("DREAM"));
        client.send(get("/api/account/export"), token, null).andExpect(jsonPath("$.planComments.length()").value(2));

        client.send(delete("/api/dreams/" + dream), token, null).andExpect(status().isNoContent());
        client.send(delete("/api/dreams/" + dream + "/permanent"), token, null).andExpect(status().isNoContent());
        assertThat(jdbc.queryForObject("select count(*) from plan_comments where id = ? or goal_id = ?", Long.class, comment, goal)).isZero();
    }

    @Test
    void aRemovedCommentIsHiddenAndCanComeBack() throws Exception {
        long comment = client.read(add("GOAL", goal, "Too early")).get("id").asLong();
        client.send(delete("/api/plan-comments/" + comment), token, null).andExpect(status().isNoContent());
        list("GOAL", goal).andExpect(jsonPath("$.length()").value(0));
        client.send(post("/api/plan-comments/" + comment + "/restore"), token, null).andExpect(status().isOk());
        list("GOAL", goal).andExpect(jsonPath("$[0].body").value("Too early"));
    }

    @Test
    void anEmptyOrTooLongCommentIsRefused() throws Exception {
        add("STEP", step, "   ").andExpect(status().isBadRequest());
        add("STEP", step, "x".repeat(2001)).andExpect(status().isBadRequest());
    }

    @Test
    void anotherPersonCannotReadAddOrRemove() throws Exception {
        long comment = client.read(add("STEP", step, "Mine")).get("id").asLong();
        token = client.register("Other");
        list("STEP", step).andExpect(status().isNotFound());
        list("GOAL", goal).andExpect(status().isNotFound());
        list("DREAM", dream).andExpect(status().isNotFound());
        add("DREAM", dream, "Not mine").andExpect(status().isNotFound());
        add("STEP", step, "Not mine").andExpect(status().isNotFound());
        client.send(delete("/api/plan-comments/" + comment), token, null).andExpect(status().isNotFound());
        client.send(post("/api/plan-comments/" + comment + "/restore"), token, null).andExpect(status().isNotFound());
    }

    @Test
    void theExportHasThemAndDeletingAGoalForGoodDeletesThem() throws Exception {
        add("GOAL", goal, "On the goal");
        add("STEP", step, "On the step");
        client.send(get("/api/account/export"), token, null).andExpect(jsonPath("$.planComments.length()").value(2));
        client.send(delete("/api/goals/" + goal), token, null).andExpect(status().isNoContent());
        client.send(delete("/api/goals/" + goal + "/permanent"), token, null).andExpect(status().isNoContent());
        assertThat(jdbc.queryForObject("select count(*) from plan_comments where goal_id = ? or step_id = ?", Long.class, goal, step)).isZero();
    }

    private ResultActions add(String place, long recordId, String body) throws Exception {
        return client.send(post("/api/plan-comments"), token, Map.of("place", place, "recordId", recordId, "body", body));
    }

    private ResultActions list(String place, long recordId) throws Exception {
        return client.send(get("/api/plan-comments").param("place", place).param("recordId", String.valueOf(recordId)), token, null);
    }

    private long id(MockHttpServletRequestBuilder request, Object body) throws Exception {
        return client.read(client.send(request, token, body).andExpect(status().isCreated())).get("id").asLong();
    }
}
