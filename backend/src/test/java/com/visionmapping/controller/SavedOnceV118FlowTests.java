package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.visionmapping.config.SavedOnceAspect;
import com.visionmapping.service.savedonce.SavedRequests;
import com.visionmapping.support.PlanFixture;
import java.sql.Timestamp;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import tools.jackson.databind.ObjectMapper;

/** V118 WP1 (FR-118-01 to FR-118-06): a create that is sent twice with one save number makes one record. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class SavedOnceV118FlowTests {

    private static final String PASSWORD = "Steady-Harbor-Lamp-42";

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private ObjectMapper objectMapper;
    @Autowired
    private JdbcTemplate jdbc;
    @Autowired
    private SavedRequests requests;

    private String email;
    private String token;

    @BeforeEach
    void person() throws Exception {
        email = "v118-" + System.nanoTime() + "@example.com";
        token = register(email);
    }

    /** AC-118-02: the same press again, for every kind of FR-118-03. */
    @Test
    void everyKindIsSavedOnce() throws Exception {
        PlanFixture.Branch plan = PlanFixture.branch(mockMvc, objectMapper, token);
        String day = LocalDate.now().plusDays(3).toString();
        long task = PlanFixture.createdId(mockMvc, objectMapper, token, "/api/tasks", task(plan.stepId(), "Before"));
        Map<String, Map<String, Object>> kinds = new LinkedHashMap<>();
        kinds.put("vision-areas", Map.of("name", "Health", "priority", "HIGH", "status", "ACTIVE"));
        kinds.put("dreams", Map.of("visionAreaId", plan.areaId(), "title", "Run far", "whyImportant", "w", "successDefinition", "s",
                "dreamType", "LONG_TERM", "priority", "HIGH", "targetDate", day, "status", "ACTIVE", "scheduleMode", "BOTTOM_UP"));
        kinds.put("goals", Map.of("dreamId", plan.dreamId(), "title", "Ten km", "successCriteria", "s", "priority", "HIGH",
                "targetDate", day, "status", "NOT_STARTED", "scheduleMode", "BOTTOM_UP"));
        kinds.put("steps", Map.of("goalId", plan.goalId(), "title", "Buy shoes", "owner", "Me", "sequenceNumber", 2, "complex", false,
                "priority", "HIGH", "targetDate", day, "status", "NOT_STARTED"));
        kinds.put("tasks", task(plan.stepId(), "Ask the shop"));
        kinds.put("obstacles", Map.of("title", "No money", "relatedStepId", plan.stepId()));
        kinds.put("helpers", Map.of("category", "KNOWLEDGE", "kind", "BOOK", "name", "A running book"));
        kinds.put("partners", Map.of("name", "Dara", "supportType", "MENTOR", "status", "TO_CONTACT"));
        kinds.put("communication-messages", Map.of("subject", "Hello", "status", "DRAFT"));
        kinds.put("reviews", Map.of("reviewType", "DAILY", "reviewDate", LocalDate.now().atTime(18, 0).toString(), "summary", "Fine"));
        kinds.put("progress-logs", Map.of("relatedTaskId", task, "progressPercentBefore", 0, "progressPercentAfter", 10, "note", "Began"));
        kinds.put("habits?date=" + LocalDate.now(), Map.of("name", "Walk"));
        kinds.put("gratitude-entries", Map.of("category", "HEALTH", "description", "A good night"));
        kinds.put("fear-entries", Map.of("fear", "I fail", "worstCase", "I start again", "likelihood", "LOW", "firstTest", "One km"));
        assertThat(kinds).hasSize(14);

        for (Map.Entry<String, Map<String, Object>> kind : kinds.entrySet()) {
            String number = UUID.randomUUID().toString();
            MockHttpServletResponse first = save("/api/" + kind.getKey(), kind.getValue(), number);
            MockHttpServletResponse again = save("/api/" + kind.getKey(), kind.getValue(), number);
            assertThat(first.getStatus()).as(kind.getKey() + first.getContentAsString()).isEqualTo(201);
            assertThat(first.getHeader(SavedOnceAspect.CHANGED)).as(kind.getKey()).isNull();
            assertThat(again.getStatus()).as(kind.getKey()).isEqualTo(201);
            assertThat(id(again)).as(kind.getKey()).isEqualTo(id(first));
            assertThat(again.getHeader("Location")).as(kind.getKey()).isEqualTo(first.getHeader("Location"));
            assertThat(again.getHeader(SavedOnceAspect.CHANGED)).as(kind.getKey()).isEqualTo("false");
            assertThat(Instant.parse(again.getHeader(SavedOnceAspect.SAVED_AT))).isBetween(Instant.now().minusSeconds(60), Instant.now().plusSeconds(1));
        }
    }

    /** FR-118-06, AC-118-05: what was changed after the lost answer is not saved, and the answer says so. The record is given as it is now. */
    @Test
    void aChangedFormMakesNoSecondRecord() throws Exception {
        String number = UUID.randomUUID().toString();
        long area = id(save("/api/vision-areas", area("Health"), number));
        MockHttpServletResponse changed = save("/api/vision-areas", area("Sport"), number);
        assertThat(id(changed)).isEqualTo(area);
        assertThat(changed.getHeader(SavedOnceAspect.CHANGED)).isEqualTo("true");
        assertThat(objectMapper.readTree(changed.getContentAsString()).get("name").asString()).isEqualTo("Health");

        mockMvc.perform(put("/api/vision-areas/" + area).header("Authorization", "Bearer " + token).contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(area("Body")))).andExpect(status().isOk());
        assertThat(objectMapper.readTree(save("/api/vision-areas", area("Health"), number).getContentAsString()).get("name").asString()).isEqualTo("Body");
        assertThat(areas()).isEqualTo(1);
    }

    /** AC-118-03 and NFR-118-01: fifty times two requests at the same moment. */
    @Test
    void twoAtTheSameMomentMakeOne() throws Exception {
        ExecutorService browsers = Executors.newFixedThreadPool(4);
        try {
            for (int round = 0; round < 50; round++) {
                String number = UUID.randomUUID().toString();
                Map<String, Object> area = area("Sent twice at once " + round);
                Callable<Long> press = () -> id(save("/api/vision-areas", area, number));
                List<Future<Long>> both = browsers.invokeAll(List.of(press, press));
                assertThat(both.get(0).get()).isEqualTo(both.get(1).get());
            }
        } finally {
            browsers.shutdownNow();
        }
        assertThat(areas()).isEqualTo(50);
    }

    /** FR-118-05, AC-118-04: a refusal frees the number, and after 24 hours it is forgotten. */
    @Test
    void aNumberIsFreeAfterARefusalAndAfterADay() throws Exception {
        String number = UUID.randomUUID().toString();
        assertThat(save("/api/vision-areas", Map.of("priority", "HIGH", "status", "ACTIVE"), number).getStatus()).isEqualTo(400);
        // Refused by the service, after the number was noted.
        assertThat(save("/api/goals", Map.of("dreamId", 0, "title", "Lost", "priority", "HIGH", "status", "NOT_STARTED",
                "scheduleMode", "BOTTOM_UP"), number).getStatus()).isBetween(400, 404);
        assertThat(rows()).isZero();
        long first = id(save("/api/vision-areas", area("Health"), number));

        jdbc.update("update saved_requests set created_at = ? where user_id = ?", Timestamp.from(Instant.now().minus(Duration.ofHours(25))), userId());
        assertThat(id(save("/api/vision-areas", area("Health"), number))).isNotEqualTo(first);
        jdbc.update("update saved_requests set created_at = ? where user_id = ?", Timestamp.from(Instant.now().minus(Duration.ofHours(25))), userId());
        requests.deleteOld();
        assertThat(rows()).isZero();
    }

    /** NFR-118-02, AC-118-06: another person's number is worth nothing. */
    @Test
    void aNumberBelongsToOnePerson() throws Exception {
        String number = UUID.randomUUID().toString();
        long mine = id(save("/api/vision-areas", area("Mine"), number));
        String mineToken = token;
        token = register("v118-other-" + System.nanoTime() + "@example.com");
        MockHttpServletResponse theirs = save("/api/vision-areas", area("Theirs"), number);
        assertThat(id(theirs)).isNotEqualTo(mine);
        assertThat(theirs.getHeader(SavedOnceAspect.SAVED_AT)).isNull();
        assertThat(theirs.getContentAsString()).doesNotContain("Mine");
        token = mineToken;
    }

    /** BR-118-5: without a number, or with a new one, two equal records stay possible. A number is not shared between kinds. */
    @Test
    void onlyTheSameNumberCounts() throws Exception {
        String number = UUID.randomUUID().toString();
        save("/api/vision-areas", area("Health"), null);
        save("/api/vision-areas", area("Health"), null);
        save("/api/vision-areas", area("Health"), number);
        save("/api/vision-areas", area("Health"), UUID.randomUUID().toString());
        assertThat(areas()).isEqualTo(4);
        assertThat(save("/api/habits?date=" + LocalDate.now(), Map.of("name", "Walk"), number).getStatus()).isEqualTo(400);
        assertThat(save("/api/habits?date=" + LocalDate.now(), Map.of("name", "Walk"), "short").getStatus()).isEqualTo(400);
        assertThat(save("/api/habits?date=" + LocalDate.now(), Map.of("name", "Walk"), "with spaces and; signs").getStatus()).isEqualTo(400);
    }

    /** The lists show the record at once, and the account can be deleted with its numbers. */
    @Test
    void theListsKnowItAndTheAccountCanGo() throws Exception {
        mockMvc.perform(get("/api/vision-areas").header("Authorization", "Bearer " + token)).andExpect(status().isOk());
        save("/api/vision-areas", area("Health"), UUID.randomUUID().toString());
        mockMvc.perform(get("/api/vision-areas").header("Authorization", "Bearer " + token)).andExpect(jsonPath("$[0].name").value("Health"));
        long user = userId();
        send("/api/account/delete", Map.of("password", PASSWORD), null).andExpect(status().is2xxSuccessful());
        assertThat(jdbc.queryForObject("select count(*) from saved_requests where user_id = ?", Integer.class, user)).isZero();
    }

    @Test
    void theBrowserMaySendAndReadTheHeaders() throws Exception {
        mockMvc.perform(options("/api/vision-areas").header("Origin", "http://localhost:5173").header("Access-Control-Request-Method", "POST")
                        .header("Access-Control-Request-Headers", SavedOnceAspect.HEADER))
                .andExpect(status().isOk()).andExpect(header().string("Access-Control-Allow-Headers", SavedOnceAspect.HEADER));
        String exposed = mockMvc.perform(get("/api/health").header("Origin", "http://localhost:5173")).andReturn().getResponse()
                .getHeader("Access-Control-Expose-Headers");
        assertThat(exposed).contains(SavedOnceAspect.SAVED_AT, SavedOnceAspect.CHANGED);
    }

    private static Map<String, Object> area(String name) {
        return Map.of("name", name, "priority", "HIGH", "status", "ACTIVE");
    }

    private static Map<String, Object> task(long step, String title) {
        return new HashMap<>(Map.of("stepId", step, "title", title, "owner", "Me", "priority", "HIGH",
                "dueDate", LocalDate.now().plusDays(3).toString(), "status", "NOT_STARTED", "progressPercent", 0));
    }

    private MockHttpServletResponse save(String path, Map<String, Object> body, String number) throws Exception {
        return send(path, body, number).andReturn().getResponse();
    }

    private ResultActions send(String path, Map<String, Object> body, String number) throws Exception {
        var request = post(path).header("Authorization", "Bearer " + token).contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(body));
        return mockMvc.perform(number == null ? request : request.header(SavedOnceAspect.HEADER, number));
    }

    private long id(MockHttpServletResponse response) throws Exception {
        assertThat(response.getStatus()).as(response.getContentAsString()).isEqualTo(201);
        return objectMapper.readTree(response.getContentAsString()).get("id").asLong();
    }

    private int areas() {
        return jdbc.queryForObject("select count(*) from vision_areas where user_id = ?", Integer.class, userId());
    }

    private int rows() {
        return jdbc.queryForObject("select count(*) from saved_requests where user_id = ?", Integer.class, userId());
    }

    private long userId() {
        return jdbc.queryForObject("select id from app_users where email = ?", Long.class, email);
    }

    private String register(String address) throws Exception {
        String content = mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("fullName", "V118 User", "email", address, "password", PASSWORD))))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(content).get("token").asString();
    }
}
