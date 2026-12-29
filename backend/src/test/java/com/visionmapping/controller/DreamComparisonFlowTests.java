package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.reset;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.visionmapping.service.AiTestSettings;
import com.visionmapping.service.ai.AiDrafts;
import com.visionmapping.service.ai.AiDrafts.ComparisonLineDraft;
import com.visionmapping.service.ai.ClaudeClient;
import com.visionmapping.service.support.SecretCipher;
import com.visionmapping.support.FlowClient;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/** V134 phase 3 (FR-134-16 to 24): a dream beside my situation, my top 3 gaps, and what each still needs. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class DreamComparisonFlowTests {

    private static final String ITEMS = "/api/self-assessment-items/";
    private static final LocalDate SOON = LocalDate.now().plusDays(20);

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private ObjectMapper objectMapper;
    @Autowired
    private JdbcTemplate jdbc;
    @Autowired
    private SecretCipher cipher;
    @MockitoBean
    private ClaudeClient claudeClient;

    private FlowClient client;
    private String token;
    private long dream;
    private long goal;

    @BeforeEach
    void aDreamWithAGoal() throws Exception {
        reset(claudeClient);
        client = new FlowClient(mockMvc, objectMapper);
        token = client.register("Compare");
        long area = id(post("/api/vision-areas"), Map.of("name", "Career", "priority", "HIGH", "status", "ACTIVE"));
        dream = newDream(area, "Work as a data analyst");
        goal = newGoal(dream);
    }

    @Test
    void aiShowsOnlyEvidenceThePersonWroteAndNothingPrivate() throws Exception {
        AiTestSettings.turnOn(jdbc, cipher);
        client.send(put("/api/ai/consent"), token, Map.of("consent", true)).andExpect(status().isOk());
        compare("").andExpect(status().isBadRequest()).andExpect(jsonPath("$.message").value(containsString("work or study")));
        client.send(put("/api/strengths-profiles/" + dream + "/about-work"), token, Map.of("aboutWork", true)).andExpect(status().isNoContent());
        client.send(get("/api/strengths-profiles/" + dream), token, null).andExpect(jsonPath("$.aboutWork").value(true));
        compare("").andExpect(status().isBadRequest()).andExpect(jsonPath("$.message").value(containsString("Fill in My situation")));
        verifyNoInteractions(claudeClient);

        savePart("WORK", Map.of("roleTitle", "Clerk", "duties", "Weekly stock reports", "entries", List.of()));
        savePart("BACKGROUND", Map.of("background", "Family matters", "noAi", true, "entries", List.of()));
        savePart("SKILLS", Map.of("entries", List.of(Map.of("kind", "SKILL", "title", "Excel tables"))));
        client.send(put("/api/current-situation/fields"), token, Map.of("fields", List.of(
                Map.of("name", "Laptop", "type", "YES_NO", "value", "YES", "effect", "HELPS"),
                Map.of("name", "Savings", "type", "MONEY", "value", "200", "currency", "USD", "effect", "HELPS", "noAi", true))))
                .andExpect(status().isOk());
        item("WEAKNESS", "SQL");
        when(claudeClient.structured(anyString(), anyString(), anyString(), anyString(), eq(AiDrafts.ComparisonDraft.class)))
                .thenReturn(new ClaudeClient.Structured<>(new AiDrafts.ComparisonDraft(List.of(
                        new ComparisonLineDraft("Spreadsheets", "HAVE", "Excel tables", "You wrote it."),
                        new ComparisonLineDraft("Reporting", "PARTLY", "weekly stock reports", "Reports on stock."),
                        new ComparisonLineDraft("Statistics", "HAVE", "Studied statistics", "You studied it."),
                        new ComparisonLineDraft("English", "NOT_SHOWN", "Must speak English", null),
                        new ComparisonLineDraft("sql", "NOT_SHOWN", null, "Not shown."),
                        new ComparisonLineDraft(" ", "HAVE", "Clerk", null))), "test-model", 10, 10, false));

        JsonNode lines = client.read(compare("Must speak English. Write to jobs@example.com.").andExpect(status().isOk())).get("lines");

        assertThat(lines.valueStream().map(line -> line.get("asks").asString() + ' ' + line.get("level").asString()).toList())
                .containsExactly("Spreadsheets HAVE", "Reporting PARTLY", "Statistics NOT_SHOWN", "English NOT_SHOWN");
        // BR-134-5: words that are not in the situation are never evidence, and neither is the job description.
        assertThat(lines.get(2).get("evidence").isNull()).isTrue();
        assertThat(lines.get(2).get("reason").isNull()).isTrue();
        assertThat(lines.get(3).get("evidence").isNull()).isTrue();
        ArgumentCaptor<String> sent = ArgumentCaptor.forClass(String.class);
        verify(claudeClient).structured(anyString(), anyString(), sent.capture(), anyString(), eq(AiDrafts.ComparisonDraft.class));
        assertThat(sent.getValue()).contains("Work as a data analyst", "Find work", "Must speak English", "Laptop: YES", "Clerk")
                .doesNotContain("Family matters", "Savings", "jobs@example.com");
        // BR-134-4: proposals only.
        client.send(get("/api/self-assessment-items?dreamId=" + dream), token, null).andExpect(jsonPath("$.length()").value(1));
    }

    /** FR-134-33: a gap that what I wrote shows now can be closed; one that is still open is not shown again as something new. */
    @Test
    void aRepeatedComparisonFindsTheGapsThatAreClosed() throws Exception {
        AiTestSettings.turnOn(jdbc, cipher);
        client.send(put("/api/ai/consent"), token, Map.of("consent", true)).andExpect(status().isOk());
        client.send(put("/api/strengths-profiles/" + dream + "/about-work"), token, Map.of("aboutWork", true)).andExpect(status().isNoContent());
        savePart("SKILLS", Map.of("entries", List.of(Map.of("kind", "SKILL", "title", "SQL course finished"))));
        long sql = item("WEAKNESS", "SQL");
        item("WEAKNESS", "Statistics");
        item("STRENGTH", "Excel");
        when(claudeClient.structured(anyString(), anyString(), anyString(), anyString(), eq(AiDrafts.ComparisonDraft.class)))
                .thenReturn(new ClaudeClient.Structured<>(new AiDrafts.ComparisonDraft(List.of(
                        new ComparisonLineDraft("sql", "HAVE", "SQL course finished", "You finished a course."),
                        new ComparisonLineDraft("Statistics", "HAVE", "made up words", "Not true."),
                        new ComparisonLineDraft("Excel", "HAVE", "SQL course finished", null),
                        new ComparisonLineDraft("English", "NOT_SHOWN", null, null))), "test-model", 10, 10, false));

        JsonNode lines = client.read(compare("").andExpect(status().isOk())).get("lines");

        assertThat(lines.valueStream().map(line -> line.get("asks").asString()).toList()).containsExactly("sql", "English");
        assertThat(lines.get(0).get("gapId").asLong()).isEqualTo(sql);
        assertThat(lines.get(1).get("gapId").isNull()).isTrue();
    }

    @Test
    void anAcceptedLineIsAnItemAndAtMostThreeGapsComeFirst() throws Exception {
        JsonNode accepted = client.read(client.send(post("/api/self-assessment-items"), token, Map.of("dreamId", dream, "kind", "WEAKNESS",
                "description", "Statistics", "source", "CURRENT_SITUATION", "level", "PARTLY")).andExpect(status().isCreated()));
        assertThat(accepted.get("source").asString()).isEqualTo("CURRENT_SITUATION");
        assertThat(accepted.get("level").asString()).isEqualTo("PARTLY");
        long strength = item("STRENGTH", "Excel");
        long second = item("WEAKNESS", "English");
        long third = item("WEAKNESS", "SQL");
        long fourth = item("WEAKNESS", "Python");

        top(strength, true).andExpect(status().isBadRequest());
        top(accepted.get("id").asLong(), true).andExpect(jsonPath("$.topGap").value(true)).andExpect(jsonPath("$.needs[0]").value("ACTION"))
                .andExpect(jsonPath("$.needs[1]").value("HELPER"));
        top(second, true).andExpect(status().isOk());
        top(third, true).andExpect(status().isOk());
        top(third, true).andExpect(status().isOk());
        top(fourth, true).andExpect(status().isBadRequest()).andExpect(jsonPath("$.message").value(containsString("already have 3")));
        // Archiving one, or making it matter less, gives its place back.
        client.send(delete(ITEMS + second), token, null).andExpect(status().isOk());
        client.send(put(ITEMS + third), token, Map.of("dreamId", dream, "kind", "WEAKNESS", "description", "SQL", "relevance", "LOW"))
                .andExpect(jsonPath("$.topGap").value(false));
        top(fourth, true).andExpect(status().isOk());
        top(fourth, false).andExpect(jsonPath("$.needs.length()").value(0));
    }

    @Test
    void aTopGapNeedsAnActionWithADateAndSomeoneOrAReason() throws Exception {
        long gap = item("WEAKNESS", "Statistics for reports");
        top(gap, true);
        action(gap, Map.of("title", "Take the course")).andExpect(status().isBadRequest());
        action(gap, Map.of("goalId", goal, "title", "Take the course", "targetDate", SOON.toString())).andExpect(status().isOk())
                .andExpect(jsonPath("$.nextAction.title").value("Take the course")).andExpect(jsonPath("$.nextAction.dueOn").value(SOON.toString()))
                .andExpect(jsonPath("$.needs.length()").value(1));

        long helper = id(post("/api/helpers"), Map.of("category", "SKILL", "kind", "COURSE", "name", "Statistics course at the library"));
        id(post("/api/helpers"), Map.of("category", "SKILL", "kind", "BOOK", "name", "Cooking book"));
        long partner = id(post("/api/partners"), Map.of("name", "Sok", "supportType", "MENTOR", "status", "ACTIVE", "strength", "Statistics and reports"));
        JsonNode matches = client.read(client.send(get(ITEMS + gap + "/helper-matches"), token, null).andExpect(status().isOk()));
        assertThat(matches.valueStream().map(match -> match.get("name").asString()).toList())
                .containsExactlyInAnyOrder("Statistics course at the library", "Sok");
        assertThat(matches.valueStream().allMatch(match -> !match.get("matchedOn").isEmpty())).isTrue();

        cover(gap, Map.of("method", "PARTNER", "partnerId", partner)).andExpect(jsonPath("$.coverNote").value("Sok"))
                .andExpect(jsonPath("$.needs.length()").value(0));
        // Somebody who was there before stays when the cover goes.
        client.send(delete(ITEMS + gap + "/cover?removeLinked=true"), token, null).andExpect(jsonPath("$.linkedItemRemoved").value(false));
        client.send(get("/api/partners/" + partner), token, null).andExpect(jsonPath("$.archived").value(false));
        cover(gap, Map.of("method", "RESOURCE", "helperId", helper)).andExpect(jsonPath("$.linkedHelperId").value(helper))
                .andExpect(jsonPath("$.linkedModuleNumber").doesNotExist());
        client.send(delete(ITEMS + gap + "/cover"), token, null).andExpect(status().isOk());

        long accepted = item("WEAKNESS", "Japanese");
        top(accepted, true);
        cover(accepted, Map.of("method", "ACCEPT", "note", "Not needed for this job")).andExpect(jsonPath("$.needs.length()").value(0));
    }

    @Test
    void anActionIsAStepOrTaskOfTheSameDreamAndMyOwn() throws Exception {
        long gap = item("WEAKNESS", "SQL");
        long step = id(post("/api/steps"), Map.of("goalId", goal, "title", "Learn", "owner", "Me", "sequenceNumber", 1, "complex", false,
                "priority", "MEDIUM", "targetDate", SOON.toString(), "status", "NOT_STARTED"));
        long task = id(post("/api/tasks"), Map.of("stepId", step, "title", "Do lesson 1", "owner", "Me", "priority", "MEDIUM",
                "dueDate", SOON.toString(), "status", "NOT_STARTED", "progressPercent", 0));
        action(gap, Map.of("taskId", task)).andExpect(jsonPath("$.nextAction.taskId").value(task)).andExpect(jsonPath("$.nextAction.stepId").value(step));
        action(gap, Map.of("stepId", step)).andExpect(jsonPath("$.nextAction.taskId").doesNotExist());

        long area = id(post("/api/vision-areas"), Map.of("name", "Family", "priority", "HIGH", "status", "ACTIVE"));
        long elsewhere = newGoal(newDream(area, "Another dream"));
        action(gap, Map.of("goalId", elsewhere, "title", "X", "targetDate", SOON.toString())).andExpect(status().isBadRequest());
        client.send(get("/api/steps"), token, null).andExpect(jsonPath("$[?(@.title == 'X')]").isEmpty());
        action(item("STRENGTH", "Excel"), Map.of("stepId", step)).andExpect(status().isBadRequest());

        String other = client.register("Other");
        client.send(put(ITEMS + gap + "/top-gap"), other, Map.of("topGap", true)).andExpect(status().isNotFound());
        client.send(put(ITEMS + gap + "/next-action"), other, Map.of("stepId", step)).andExpect(status().isNotFound());
        client.send(get(ITEMS + gap + "/helper-matches"), other, null).andExpect(status().isNotFound());
        client.send(put("/api/strengths-profiles/" + dream + "/about-work"), other, Map.of("aboutWork", true)).andExpect(status().isNotFound());
    }

    private ResultActions compare(String jobText) throws Exception {
        return client.send(post("/api/ai/dreams/" + dream + "/compare"), token, Map.of("jobText", jobText));
    }

    private ResultActions top(long item, boolean topGap) throws Exception {
        return client.send(put(ITEMS + item + "/top-gap"), token, Map.of("topGap", topGap));
    }

    private ResultActions action(long item, Map<String, Object> body) throws Exception {
        return client.send(put(ITEMS + item + "/next-action"), token, body);
    }

    private ResultActions cover(long item, Map<String, Object> body) throws Exception {
        return client.send(put(ITEMS + item + "/cover"), token, body).andExpect(status().isOk());
    }

    private void savePart(String part, Map<String, Object> body) throws Exception {
        client.send(put("/api/current-situation/parts/" + part), token, body).andExpect(status().isOk());
    }

    private long item(String kind, String description) throws Exception {
        return id(post("/api/self-assessment-items"), Map.of("dreamId", dream, "kind", kind, "description", description));
    }

    private long newDream(long area, String title) throws Exception {
        return id(post("/api/dreams"), Map.of("visionAreaId", area, "title", title, "whyImportant", "A better job", "successDefinition", "Hired",
                "dreamType", "LONG_TERM", "priority", "HIGH", "status", "ACTIVE", "moonshot", false, "scheduleMode", "BOTTOM_UP"));
    }

    private long newGoal(long parent) throws Exception {
        return id(post("/api/goals"), Map.of("dreamId", parent, "title", "Find work", "priority", "MEDIUM", "status", "NOT_STARTED",
                "moonshot", false, "scheduleMode", "BOTTOM_UP"));
    }

    private long id(org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder request, Map<String, Object> body) throws Exception {
        return client.read(client.send(request, token, body).andExpect(status().isCreated())).get("id").asLong();
    }
}
