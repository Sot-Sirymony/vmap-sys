package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.visionmapping.support.FlowClient;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;
import java.util.stream.IntStream;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/** V134 phase 1 (FR-134-01 to 07, AC-134-01, AC-134-02): My situation. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class CurrentSituationFlowTests {

    private static final String PATH = "/api/current-situation";

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private ObjectMapper objectMapper;
    @Autowired
    private JdbcTemplate jdbc;

    private FlowClient client;
    private String token;

    @BeforeEach
    void register() throws Exception {
        client = new FlowClient(mockMvc, objectMapper);
        token = client.register("situation");
    }

    @Test
    void eachPartIsSavedByItselfAndNothingIsRequired() throws Exception {
        client.send(get(PATH), token, null).andExpect(status().isOk())
                .andExpect(jsonPath("$.started").value(false)).andExpect(jsonPath("$.checkDue").value(false));

        client.send(put(PATH + "/parts/WORK"), token, Map.of("roleTitle", " Data officer ", "organisation", "Health office",
                "entries", List.of(Map.of("kind", "EARLIER_ROLE", "title", "Clerk", "startDate", "2020-01-01", "endDate", "2022-01-01"))))
                .andExpect(status().isOk()).andExpect(jsonPath("$.roleTitle").value("Data officer"));
        JsonNode saved = client.read(client.send(put(PATH + "/parts/SKILLS"), token, Map.of("noAi", true, "keepPrivate", true,
                "entries", List.of(Map.of("kind", "SKILL", "title", "Excel"), Map.of("kind", "SKILL", "title", "Writing")))));

        assertThat(saved.get("roleTitle").asString()).isEqualTo("Data officer");
        assertThat(saved.get("entries").size()).isEqualTo(3);
        assertThat(saved.get("noAiParts").get(0).asString()).isEqualTo("SKILLS");
        assertThat(saved.get("privateParts").get(0).asString()).isEqualTo("SKILLS");

        // A row left out is removed; the row of another part stays.
        long excel = saved.get("entries").valueStream().filter(row -> row.get("title").asString().equals("Excel"))
                .findFirst().orElseThrow().get("id").asLong();
        JsonNode after = client.read(client.send(put(PATH + "/parts/SKILLS"), token,
                Map.of("entries", List.of(Map.of("id", excel, "kind", "SKILL", "title", "Excel, advanced")))));
        assertThat(after.get("entries").valueStream().map(row -> row.get("title").asString()).toList())
                .containsExactlyInAnyOrder("Clerk", "Excel, advanced");
        assertThat(after.get("noAiParts").size()).isZero();
    }

    @Test
    void theHoursAreThePlansOwnHours() throws Exception {
        client.send(put(PATH + "/parts/RESOURCES"), token, Map.of("hoursPerWeek", 6, "tools", "Laptop")).andExpect(status().isOk());
        assertThat(jdbc.queryForObject("select count(*) from app_users where plan_hours_per_week = 6 and id = "
                + "(select user_id from current_situations where tools = 'Laptop' order by id desc limit 1)", Integer.class)).isEqualTo(1);
    }

    @Test
    void ownFieldsKeepTheirOrderAndTheirMarks() throws Exception {
        JsonNode saved = client.read(client.send(put(PATH + "/fields"), token, Map.of("fields", List.of(
                Map.of("name", "Driving licence", "type", "YES_NO", "value", "YES", "effect", "HELPS"),
                Map.of("name", "Money for tools", "type", "MONEY", "value", "200", "currency", "USD", "effect", "LIMITS", "noAi", true)))));
        assertThat(saved.get("fields").get(0).get("effect").asString()).isEqualTo("HELPS");
        assertThat(saved.get("fields").get(1).get("noAi").asBoolean()).isTrue();
        assertThat(saved.get("fields").get(1).get("currency").asString()).isEqualTo("USD");

        client.send(put(PATH + "/fields"), token, Map.of("fields", List.of())).andExpect(jsonPath("$.fields.length()").value(0));
        client.send(put(PATH + "/fields"), token, Map.of("fields", IntStream.range(0, 11)
                .mapToObj(i -> Map.of("name", "Field " + i, "type", "TEXT", "value", "x", "effect", "INFO")).toList()))
                .andExpect(status().isBadRequest());
    }

    @ParameterizedTest
    @CsvSource({"NUMBER,ten,", "MONEY,100,", "MONEY,-5,USD", "MONEY,1.5,KHR", "MONEY,1.234,USD", "DATE,tomorrow,", "YES_NO,maybe,"})
    void aValueMustFitItsType(String type, String value, String currency) throws Exception {
        Map<String, Object> field = new java.util.HashMap<>(Map.of("name", "Field", "type", type, "value", value, "effect", "INFO"));
        field.put("currency", currency);
        client.send(put(PATH + "/fields"), token, Map.of("fields", List.of(field))).andExpect(status().isBadRequest());
    }

    @Test
    void wrongRowsAreRefused() throws Exception {
        client.send(put(PATH + "/parts/SKILLS"), token, Map.of("entries", List.of(Map.of("kind", "EDUCATION", "title", "BSc"))))
                .andExpect(status().isBadRequest());
        client.send(put(PATH + "/parts/WORK"), token, Map.of("entries", List.of(Map.of("kind", "EARLIER_ROLE", "title", "Clerk",
                "startDate", "2022-01-01", "endDate", "2020-01-01")))).andExpect(status().isBadRequest());
    }

    @Test
    void afterThirtyDaysItAsksIfItIsStillRight() throws Exception {
        client.send(put(PATH + "/parts/BACKGROUND"), token, Map.of("background", "Ask me " + token.hashCode())).andExpect(status().isOk());
        jdbc.update("update current_situations set checked_at = ? where background = ?",
                java.sql.Timestamp.from(Instant.now().minus(31, ChronoUnit.DAYS)), "Ask me " + token.hashCode());
        client.send(get(PATH), token, null).andExpect(jsonPath("$.checkDue").value(true));
        client.send(post(PATH + "/still-right"), token, null).andExpect(jsonPath("$.checkDue").value(false));
    }

    @Test
    void anotherPersonsRowsAndPeopleAnswer404() throws Exception {
        JsonNode mine = client.read(client.send(put(PATH + "/parts/SKILLS"), token,
                Map.of("entries", List.of(Map.of("kind", "SKILL", "title", "Excel")))));
        long row = mine.get("entries").get(0).get("id").asLong();
        long field = client.read(client.send(put(PATH + "/fields"), token, Map.of("fields",
                List.of(Map.of("name", "A", "type", "TEXT", "value", "x", "effect", "INFO"))))).get("fields").get(0).get("id").asLong();
        long partner = client.read(client.send(post("/api/partners"), token, Map.of("name", "Dara", "supportType", "MENTOR",
                "status", "ACTIVE"))).get("id").asLong();

        String other = client.register("other");
        client.send(put(PATH + "/parts/SKILLS"), other, Map.of("entries", List.of(Map.of("id", row, "kind", "SKILL", "title", "Mine"))))
                .andExpect(status().isNotFound());
        client.send(put(PATH + "/fields"), other, Map.of("fields",
                List.of(Map.of("id", field, "name", "A", "type", "TEXT", "value", "y", "effect", "INFO")))).andExpect(status().isNotFound());
        client.send(put(PATH + "/parts/RESOURCES"), other, Map.of("entries",
                List.of(Map.of("kind", "PERSON", "title", "Dara", "partnerId", partner)))).andExpect(status().isNotFound());
        client.send(get(PATH), other, null).andExpect(jsonPath("$.entries.length()").value(0));
    }
}
