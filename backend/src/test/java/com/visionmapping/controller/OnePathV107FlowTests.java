package com.visionmapping.controller;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.Collections;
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
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/** V107 phase 5 (docs/BRD Sprint 2/BRD_VMS_v107.md): "Where I am" (FR-107-28) and the lesson a plan already proves (FR-107-33). */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class OnePathV107FlowTests {

    private static final String WHERE = "/api/growth/where-i-am";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbc;

    @Test
    void aNewPersonSeesOnlyTheFirstLesson() throws Exception {
        String token = user(email("new"));
        send(get(WHERE), token, null).andExpect(status().isOk())
                .andExpect(jsonPath("$.nextLesson.number").value(4)).andExpect(jsonPath("$.weekAction").isEmpty())
                .andExpect(jsonPath("$.setbacksWithoutNextTry").value(0)).andExpect(jsonPath("$.changesNotMade").value(0))
                .andExpect(jsonPath("$.readyAgain").isEmpty());
        send(get("/api/modules"), token, null).andExpect(jsonPath("$[0].planShowsIt").value(false));
    }

    @Test
    void itCountsWhatIsOpenAndNamesTheActionAndTheCheckForItsOwnerOnly() throws Exception {
        String email = email("open");
        String token = user(email);
        send(post("/api/growth/setbacks"), token, Map.of("whatHappened", "Late", "status", "OPEN")).andExpect(status().isCreated());
        send(post("/api/growth/setbacks"), token, Map.of("whatHappened", "Late", "nextTry", "Ask early", "status", "OPEN"))
                .andExpect(status().isCreated());
        long criticism = read(send(post("/api/growth/criticism-entries"), token,
                Map.of("source", "Dara", "whatSaid", "Too long", "changePlanned", "Cut it"))).get("id").asLong();
        send(post("/api/growth/criticism-entries"), token, Map.of("source", "Dara", "whatSaid", "Fine")).andExpect(status().isCreated());
        // The second chain gets the highest score, so it is the focus chain.
        List<Integer> answers = new java.util.ArrayList<>(Collections.nCopies(18, 2));
        answers.set(3, 9);
        answers.set(4, 9);
        answers.set(5, 9);
        send(post("/api/growth/chain-full-checks"), token, Map.of("answers", answers)).andExpect(status().isOk());
        send(put("/api/growth/chain-plans/fearScore"), token, Map.of("weekAction", "Ask one question", "status", "IN_PROGRESS"))
                .andExpect(status().isOk());

        send(get(WHERE), token, null)
                .andExpect(jsonPath("$.weekAction.text").value("Ask one question")).andExpect(jsonPath("$.weekAction.done").value(false))
                .andExpect(jsonPath("$.setbacksWithoutNextTry").value(1)).andExpect(jsonPath("$.changesNotMade").value(1))
                .andExpect(jsonPath("$.readyAgain").isEmpty());

        send(put("/api/growth/criticism-entries/" + criticism + "/change-made"), token, Map.of("made", true)).andExpect(status().isOk());
        jdbc.update("update chain_full_checks set taken_on = DATE '2026-01-01' where user_id = (select id from app_users where email = ?)", email);
        send(get(WHERE), token, null).andExpect(jsonPath("$.changesNotMade").value(0))
                .andExpect(jsonPath("$.readyAgain.check").value("FULL")).andExpect(jsonPath("$.readyAgain.since").value("2026-01-31"));

        send(get(WHERE), user(email("other")), null).andExpect(jsonPath("$.setbacksWithoutNextTry").value(0))
                .andExpect(jsonPath("$.weekAction").isEmpty());
    }

    @Test
    void aLessonThePlanProvesIsMarkedAndFinishedWithOneCall() throws Exception {
        String token = user(email("plan"));
        long area = read(send(post("/api/vision-areas"), token, Map.of("name", "Career", "priority", "HIGH", "status", "ACTIVE"))).get("id").asLong();
        send(post("/api/dreams"), token, Map.of("visionAreaId", area, "title", "A dream", "whyImportant", "Why", "letterRank", "A",
                "successDefinition", "Done", "dreamType", "LONG_TERM", "priority", "HIGH", "status", "ACTIVE", "moonshot", false,
                "scheduleMode", "BOTTOM_UP")).andExpect(status().isCreated());
        send(get("/api/modules"), token, null).andExpect(jsonPath("$[0].planShowsIt").value(true))
                .andExpect(jsonPath("$[1].planShowsIt").value(false));
        send(put("/api/modules/4/completion"), token, Map.of("rows", List.of())).andExpect(status().isOk());
        send(get("/api/modules"), token, null).andExpect(jsonPath("$[0].status").value("COMPLETED"))
                .andExpect(jsonPath("$[0].planShowsIt").value(false));
        send(get(WHERE), token, null).andExpect(jsonPath("$.nextLesson.number").value(1));
    }

    private static String email(String name) {
        return "v107-path-" + name + "-" + System.nanoTime() + "@example.com";
    }

    private String user(String email) throws Exception {
        return objectMapper.readTree(mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("fullName", "V107 User", "email", email,
                                "password", "Steady-Harbor-Lamp-42"))))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString()).get("token").asString();
    }

    private ResultActions send(MockHttpServletRequestBuilder request, String token, Object body) throws Exception {
        request.header("Authorization", "Bearer " + token);
        if (body != null) {
            request.contentType(MediaType.APPLICATION_JSON).content(objectMapper.writeValueAsString(body));
        }
        return mockMvc.perform(request);
    }

    private JsonNode read(ResultActions result) throws Exception {
        return objectMapper.readTree(result.andReturn().getResponse().getContentAsString());
    }
}
