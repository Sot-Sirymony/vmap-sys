package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.visionmapping.entity.enums.EntryTaskKind;
import java.util.HashMap;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/**
 * V107 phase 3 (docs/BRD Sprint 2/BRD_VMS_v107.md): an entry remembers the task it led to (FR-107-14), the task says
 * nothing about it (FR-107-15), and neither changes the other (BR-107-3).
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class EntryTasksV107FlowTests {

    private static final String WORDS = "Send the outline early";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @ParameterizedTest
    @EnumSource(EntryTaskKind.class)
    void anEntryRemembersItsTaskAndForgetsIt(EntryTaskKind kind) throws Exception {
        String token = user(email("owner"));
        String stranger = user(email("stranger"));
        long entry = entry(token, kind);
        long task = task(token);
        JsonNode before = read(send(get("/api/tasks/" + task), token, null));
        String link = "/api/growth/entry-tasks/" + kind;

        send(get(link), token, null).andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(0));
        send(put(link + "/" + entry), token, Map.of("taskId", task)).andExpect(status().isNoContent());
        send(get(link), token, null)
                .andExpect(jsonPath("$[0].entryId").value(entry)).andExpect(jsonPath("$[0].taskId").value(task))
                .andExpect(jsonPath("$[0].title").value("A task")).andExpect(jsonPath("$[0].status").value("NOT_STARTED"))
                .andExpect(jsonPath("$[0].dueDate").value("2027-01-31")).andExpect(jsonPath("$[0].archived").value(false));
        // FR-107-15: the task is as it was, and says nothing about the entry.
        assertThat(read(send(get("/api/tasks/" + task), token, null))).isEqualTo(before);

        // Another person sees nothing, and can neither link this entry nor this task.
        send(get(link), stranger, null).andExpect(jsonPath("$.length()").value(0));
        send(put(link + "/" + entry), stranger, new HashMap<>()).andExpect(status().isNotFound());
        long theirs = entry(stranger, kind);
        send(put(link + "/" + theirs), stranger, Map.of("taskId", task)).andExpect(status().isNotFound());

        send(put(link + "/" + entry), token, new HashMap<>()).andExpect(status().isNoContent());
        send(get(link), token, null).andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void anArchivedTaskIsNamedAsSuchAndADeletedOneLeavesTheEntry() throws Exception {
        String token = user(email("archived"));
        long entry = entry(token, EntryTaskKind.SETBACK);
        long task = task(token);
        String link = "/api/growth/entry-tasks/SETBACK";
        send(put(link + "/" + entry), token, Map.of("taskId", task)).andExpect(status().isNoContent());
        send(delete("/api/tasks/" + task), token, null).andExpect(status().is2xxSuccessful());
        send(get(link), token, null).andExpect(jsonPath("$[0].archived").value(true));
        send(put(link + "/" + entry), token, Map.of("taskId", task)).andExpect(status().is4xxClientError());

        send(delete("/api/tasks/" + task + "/permanent"), token, null).andExpect(status().is2xxSuccessful());
        send(get(link), token, null).andExpect(jsonPath("$.length()").value(0));
        send(get("/api/growth/setbacks"), token, null).andExpect(jsonPath("$[0].nextTry").value(WORDS));
    }

    @Test
    void anUnknownKindIsRefused() throws Exception {
        send(get("/api/growth/entry-tasks/VERSE"), user(email("kind")), null).andExpect(status().isBadRequest());
    }

    private long entry(String token, EntryTaskKind kind) throws Exception {
        return switch (kind) {
            case SETBACK -> id(send(post("/api/growth/setbacks"), token,
                    Map.of("whatHappened", "Asked too late", "nextTry", WORDS, "status", "OPEN")));
            case CRITICISM -> id(send(post("/api/growth/criticism-entries"), token,
                    Map.of("source", "Dara", "whatSaid", "Too long", "changePlanned", WORDS)));
            case FEAR -> id(send(post("/api/fear-entries"), token,
                    Map.of("fear", "A talk", "worstCase", "Silence", "likelihood", "LOW", "firstTest", WORDS)));
            case WEEK_ACTION -> {
                JsonNode plans = read(send(put("/api/growth/chain-plans/fearScore"), token,
                        Map.of("weekAction", WORDS, "status", "IN_PROGRESS")).andExpect(status().isOk()));
                for (JsonNode plan : plans) {
                    if ("fearScore".equals(plan.get("chainKey").asString())) {
                        yield plan.get("weekActionId").asLong();
                    }
                }
                throw new AssertionError("no plan for the chain");
            }
        };
    }

    private long task(String token) throws Exception {
        long area = id(send(post("/api/vision-areas"), token, Map.of("name", "Career", "priority", "HIGH", "status", "ACTIVE")));
        long dream = id(send(post("/api/dreams"), token, Map.of("visionAreaId", area, "title", "A dream", "whyImportant", "Why",
                "successDefinition", "Done", "dreamType", "LONG_TERM", "priority", "HIGH", "status", "ACTIVE", "moonshot", false,
                "scheduleMode", "BOTTOM_UP")));
        long goal = id(send(post("/api/goals"), token, Map.of("dreamId", dream, "title", "A goal", "priority", "HIGH",
                "status", "IN_PROGRESS", "moonshot", false, "scheduleMode", "BOTTOM_UP")));
        long step = id(send(post("/api/steps"), token, Map.of("goalId", goal, "title", "A step", "owner", "Me", "sequenceNumber", 1,
                "complex", false, "priority", "HIGH", "targetDate", "2027-01-31", "status", "NOT_STARTED")));
        return id(send(post("/api/tasks"), token, Map.of("stepId", step, "title", "A task", "owner", "Me", "priority", "HIGH",
                "dueDate", "2027-01-31", "status", "NOT_STARTED", "progressPercent", 0)));
    }

    private long id(ResultActions created) throws Exception {
        return read(created.andExpect(status().isCreated())).get("id").asLong();
    }

    private static String email(String name) {
        return "v107-task-" + name + "-" + System.nanoTime() + "@example.com";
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
