package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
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
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/**
 * V51 (BRD 51.0.0): report series and their trend (FR-51-01, FR-51-04,
 * AC-51-01, AC-51-02), the Shared column (FR-51-03, AC-51-03), moving a
 * report between series (R-01), Replace with a suggestion (FR-51-11) and file
 * names in any language (FR-51-16, AC-51-11), through the API.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ReportSeriesFlowTests {

    private static final LocalDate TODAY = LocalDate.now();

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void ac51_01_02_reportsMadeFromEachOtherFormOneSeriesWithATrendOfItsFinalReports() throws Exception {
        String token = register("series");
        Branch plan = PlanFixture.branch(mockMvc, objectMapper, token);
        Map<String, Object> monthly = Map.of("dreamId", plan.dreamId(), "period", "CUSTOM",
                "from", TODAY.minusMonths(2).withDayOfMonth(1).toString(),
                "to", TODAY.minusMonths(2).withDayOfMonth(1).plusMonths(1).minusDays(1).toString());
        long first = created(send(post("/api/reports/saved"), token, monthly)).get("id").asLong();
        finalise(token, first);
        long second = created(send(post("/api/reports/saved/" + first + "/copy"), token, Map.of())).get("id").asLong();
        finalise(token, second);
        long third = created(send(post("/api/reports/saved/" + second + "/copy"), token, Map.of())).get("id").asLong();
        // Another report on the same scope, not made from the others, joins the same series.
        long fourth = created(send(post("/api/reports/saved"), token, Map.of("dreamId", plan.dreamId()))).get("id").asLong();
        // A report on everything starts its own series.
        long overall = created(send(post("/api/reports/saved"), token, Map.of())).get("id").asLong();

        JsonNode series = read(send(get("/api/reports/saved/series"), token, Map.of()).andExpect(status().isOk()));
        assertThat(series).hasSize(2);
        JsonNode dream = find(series, first);
        assertThat(dream.get("reports").asInt()).isEqualTo(4);
        assertThat(dream.get("finals").asInt()).isEqualTo(2);
        assertThat(dream.get("scopeKind").asString()).isEqualTo("DREAM");
        assertThat(dream.get("cadence").asString()).isEqualTo("MONTHLY");
        assertThat(dream.get("latest").get("id").asLong()).isEqualTo(fourth);
        assertThat(dream.get("latest").get("sharing").get("openLinks").asInt()).isZero();
        assertThat(find(series, overall).get("reports").asInt()).isEqualTo(1);
        assertThat(read(send(get("/api/reports/saved/" + third), token, Map.of())).get("seriesId").asLong()).isEqualTo(first);

        JsonNode trend = read(send(get("/api/reports/saved/series/" + first + "/trend"), token, Map.of()).andExpect(status().isOk()));
        assertThat(trend.get("scopeKind").asString()).isEqualTo("DREAM");
        JsonNode points = trend.get("points");
        // Final reports only, in period order (Q-51-3).
        assertThat(points).hasSize(2);
        assertThat(points.get(0).get("reportId").asLong()).isEqualTo(first);
        assertThat(points.get(1).get("reportId").asLong()).isEqualTo(second);
        assertThat(points.get(0).get("verified").asBoolean()).isTrue();
        assertThat(points.get(0).has("overallProgress")).isTrue();
        long goals = points.get(0).get("onTrack").asLong() + points.get(0).get("atRisk").asLong() + points.get(0).get("offTrack").asLong()
                + points.get(0).get("done").asLong();
        assertThat(goals).isEqualTo(1);
        // An archived final report leaves the trend; the series keeps it when archived ones are shown.
        send(patch("/api/reports/saved/" + first + "/archive"), token, Map.of()).andExpect(status().isOk());
        assertThat(read(send(get("/api/reports/saved/series/" + first + "/trend"), token, Map.of())).get("points")).hasSize(1);
        assertThat(find(read(send(get("/api/reports/saved/series?includeArchived=true"), token, Map.of())), first).get("reports").asInt())
                .isEqualTo(4);

        // NFR-51-05: another user's series answers 404, as does an unknown one.
        String stranger = register("series-stranger");
        send(get("/api/reports/saved/series/" + first + "/trend"), stranger, Map.of()).andExpect(status().isNotFound());
        assertThat(read(send(get("/api/reports/saved/series"), stranger, Map.of()))).isEmpty();
    }

    @Test
    void r01_aReportMovesToANewSeriesAndBackAndTheRestKeepTheirSeries() throws Exception {
        String token = register("series-move");
        Branch plan = PlanFixture.branch(mockMvc, objectMapper, token);
        long first = created(send(post("/api/reports/saved"), token, Map.of("dreamId", plan.dreamId()))).get("id").asLong();
        long second = created(send(post("/api/reports/saved"), token, Map.of("dreamId", plan.dreamId()))).get("id").asLong();
        long third = created(send(post("/api/reports/saved"), token, Map.of("dreamId", plan.dreamId()))).get("id").asLong();
        long other = created(send(post("/api/reports/saved"), token, Map.of())).get("id").asLong();

        // The report that names the series leaves it: the rest take their earliest report's id.
        Map<String, Object> newSeries = new HashMap<>();
        newSeries.put("seriesId", null);
        JsonNode moved = read(send(put("/api/reports/saved/" + first + "/series"), token, newSeries).andExpect(status().isOk()));
        assertThat(moved.get("seriesId").asLong()).isEqualTo(first);
        assertThat(seriesOf(token, second)).isEqualTo(second);
        assertThat(seriesOf(token, third)).isEqualTo(second);
        assertThat(read(send(get("/api/reports/saved/series"), token, Map.of()))).hasSize(3);

        // Back again; moving to the series it is in changes nothing.
        send(put("/api/reports/saved/" + first + "/series"), token, Map.of("seriesId", second)).andExpect(status().isOk());
        send(put("/api/reports/saved/" + first + "/series"), token, Map.of("seriesId", second)).andExpect(status().isOk());
        assertThat(seriesOf(token, first)).isEqualTo(second);
        // Only to a series on the same scope, and only the participant's own.
        send(put("/api/reports/saved/" + first + "/series"), token, Map.of("seriesId", other)).andExpect(status().isBadRequest());
        send(put("/api/reports/saved/" + first + "/series"), token, Map.of("seriesId", 999_999)).andExpect(status().isBadRequest());

        // A draft's new scope puts it in that scope's series; deleting the report naming a series leaves the rest together.
        send(put("/api/reports/saved/" + second), token, Map.of()).andExpect(status().isOk());
        assertThat(seriesOf(token, second)).isEqualTo(other);
        assertThat(seriesOf(token, first)).isEqualTo(first);
        assertThat(seriesOf(token, third)).isEqualTo(first);
        send(delete("/api/reports/saved/" + first), token, Map.of()).andExpect(status().isNoContent());
        assertThat(seriesOf(token, third)).isEqualTo(third);
    }

    @Test
    void ac51_03_theSharedColumnCountsOpenLinksAndTheirViews() throws Exception {
        String token = register("series-shared");
        Branch plan = PlanFixture.branch(mockMvc, objectMapper, token);
        long id = created(send(post("/api/reports/saved"), token, Map.of("dreamId", plan.dreamId()))).get("id").asLong();
        finalise(token, id);
        JsonNode link = created(send(post("/api/reports/saved/" + id + "/shares"), token, Map.of("expiresInDays", 30)));
        for (int view = 0; view < 3; view++) {
            mockMvc.perform(get("/api/public/reports/" + link.get("token").asString())).andExpect(status().isOk());
        }
        JsonNode stopped = created(send(post("/api/reports/saved/" + id + "/shares"), token, Map.of("expiresInDays", 7)));
        send(patch("/api/reports/saved/" + id + "/shares/" + stopped.get("id").asLong() + "/revoke"), token, Map.of()).andExpect(status().isOk());

        JsonNode sharing = read(send(get("/api/reports/saved"), token, Map.of())).get("content").get(0).get("sharing");
        assertThat(sharing.get("openLinks").asInt()).isEqualTo(1);
        assertThat(sharing.get("views").asInt()).isEqualTo(3);
        assertThat(sharing.get("coach").asBoolean()).isFalse();
        assertThat(read(send(get("/api/reports/saved/" + id), token, Map.of())).get("sharing").get("views").asInt()).isEqualTo(3);
    }

    @Test
    void fr51_11_fr51_16_replaceWithASuggestionAndAKhmerFileName() throws Exception {
        String token = register("series-files");
        Branch plan = PlanFixture.branch(mockMvc, objectMapper, token);
        long id = created(send(post("/api/reports/saved"), token, Map.of("dreamId", plan.dreamId(), "name", "របាយការណ៍ ខែធ្នូ")))
                .get("id").asLong();
        send(put("/api/reports/saved/" + id + "/commentary"), token, Map.of("nextFocus", "My own focus", "nothingNeeded", false))
                .andExpect(status().isOk());
        JsonNode empty = read(send(post("/api/reports/saved/" + id + "/commentary-draft"), token, Map.of()).andExpect(status().isOk()));
        assertThat(empty.get("nextFocus").isNull()).as("a written section gets no suggestion by default").isTrue();
        JsonNode every = read(send(post("/api/reports/saved/" + id + "/commentary-draft?every=true"), token, Map.of())
                .andExpect(status().isOk()));
        // Every section is answered; null when there is nothing to suggest (Jackson 2 read that null as the text "null").
        assertThat(every.has("nextFocus")).isTrue();

        mockMvc.perform(get("/api/reports/saved/" + id + ".pdf").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Disposition", org.hamcrest.Matchers.containsString(
                        "filename*=UTF-8''%E1%9E%9A")))
                .andExpect(header().string("Content-Disposition", org.hamcrest.Matchers.containsString("_" + TODAY + ".pdf")));
    }

    private long seriesOf(String token, long id) throws Exception {
        return read(send(get("/api/reports/saved/" + id), token, Map.of()).andExpect(status().isOk())).get("seriesId").asLong();
    }

    private static JsonNode find(JsonNode series, long seriesId) {
        for (JsonNode entry : series) {
            if (entry.get("seriesId").asLong() == seriesId) {
                return entry;
            }
        }
        throw new AssertionError("No series " + seriesId + " in " + series);
    }

    private void finalise(String token, long id) throws Exception {
        send(post("/api/reports/saved/" + id + "/finalize"), token, Map.of()).andExpect(status().isOk());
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
                        .content(objectMapper.writeValueAsString(Map.of("fullName", "V51 Test",
                                "email", prefix + "-" + System.nanoTime() + "@example.com",
                                "password", "Steady-Harbor-Lamp-42"))))
                .andExpect(status().isCreated()).andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString()).get("token").asString();
    }
}
