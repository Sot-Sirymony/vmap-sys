package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.clearInvocations;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.visionmapping.entity.SecuritySettings;
import com.visionmapping.repository.CommunicationMessageRepository;
import com.visionmapping.repository.ObstacleHelperRepository;
import com.visionmapping.repository.ObstacleRepository;
import com.visionmapping.repository.PartnerRepository;
import com.visionmapping.repository.SecuritySettingsRepository;
import com.visionmapping.support.PlanFixture;
import com.visionmapping.support.PlanFixture.Branch;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.test.web.servlet.MockMvc;
import tools.jackson.databind.ObjectMapper;

/** V154 (FR-154-01 to FR-154-07): the rewritten lookups find what they found before, and a call does not repeat itself. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ServerSpeedV154FlowTests {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private ObstacleRepository obstacles;
    @Autowired private ObstacleHelperRepository helperLinks;
    @Autowired private PartnerRepository partners;
    @Autowired private CommunicationMessageRepository messages;
    @MockitoSpyBean private SecuritySettingsRepository securitySettings;

    @Test
    void anActionOfATaskOrOfTheStepIsFoundOnceAndOneOfAnotherStepIsNot() throws Exception {
        String token = register();
        Branch plan = PlanFixture.branch(mockMvc, objectMapper, token);
        Branch other = PlanFixture.branch(mockMvc, objectMapper, token);

        long task = create(token, "tasks", Map.of("stepId", plan.stepId(), "title", "Task", "owner", "Me", "priority", "MEDIUM",
                "dueDate", LocalDate.now().toString(), "status", "NOT_STARTED", "progressPercent", 0));

        // For each table: a row acted on by the step, by its task, by both, by another step, and by nothing.
        long[][] actions = {{0, plan.stepId()}, {task, 0}, {task, plan.stepId()}, {0, other.stepId()}, {0, 0}};
        long[] obstacle = new long[actions.length];
        long[] link = new long[actions.length];
        long[] partner = new long[actions.length];
        long[] message = new long[actions.length];
        long helper = create(token, "helpers", Map.of("name", "Helper", "category", "MONEY", "kind", "PERSON"));
        for (int i = 0; i < actions.length; i++) {
            obstacle[i] = create(token, "obstacles", Map.of("relatedStepId", plan.stepId(), "title", "Obstacle " + i,
                    "obstacleType", "MONEY", "severity", "HIGH", "status", "OPEN"));
            partner[i] = create(token, "partners", Map.of("name", "Person " + i, "supportType", "MENTOR", "status", "AGREED",
                    "relatedDreamId", plan.dreamId()));
            message[i] = create(token, "communication-messages", Map.of("partnerId", partner[i],
                    "relatedDreamId", plan.dreamId(), "purpose", "Ask " + i, "subject", "Hello", "request", "Can you help?", "status", "DRAFT"));
            jdbc.update("insert into obstacle_helpers (obstacle_id, helper_id, help_status, created_at, updated_at) "
                    + "values (?, ?, 'ASKED', now(), now())", obstacle[i], helper);
            link[i] = jdbc.queryForObject("select id from obstacle_helpers where obstacle_id = ?", Long.class, obstacle[i]);
            act("obstacles", obstacle[i], actions[i]);
            act("obstacle_helpers", link[i], actions[i]);
            act("partners", partner[i], actions[i]);
            act("communication_messages", message[i], actions[i]);
        }

        long step = plan.stepId();
        assertThat(obstacles.findActedOnFromStep(step)).extracting(row -> row.getId())
                .containsExactlyInAnyOrder(obstacle[0], obstacle[1], obstacle[2]);
        assertThat(helperLinks.findActedOnFromStep(step)).extracting(row -> row.getId())
                .containsExactlyInAnyOrder(link[0], link[1], link[2]);
        assertThat(partners.findActedOnFromStep(step)).extracting(row -> row.getId())
                .containsExactlyInAnyOrder(partner[0], partner[1], partner[2]);
        assertThat(messages.findActedOnFromStep(step)).extracting(row -> row.getId())
                .containsExactlyInAnyOrder(message[0], message[1], message[2]);
    }

    @Test
    void oneReadReadsTheSecuritySettingsOnceAndTheNextReadReadsThemAgain() throws Exception {
        String token = register();
        clearInvocations(securitySettings);

        mockMvc.perform(get("/api/v1/vision-areas").header("Authorization", "Bearer " + token)).andExpect(status().isOk());
        verify(securitySettings, times(1)).findById(SecuritySettings.SINGLE_ROW_ID);

        mockMvc.perform(get("/api/v1/vision-areas").header("Authorization", "Bearer " + token)).andExpect(status().isOk());
        verify(securitySettings, times(2)).findById(SecuritySettings.SINGLE_ROW_ID);
    }

    @Test
    void aRequestWithNoOneSignedInReadsNoSecuritySettings() throws Exception {
        clearInvocations(securitySettings);

        mockMvc.perform(get("/api/v1/vision-areas")).andExpect(status().isUnauthorized());

        verifyNoInteractions(securitySettings);
    }

    private void act(String table, long id, long[] action) {
        jdbc.update("update " + table + " set action_task_id = ?, action_step_id = ? where id = ?",
                action[0] == 0 ? null : action[0], action[1] == 0 ? null : action[1], id);
    }

    private String register() throws Exception {
        String content = mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("fullName", "Server Speed",
                                "email", "speed-" + System.nanoTime() + "@example.com",
                                "password", "Steady-Harbor-Lamp-42"))))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(content).get("token").asString();
    }

    private long create(String token, String kind, Map<String, Object> body) throws Exception {
        MockHttpServletResponse response = mockMvc.perform(post("/api/v1/" + kind).header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON).content(objectMapper.writeValueAsString(body)))
                .andReturn().getResponse();
        String content = response.getContentAsString();
        assertThat(response.getStatus()).as("create %s: %s", kind, content).isEqualTo(201);
        return objectMapper.readTree(content).get("id").asLong();
    }
}
