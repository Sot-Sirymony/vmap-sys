package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.visionmapping.support.PlanFixture;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.StreamSupport;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/** V98 (BRD 98, FR-98-19 to FR-98-25, NFR-98-02, NFR-98-03): the records behind the Search window. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@ExtendWith(OutputCaptureExtension.class)
class SearchFlowTests {

    private static final String SEARCH = "/api/v1/search";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Test
    void everyKindIsFoundByAPartOfItsTitleWithWhereItBelongs() throws Exception {
        String user = register("kinds");
        planNamed(user, "Lantern");

        assertThat(lines(search(user, "lantern"))).containsExactly(
                "VISION_AREA VA-001 Lantern area < null",
                "DREAM D-001 Lantern dream < Lantern area",
                "GOAL G-001 Lantern goal < Lantern dream",
                "STEP S-001 Lantern step < Lantern goal",
                "TASK T-001 Lantern task < Lantern step",
                "OBSTACLE null Lantern obstacle < Lantern step",
                "PARTNER P-001 Lantern partner < Health Institute",
                "RESOURCE H-001 Lantern book < null",
                "MESSAGE null Lantern message < Lantern partner");
    }

    @Test
    void aCodeFindsItsRecordAndAnExactCodeComesFirst() throws Exception {
        String user = register("codes");
        long step = PlanFixture.step(mockMvc, objectMapper, user);
        for (int number = 1; number <= 11; number++) {
            task(user, step, "Chapter " + number);
        }

        assertThat(lines(search(user, "t-001"))).containsExactly("TASK T-001 Chapter 1 < Fixture step");
        // The code of one record in the title of another: the record itself is first.
        task(user, step, "After T-009");
        assertThat(lines(search(user, "T-009"))).containsExactly(
                "TASK T-009 Chapter 9 < Fixture step", "TASK T-012 After T-009 < Fixture step");
    }

    @Test
    void atMostFiveOfAKindAndTitlesThatBeginWithTheTextComeFirst() throws Exception {
        String user = register("limit");
        long step = PlanFixture.step(mockMvc, objectMapper, user);
        for (String title : List.of("A river", "B river", "C river", "D river", "E river", "River crossing")) {
            task(user, step, title);
        }

        assertThat(titles(search(user, "river"))).containsExactly("River crossing", "A river", "B river", "C river", "D river");
    }

    @Test
    void archivedRecordsAndPrivateReflectionsAreNeverFound() throws Exception {
        String user = register("archived");
        long step = PlanFixture.step(mockMvc, objectMapper, user);
        long task = task(user, step, "Heron count");
        create(user, "/api/gratitude-entries", Map.of("category", "OTHER", "description", "Heron at sunrise"));
        assertThat(titles(search(user, "heron"))).containsExactly("Heron count");

        mockMvc.perform(delete("/api/tasks/" + task).header("Authorization", "Bearer " + user)).andExpect(status().isNoContent());
        assertThat(titles(search(user, "heron"))).isEmpty();
    }

    @Test
    void aSecondPersonFindsNothingOfTheFirst() throws Exception {
        String owner = register("owner");
        planNamed(owner, "Lantern");
        String stranger = register("stranger");

        assertThat(titles(search(stranger, "lantern"))).isEmpty();
        assertThat(titles(search(stranger, "D-001"))).isEmpty();
        assertThat(titles(search(owner, "lantern"))).hasSize(9);
        mockMvc.perform(get(SEARCH).param("q", "lantern")).andExpect(status().isUnauthorized());
    }

    @Test
    void wildcardsAreOrdinarySignsAndShortTextFindsNothing() throws Exception {
        String user = register("signs");
        long step = PlanFixture.step(mockMvc, objectMapper, user);
        task(user, step, "Save 50% of it");
        task(user, step, "Save 500 of it");
        task(user, step, "Name_with a line!");

        assertThat(titles(search(user, "50%"))).containsExactly("Save 50% of it");
        assertThat(titles(search(user, "%%"))).isEmpty();
        assertThat(titles(search(user, "e_w"))).containsExactly("Name_with a line!");
        assertThat(titles(search(user, "line!"))).containsExactly("Name_with a line!");
        assertThat(titles(search(user, " s "))).isEmpty();
        mockMvc.perform(get(SEARCH).param("q", "x".repeat(201)).header("Authorization", "Bearer " + user))
                .andExpect(status().isBadRequest());
        mockMvc.perform(get(SEARCH).header("Authorization", "Bearer " + user)).andExpect(status().isBadRequest());
    }

    @Test
    void theTextTypedIsNotLogged(CapturedOutput output) throws Exception {
        String user = register("quiet");
        search(user, "zebracrossing");
        mockMvc.perform(get(SEARCH).param("q", "zebracrossing".repeat(20)).header("Authorization", "Bearer " + user))
                .andExpect(status().isBadRequest());

        assertThat(output.getAll()).doesNotContain("zebracrossing");
    }

    /** NFR-98-01: 2,000 records in one plan. The limit is the BRD's; the usual answer is far below it. */
    @Test
    void aPlanOf2000RecordsIsSearchedWithinHalfASecond() throws Exception {
        String user = register("large");
        long step = PlanFixture.step(mockMvc, objectMapper, user);
        long first = task(user, step, "Reading 0");
        List<Object[]> rows = new ArrayList<>();
        for (int number = 1; number < 2000; number++) {
            rows.add(new Object[] {"T-" + (number + 1000), "Reading " + number, first});
        }
        String columns = String.join(", ", jdbcTemplate.queryForList("""
                select lower(column_name) from information_schema.columns
                where lower(table_name) = 'task_items' and lower(table_schema) = 'public' and lower(column_name) not in ('id', 'code', 'title')
                """, String.class));
        jdbcTemplate.batchUpdate("insert into task_items (code, title, " + columns + ") select ?, ?, " + columns
                + " from task_items where id = ?", rows);
        search(user, "warm up");

        long started = System.nanoTime();
        assertThat(search(user, "reading").size()).isEqualTo(5);
        assertThat((System.nanoTime() - started) / 1_000_000).as("milliseconds").isLessThan(500);
    }

    private void planNamed(String user, String name) throws Exception {
        long area = create(user, "/api/vision-areas", Map.of("name", name + " area", "description", "d", "priority", "HIGH", "status", "ACTIVE"));
        long dream = create(user, "/api/dreams", Map.of("visionAreaId", area, "title", name + " dream", "description", "d",
                "whyImportant", "w", "successDefinition", "s", "dreamType", "LONG_TERM", "priority", "HIGH",
                "targetDate", LocalDate.now().plusMonths(6).toString(), "status", "ACTIVE", "scheduleMode", "BOTTOM_UP"));
        long goal = create(user, "/api/goals", Map.of("dreamId", dream, "title", name + " goal", "description", "d",
                "successCriteria", "s", "priority", "HIGH", "targetDate", LocalDate.now().plusMonths(5).toString(),
                "status", "IN_PROGRESS", "scheduleMode", "BOTTOM_UP"));
        long step = create(user, "/api/steps", Map.of("owner", "Me", "goalId", goal, "title", name + " step", "description", "d",
                "sequenceNumber", 1, "complex", false, "priority", "HIGH",
                "targetDate", LocalDate.now().plusMonths(4).toString(), "status", "NOT_STARTED"));
        task(user, step, name + " task");
        create(user, "/api/obstacles", Map.of("title", name + " obstacle", "obstacleType", "KNOWLEDGE", "severity", "MEDIUM",
                "relatedStepId", step, "status", "OPEN"));
        long partner = create(user, "/api/partners", Map.of("name", name + " partner", "role", "Mentor",
                "organization", "Health Institute", "strength", "Statistics", "supportType", "MENTOR", "status", "TO_CONTACT"));
        create(user, "/api/v1/helpers", Map.of("category", "KNOWLEDGE", "kind", "BOOK", "name", name + " book"));
        create(user, "/api/communication-messages", Map.of("partnerId", partner, "subject", name + " message",
                "request", "Two talks", "status", "DRAFT"));
    }

    private long task(String user, long step, String title) throws Exception {
        return create(user, "/api/tasks", Map.of("stepId", step, "title", title, "owner", "Me", "priority", "HIGH", "progressPercent", 0,
                "dueDate", LocalDate.now().plusDays(3).toString(), "status", "NOT_STARTED"));
    }

    private long create(String user, String path, Map<String, Object> body) throws Exception {
        return PlanFixture.createdId(mockMvc, objectMapper, user, path, body);
    }

    private JsonNode search(String user, String text) throws Exception {
        return objectMapper.readTree(mockMvc.perform(get(SEARCH).param("q", text).header("Authorization", "Bearer " + user))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
    }

    private static List<String> titles(JsonNode found) {
        return StreamSupport.stream(found.spliterator(), false).map(one -> one.get("title").asString()).toList();
    }

    private static List<String> lines(JsonNode found) {
        return StreamSupport.stream(found.spliterator(), false).map(one -> one.get("kind").asString() + " " + text(one, "code")
                + " " + text(one, "title") + " < " + text(one, "parentTitle")).toList();
    }

    private static String text(JsonNode one, String name) {
        return one.hasNonNull(name) ? one.get(name).asString() : "null";
    }

    private String register(String prefix) throws Exception {
        String body = mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("fullName", "Search Test User",
                                "email", "search-" + prefix + "-" + System.nanoTime() + "@example.com",
                                "password", "Steady-Harbor-Lamp-42"))))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(body).get("token").asString();
    }
}
