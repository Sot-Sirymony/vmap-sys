package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.visionmapping.support.PlanFixture.Branch;
import com.visionmapping.support.PlanFixture;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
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
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/** V44 — Convert to next action: checklist, undo, contact log, close the loop, "No next action". */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class NextActionFlowTests {

    private static final String DUE = LocalDate.now().plusDays(7).toString();

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private JdbcTemplate jdbc;

    // ---------- FR-03 / AC-02: task with steps ----------

    @Test
    void anObstacleBecomesATaskWithAnOrderedChecklist() throws Exception {
        String token = register();
        Branch plan = PlanFixture.branch(mockMvc, objectMapper, token);
        long obstacle = obstacle(token, plan.stepId(), null);
        Map<String, Object> body = followUp("OBSTACLE", obstacle, "Learn statistics", plan.stepId());
        body.put("checklist", List.of("Find a course", "Book a session", "Do the exercises"));
        long taskId = read(send(post("/api/v1/follow-ups"), token, body).andExpect(status().isCreated())).get("recordId").asLong();

        JsonNode checklist = read(mockMvc.perform(get("/api/v1/tasks/" + taskId + "/checklist").header("Authorization", bearer(token))));
        assertThat(checklist.get("total").asInt()).isEqualTo(3);
        assertThat(checklist.get("items").get(0).get("title").asString()).isEqualTo("Find a course");

        send(put("/api/v1/tasks/" + taskId + "/checklist"), token, Map.of("items", List.of(
                Map.of("title", "Find a course", "done", true), Map.of("title", "Book a session", "done", false))))
                .andExpect(status().isOk()).andExpect(jsonPath("$.done").value(1)).andExpect(jsonPath("$.total").value(2));
        JsonNode counts = read(mockMvc.perform(get("/api/v1/tasks/checklist-counts").header("Authorization", bearer(token))));
        assertThat(counts.get(0).get("taskId").asLong()).isEqualTo(taskId);
        assertThat(counts.get(0).get("done").asInt()).isEqualTo(1);

        Map<String, Object> tooShort = followUp("PARTNER", partner(token, null, "TO_CONTACT"), "Call", plan.stepId());
        tooShort.put("checklist", List.of("Only one"));
        send(post("/api/v1/follow-ups"), token, tooShort).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("A task with steps needs 2 to 10 steps."));
        mockMvc.perform(get("/api/v1/tasks/" + taskId + "/checklist").header("Authorization", bearer(register())))
                .andExpect(status().isNotFound());
    }

    // ---------- FR-08 / AC-10: undo ----------

    @Test
    void undoDeletesTheTaskAndPutsTheObstacleBack() throws Exception {
        String token = register();
        Branch plan = PlanFixture.branch(mockMvc, objectMapper, token);
        long obstacle = obstacle(token, plan.stepId(), null);
        JsonNode created = read(send(post("/api/v1/follow-ups"), token, followUp("OBSTACLE", obstacle, "Try once", plan.stepId()))
                .andExpect(status().isCreated()));
        mockMvc.perform(get("/api/v1/obstacles/" + obstacle).header("Authorization", bearer(token))).andExpect(jsonPath("$.status").value("IN_PROGRESS"));

        mockMvc.perform(delete("/api/v1/follow-ups/" + created.get("id").asLong()).header("Authorization", bearer(token)))
                .andExpect(status().isNoContent());
        mockMvc.perform(get("/api/v1/tasks/" + created.get("recordId").asLong()).header("Authorization", bearer(token)))
                .andExpect(status().isNotFound());
        mockMvc.perform(get("/api/v1/obstacles/" + obstacle).header("Authorization", bearer(token)))
                .andExpect(jsonPath("$.status").value("OPEN")).andExpect(jsonPath("$.action").doesNotExist());
        assertThat(jdbc.queryForObject("select count(*) from follow_up_actions where source_id = ? and source_type = 'OBSTACLE'",
                Integer.class, obstacle)).isZero();
    }

    @Test
    void undoRefusesAnActionAlreadyWorkedOnOrNotTheNewest() throws Exception {
        String token = register();
        Branch plan = PlanFixture.branch(mockMvc, objectMapper, token);
        long partner = partner(token, null, "TO_CONTACT");
        JsonNode first = read(send(post("/api/v1/follow-ups"), token, followUp("PARTNER", partner, "Call", plan.stepId())).andExpect(status().isCreated()));
        taskStatus(token, first.get("recordId").asLong(), "IN_PROGRESS");
        mockMvc.perform(delete("/api/v1/follow-ups/" + first.get("id").asLong()).header("Authorization", bearer(token)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("This action has already been worked on, so it cannot be undone. Archive it instead."));
        mockMvc.perform(delete("/api/v1/follow-ups/" + first.get("id").asLong()).header("Authorization", bearer(register())))
                .andExpect(status().isNotFound());

        taskStatus(token, first.get("recordId").asLong(), "COMPLETED");
        JsonNode second = read(send(post("/api/v1/follow-ups"), token, followUp("PARTNER", partner, "Second call", plan.stepId()))
                .andExpect(status().isCreated()));
        mockMvc.perform(delete("/api/v1/follow-ups/" + second.get("id").asLong()).header("Authorization", bearer(token)))
                .andExpect(status().isNoContent());
        // The first action is the partner's current one again.
        mockMvc.perform(get("/api/v1/partners/" + partner).header("Authorization", bearer(token)))
                .andExpect(jsonPath("$.action.id").value(first.get("recordId").asLong()));
    }

    // ---------- FR-20 to FR-23 / AC-04: contact log ----------

    @Test
    void loggingAContactMakesTasksForTickedPointsAndUpdatesThePartner() throws Exception {
        String token = register();
        Branch plan = PlanFixture.branch(mockMvc, objectMapper, token);
        long partner = partner(token, plan.stepId(), "TO_CONTACT");
        String later = LocalDate.now().plusDays(10).toString();
        JsonNode contact = read(send(post("/api/v1/contact-logs"), token, Map.of("partnerId", partner, "channel", "CALL",
                "occurredOn", LocalDate.now().toString(), "summary", "Talked about the dataset", "moveToContacted", true,
                "points", List.of(
                        Map.of("text", "Send the draft", "dueDate", later, "makeTask", true),
                        Map.of("text", "Share the survey", "makeTask", true),
                        Map.of("text", "Think about co-authorship", "makeTask", false))))
                .andExpect(status().isCreated()));
        assertThat(contact.get("points")).hasSize(3);
        JsonNode first = contact.get("points").get(0);
        assertThat(first.get("taskTitle").asString()).isEqualTo("Send the draft");
        assertThat(contact.get("points").get(2).get("taskId").isNull()).isTrue();
        mockMvc.perform(get("/api/v1/tasks/" + first.get("taskId").asLong()).header("Authorization", bearer(token)))
                .andExpect(jsonPath("$.dueDate").value(later)).andExpect(jsonPath("$.stepId").value(plan.stepId()));

        mockMvc.perform(get("/api/v1/partners/" + partner).header("Authorization", bearer(token)))
                .andExpect(jsonPath("$.status").value("CONTACTED"))
                .andExpect(jsonPath("$.lastContactOn").value(LocalDate.now().toString()));
        JsonNode timeline = read(mockMvc.perform(get("/api/v1/contact-logs").param("partnerId", String.valueOf(partner))
                .header("Authorization", bearer(token))));
        assertThat(timeline).hasSize(1);
        JsonNode followUps = read(mockMvc.perform(get("/api/v1/follow-ups").header("Authorization", bearer(token))));
        assertThat(followUps).hasSize(2);
        assertThat(followUps.get(0).get("sourceType").asString()).isEqualTo("CONTACT_POINT");

        mockMvc.perform(delete("/api/v1/contact-logs/" + contact.get("id").asLong()).header("Authorization", bearer(token)))
                .andExpect(status().isNoContent());
        assertThat(read(mockMvc.perform(get("/api/v1/contact-logs").param("partnerId", String.valueOf(partner))
                .header("Authorization", bearer(token))))).isEmpty();

        // V109 (FR-109-16): an archived contact comes back with its points, and only for its owner.
        String restore = "/api/v1/contact-logs/" + contact.get("id").asLong() + "/restore";
        mockMvc.perform(post(restore).header("Authorization", bearer(register()))).andExpect(status().isNotFound());
        mockMvc.perform(post(restore).header("Authorization", bearer(token))).andExpect(status().isNoContent());
        JsonNode back = read(mockMvc.perform(get("/api/v1/contact-logs").param("partnerId", String.valueOf(partner))
                .header("Authorization", bearer(token))));
        assertThat(back).hasSize(1);
        assertThat(back.get(0).get("points")).hasSize(3);
    }

    @Test
    void aContactWithTasksNeedsAPlaceAndAnotherUserCannotLogIt() throws Exception {
        String token = register();
        long partner = partner(token, null, "TO_CONTACT");
        Map<String, Object> body = new HashMap<>(Map.of("partnerId", partner, "channel", "MEETING", "occurredOn", LocalDate.now().toString(),
                "points", List.of(Map.of("text", "Do it", "makeTask", true))));
        send(post("/api/v1/contact-logs"), token, body).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Choose the step the tasks go on."));
        send(post("/api/v1/contact-logs"), register(), body).andExpect(status().isNotFound());
        body.put("points", List.of(Map.of("text", "Just a note", "makeTask", false)));
        send(post("/api/v1/contact-logs"), token, body).andExpect(status().isCreated());
        // Without moveToContacted the partner stays where it was.
        mockMvc.perform(get("/api/v1/partners/" + partner).header("Authorization", bearer(token))).andExpect(jsonPath("$.status").value("TO_CONTACT"));
    }

    // ---------- FR-31 / AC-07: resolving releases a blocked task ----------

    @Test
    void resolvingTheOnlyObstacleOnABlockedTaskReleasesItButNotWhileAnotherRemains() throws Exception {
        String token = register();
        Branch plan = PlanFixture.branch(mockMvc, objectMapper, token);
        long task = PlanFixture.createdId(mockMvc, objectMapper, token, "/api/v1/tasks", Map.of("stepId", plan.stepId(), "title", "Analyse",
                "owner", "Me", "priority", "HIGH", "dueDate", DUE, "status", "BLOCKED", "progressPercent", 0, "blockerReason", "No data"));
        long first = obstacle(token, null, task);
        long second = obstacle(token, null, task);

        resolve(token, first);
        mockMvc.perform(get("/api/v1/tasks/" + task).header("Authorization", bearer(token))).andExpect(jsonPath("$.status").value("BLOCKED"));
        resolve(token, second);
        mockMvc.perform(get("/api/v1/tasks/" + task).header("Authorization", bearer(token))).andExpect(jsonPath("$.status").value("IN_PROGRESS"));
    }

    // ---------- FR-33 / AC-08: "No next action" on the dashboard ----------

    @Test
    void theDashboardCountsObstaclesAndPartnersWithNoNextAction() throws Exception {
        String token = register();
        Branch plan = PlanFixture.branch(mockMvc, objectMapper, token);
        long withAction = obstacle(token, plan.stepId(), null);
        obstacle(token, plan.stepId(), null);
        partner(token, null, "WAITING");
        send(post("/api/v1/follow-ups"), token, followUp("OBSTACLE", withAction, "Act", plan.stepId())).andExpect(status().isCreated());

        mockMvc.perform(get("/api/v1/dashboard").header("Authorization", bearer(token)))
                .andExpect(jsonPath("$.attention.obstaclesWithoutNextAction").value(1))
                .andExpect(jsonPath("$.attention.partnersWithoutNextAction").value(1));
    }

    // ---------- NFR-07: the audit trail ----------

    @Test
    void conversionsUndosAndResolveAnswersAreAudited() throws Exception {
        String email = "audit-" + System.nanoTime() + "@example.com";
        String token = registerAs(email);
        long userId = jdbc.queryForObject("select id from app_users where email = ?", Long.class, email);
        Branch plan = PlanFixture.branch(mockMvc, objectMapper, token);
        long obstacle = obstacle(token, plan.stepId(), null);
        JsonNode first = read(send(post("/api/v1/follow-ups"), token, followUp("OBSTACLE", obstacle, "Try", plan.stepId())).andExpect(status().isCreated()));
        mockMvc.perform(delete("/api/v1/follow-ups/" + first.get("id").asLong()).header("Authorization", bearer(token))).andExpect(status().isNoContent());
        JsonNode second = read(send(post("/api/v1/follow-ups"), token, followUp("OBSTACLE", obstacle, "Try again", plan.stepId())).andExpect(status().isCreated()));
        send(post("/api/v1/follow-ups/" + second.get("id").asLong() + "/answers"), token, Map.of("answer", "NOT_YET")).andExpect(status().isNoContent());
        send(post("/api/v1/follow-ups/" + second.get("id").asLong() + "/answers"), token, Map.of("answer", "CREATED")).andExpect(status().isBadRequest());
        send(post("/api/v1/follow-ups/" + second.get("id").asLong() + "/answers"), register(), Map.of("answer", "RESOLVED")).andExpect(status().isNotFound());

        List<String> events = jdbc.queryForList("select event from follow_up_events where user_id = ? order by id", String.class, userId);
        assertThat(events).containsExactly("CREATED", "UNDONE", "CREATED", "NOT_YET");
        assertThat(jdbc.queryForObject("select record_kind from follow_up_events where user_id = ? and event = 'UNDONE'", String.class, userId))
                .isEqualTo("TASK");
    }

    // ---------- UX Insights: rows with their actions ----------

    @Test
    void theDashboardListsObstaclesAndPartnersNeedingANextActionMostSevereFirst() throws Exception {
        String token = register();
        Branch plan = PlanFixture.branch(mockMvc, objectMapper, token);
        PlanFixture.createdId(mockMvc, objectMapper, token, "/api/v1/obstacles", Map.of("title", "Minor", "obstacleType", "TIME",
                "severity", "LOW", "status", "OPEN", "relatedStepId", plan.stepId()));
        long critical = PlanFixture.createdId(mockMvc, objectMapper, token, "/api/v1/obstacles", Map.of("title", "No funding",
                "obstacleType", "MONEY", "severity", "CRITICAL", "status", "OPEN", "relatedStepId", plan.stepId()));
        long partner = partner(token, null, "CONTACTED");
        mockMvc.perform(get("/api/v1/dashboard").header("Authorization", bearer(token)))
                .andExpect(jsonPath("$.attention.obstaclesNeedingNextAction[0].id").value(critical))
                .andExpect(jsonPath("$.attention.obstaclesNeedingNextAction[0].detail").value("MONEY"))
                .andExpect(jsonPath("$.attention.obstaclesNeedingNextAction[1].title").value("Minor"))
                .andExpect(jsonPath("$.attention.partnersNeedingNextAction[0].id").value(partner))
                .andExpect(jsonPath("$.attention.partnersNeedingNextAction[0].detail").value("CONTACTED"));
    }

    // ---------- FR-34: the coach's read-only view ----------

    @Test
    void aCoachReadsAParticipantsNextActionsAndOthersCannot() throws Exception {
        String adminEmail = "admin-" + System.nanoTime() + "@example.com";
        String admin = registerAs(adminEmail);
        jdbc.update("update app_users set role = 'ADMIN' where email = ?", adminEmail);
        String coachEmail = "coach-" + System.nanoTime() + "@example.com";
        String coach = registerAs(coachEmail);
        JsonNode cohort = read(send(post("/api/admin/cohorts"), admin, Map.of("name", "Cohort", "coachEmail", coachEmail)));
        String participantEmail = "participant-" + System.nanoTime() + "@example.com";
        String participant = registerAs(participantEmail);
        send(post("/api/cohort/join"), participant, Map.of("joinCode", cohort.get("joinCode").asString())).andExpect(status().isOk());
        long participantId = jdbc.queryForObject("select id from app_users where email = ?", Long.class, participantEmail);
        Branch plan = PlanFixture.branch(mockMvc, objectMapper, participant);
        long obstacle = obstacle(participant, plan.stepId(), null);
        obstacle(participant, plan.stepId(), null);
        send(post("/api/v1/follow-ups"), participant, followUp("OBSTACLE", obstacle, "Act", plan.stepId())).andExpect(status().isCreated());

        mockMvc.perform(get("/api/v1/coach/participants/" + participantId + "/next-actions").header("Authorization", bearer(coach)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.followUps[0].title").value("Act"))
                .andExpect(jsonPath("$.obstaclesWithoutNextAction").value(1));
        mockMvc.perform(get("/api/v1/coach/participants/" + participantId + "/next-actions").header("Authorization", bearer(register())))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/coach/participants/" + participantId + "/next-actions").header("Authorization", bearer(admin)))
                .andExpect(status().isNotFound());
    }

    private void resolve(String token, long obstacleId) throws Exception {
        mockMvc.perform(patch("/api/v1/obstacles/" + obstacleId + "/status").header("Authorization", bearer(token))
                .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"RESOLVED\"}")).andExpect(status().isOk());
    }

    private static Map<String, Object> followUp(String type, long sourceId, String title, long stepId) {
        return new HashMap<>(Map.of("sourceType", type, "sourceId", sourceId, "kind", "TASK", "title", title, "owner", "Me",
                "priority", "HIGH", "date", DUE, "stepId", stepId));
    }

    private long obstacle(String token, Long stepId, Long taskId) throws Exception {
        Map<String, Object> body = new HashMap<>(Map.of("title", "No data access", "obstacleType", "SKILL", "severity", "HIGH",
                "status", "OPEN", "rootCause", "No account"));
        if (stepId != null) {
            body.put("relatedStepId", stepId);
        }
        if (taskId != null) {
            body.put("relatedTaskId", taskId);
        }
        return PlanFixture.createdId(mockMvc, objectMapper, token, "/api/v1/obstacles", body);
    }

    private long partner(String token, Long stepId, String status) throws Exception {
        Map<String, Object> body = new HashMap<>(Map.of("name", "Dr Lina", "supportType", "MENTOR", "status", status));
        if (stepId != null) {
            body.put("relatedStepId", stepId);
        }
        return PlanFixture.createdId(mockMvc, objectMapper, token, "/api/v1/partners", body);
    }

    private void taskStatus(String token, long taskId, String status) throws Exception {
        mockMvc.perform(patch("/api/v1/tasks/" + taskId + "/status").header("Authorization", bearer(token))
                .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"" + status + "\"}")).andExpect(status().isOk());
    }

    private ResultActions send(org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder request, String token,
            Map<String, Object> body) throws Exception {
        return mockMvc.perform(request.header("Authorization", bearer(token)).contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(body)));
    }

    private JsonNode read(ResultActions result) throws Exception {
        return objectMapper.readTree(result.andReturn().getResponse().getContentAsString());
    }

    private static String bearer(String token) {
        return "Bearer " + token;
    }

    private String register() throws Exception {
        return registerAs("next-action-" + System.nanoTime() + "@example.com");
    }

    private String registerAs(String email) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("fullName", "Next Action Test",
                                "email", email, "password", "Steady-Harbor-Lamp-42"))))
                .andExpect(status().isCreated()).andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString()).get("token").asString();
    }
}
