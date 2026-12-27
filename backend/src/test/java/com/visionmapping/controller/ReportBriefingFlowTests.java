package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.visionmapping.support.PlanFixture.Branch;
import com.visionmapping.support.PlanFixture;
import java.time.LocalDate;
import java.util.HashMap;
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
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/**
 * V50 (BRD 50.0.0): the executive summary on screen, from the same source as
 * the files (FR-50-02, NFR-50-05), and Preview as reader without a link
 * (FR-50-10, NFR-50-03).
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ReportBriefingFlowTests {

    private static final LocalDate TODAY = LocalDate.now();

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbc;

    @Test
    void fr50_02_theLiveReportStartsWithTheSentencesTheFilesUseInTheUsersLanguage() throws Exception {
        String token = register("briefing-live");
        Branch plan = PlanFixture.branch(mockMvc, objectMapper, token);
        task(token, plan.stepId(), Map.of("title", "Late", "dueDate", TODAY.minusDays(3).toString()));

        JsonNode english = read(mockMvc.perform(get("/api/reports/management").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk()));
        assertThat(english.get("executiveSummary")).extracting(JsonNode::asString).containsExactly(
                "The goal is at risk.", "1 task overdue.", "Nothing needs a decision right now.");

        JsonNode khmer = read(mockMvc.perform(get("/api/reports/management?language=km").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk()));
        assertThat(khmer.get("executiveSummary").get(0).asString()).isEqualTo("គោលដៅមានហានិភ័យ។");
        assertThat(khmer.get("executiveSummary").get(1).asString()).isEqualTo("កិច្ចការ 1 ហួសកំណត់។");

        mockMvc.perform(get("/api/reports/management?language=fr").header("Authorization", "Bearer " + token))
                .andExpect(status().isBadRequest());
    }

    @Test
    void fr50_02_aFinalReportShowsItsSentencesButNeverStoresThem() throws Exception {
        String token = register("briefing-final");
        Branch plan = PlanFixture.branch(mockMvc, objectMapper, token);
        task(token, plan.stepId(), Map.of("title", "First"));
        long id = created(send(post("/api/reports/saved"), token, Map.of("dreamId", plan.dreamId(), "language", "en"))).get("id").asLong();
        JsonNode finalReport = read(send(post("/api/reports/saved/" + id + "/finalize"), token, Map.of()).andExpect(status().isOk()));
        assertThat(finalReport.get("report").get("executiveSummary")).hasSize(3);

        JsonNode khmer = read(mockMvc.perform(get("/api/reports/saved/" + id + "?language=km").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk()));
        assertThat(khmer.get("verified").asBoolean()).isTrue();
        assertThat(khmer.get("report").get("executiveSummary").get(1).asString()).isEqualTo("គ្មានអ្វីហួសកំណត់ទេ។");
        JsonNode own = read(mockMvc.perform(get("/api/reports/saved/" + id).header("Authorization", "Bearer " + token))
                .andExpect(status().isOk()));
        assertThat(own.get("report").get("executiveSummary").get(1).asString()).isEqualTo("Nothing is overdue.");
    }

    @Test
    void fr50_10_previewShowsTheReadersViewOfAReportInProgressAndMakesNoLink() throws Exception {
        String token = register("briefing-preview");
        Branch plan = PlanFixture.branch(mockMvc, objectMapper, token);
        task(token, plan.stepId(), Map.of("title", "First"));
        long id = created(send(post("/api/reports/saved"), token, Map.of("dreamId", plan.dreamId(), "name", "December update")))
                .get("id").asLong();

        JsonNode preview = read(mockMvc.perform(get("/api/reports/saved/" + id + "/preview?sections=CHANGES")
                .header("Authorization", "Bearer " + token)).andExpect(status().isOk()));
        assertThat(preview.get("name").asString()).isEqualTo("December update");
        assertThat(preview.get("sections")).extracting(JsonNode::asString).containsExactly("CHANGES");
        // Only what a reviewer sees: no goals (Goal health not chosen), no attention list, no owners, no commentary.
        assertThat(preview.get("report").get("goals")).isEmpty();
        assertThat(preview.get("report").get("attention")).isEmpty();
        assertThat(preview.get("report").get("owners")).isEmpty();
        assertThat(preview.get("commentary").isNull()).isTrue();
        assertThat(preview.get("report").get("executiveSummary")).hasSize(3);
        assertThat(jdbc.queryForObject("select count(*) from report_share_links where report_id = ?", Integer.class, id)).isZero();

        JsonNode defaults = read(mockMvc.perform(get("/api/reports/saved/" + id + "/preview")
                .header("Authorization", "Bearer " + token)).andExpect(status().isOk()));
        assertThat(defaults.get("report").get("goals")).hasSize(1);

        // Another participant cannot preview it.
        String other = register("briefing-other");
        mockMvc.perform(get("/api/reports/saved/" + id + "/preview").header("Authorization", "Bearer " + other))
                .andExpect(status().isNotFound());
    }

    @Test
    void fr50_16_thePdfStillDownloadsInBriefingOrder() throws Exception {
        String token = register("briefing-pdf");
        Branch plan = PlanFixture.branch(mockMvc, objectMapper, token);
        task(token, plan.stepId(), Map.of("title", "First"));
        MvcResult pdf = mockMvc.perform(get("/api/reports/management.pdf").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk()).andReturn();
        assertThat(new String(pdf.getResponse().getContentAsByteArray(), 0, 5, java.nio.charset.StandardCharsets.US_ASCII))
                .isEqualTo("%PDF-");
    }

    private long task(String token, long step, Map<String, Object> extra) throws Exception {
        Map<String, Object> body = new HashMap<>(Map.of("stepId", step, "title", "Task", "owner", "Me", "priority", "MEDIUM",
                "dueDate", TODAY.plusMonths(2).toString(), "status", "NOT_STARTED", "progressPercent", 0));
        body.putAll(extra);
        return PlanFixture.createdId(mockMvc, objectMapper, token, "/api/tasks", body);
    }

    private JsonNode created(ResultActions result) throws Exception {
        return read(result.andExpect(status().isCreated()));
    }

    private ResultActions send(MockHttpServletRequestBuilder request, String token, Object body) throws Exception {
        return mockMvc.perform(request.header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON).content(objectMapper.writeValueAsString(body)));
    }

    private JsonNode read(ResultActions result) throws Exception {
        return objectMapper.readTree(result.andReturn().getResponse().getContentAsString());
    }

    private String register(String prefix) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("fullName", "V50 Test",
                                "email", prefix + "-" + System.nanoTime() + "@example.com",
                                "password", "Steady-Harbor-Lamp-42"))))
                .andExpect(status().isCreated()).andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString()).get("token").asString();
    }
}
