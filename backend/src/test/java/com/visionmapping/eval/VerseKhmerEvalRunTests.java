package com.visionmapping.eval;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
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

/**
 * V136 (BO-136-2, phase 1): translates 50 verses of Proverbs for a Khmer reviewer. It calls the Claude API and costs
 * money, so it runs only when VERSE_EVAL_ANTHROPIC_KEY is set:
 *
 *   VERSE_EVAL_ANTHROPIC_KEY=sk-ant-... [VERSE_EVAL_MODEL=claude-sonnet-5-5] mvn test -Dtest=VerseKhmerEvalRunTests
 *
 * It writes target/verse-khmer-eval.csv. The reviewer marks each row; the release target is 45 of 50 with no change of
 * meaning. The last line has the tokens used.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@EnabledIfEnvironmentVariable(named = "VERSE_EVAL_ANTHROPIC_KEY", matches = "sk-ant-.+")
class VerseKhmerEvalRunTests {

    private static final String VERSES = "1:7 1:8 2:6 3:1 3:5 3:6 3:9 3:11 3:27 4:7 4:23 6:6 8:11 9:10 10:4 10:12 11:2 11:14 11:25 "
            + "12:1 12:18 12:25 13:3 13:11 13:20 14:23 14:29 15:1 15:22 16:3 16:9 16:18 16:32 17:17 17:22 18:10 18:21 19:11 "
            + "19:21 20:18 21:5 22:1 22:6 22:29 24:16 25:28 27:1 27:17 28:13 29:18";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Test
    void writesTheFiftyTranslationsForReview() throws Exception {
        String model = System.getenv().getOrDefault("VERSE_EVAL_MODEL", "claude-opus-5-5");
        String admin = register("verse-eval-admin-" + System.nanoTime() + "@example.com");
        jdbcTemplate.update("update app_users set role = 'ADMIN' where email like 'verse-eval-admin-%'");
        jdbcTemplate.update("update ai_settings set daily_message_limit = 500, pages_off = ''");
        send(put("/api/admin/ai-settings/api-key"), admin, Map.of("apiKey", System.getenv("VERSE_EVAL_ANTHROPIC_KEY"))).andExpect(status().isOk());
        send(put("/api/admin/ai-settings"), admin, Map.of("enabled", true, "model", model, "monthlyBudgetUsd", 1000)).andExpect(status().isOk());
        String user = register("verse-eval-" + System.nanoTime() + "@example.com");
        send(put("/api/ai/consent"), user, Map.of("consent", true)).andExpect(status().isOk());

        List<String> rows = new ArrayList<>(List.of("Reference,English (WEB),Khmer (AI draft),Meaning unchanged? (yes/no),Comment"));
        for (String place : VERSES.split(" ")) {
            int chapter = Integer.parseInt(place.substring(0, place.indexOf(':')));
            int number = Integer.parseInt(place.substring(place.indexOf(':') + 1));
            JsonNode verse = read(send(post("/api/verses"), user, Map.of("reference", "Proverbs " + place, "ownWords", "ពាក្យខ្ញុំ",
                    "chapter", chapter, "verseNumber", number)).andExpect(status().isCreated()));
            JsonNode draft = read(send(post("/api/ai/verses/" + verse.get("id").asLong() + "/khmer"), user,
                    Map.of("action", "TRANSLATE")).andExpect(status().isOk()));
            rows.add(String.join(",", quoted("Proverbs " + place), quoted(verse.get("verseText").asString()),
                    quoted(draft.get("verseText").asString("")), "", ""));
        }
        assertThat(rows).hasSize(51);
        Map<String, Object> tokens = jdbcTemplate.queryForMap("select sum(input_tokens) as input, sum(output_tokens) as output "
                + "from ai_usage_logs where feature = 'VERSE_TRANSLATE'");
        rows.add(quoted("Model " + model + ", input tokens " + tokens.get("input") + ", output tokens " + tokens.get("output")));
        // The mark at the start lets a spreadsheet read the Khmer.
        Files.writeString(Path.of("target", "verse-khmer-eval.csv"), "\uFEFF" + String.join("\n", rows) + "\n", StandardCharsets.UTF_8);
    }

    private static String quoted(String text) {
        return '"' + text.replace("\"", "\"\"") + '"';
    }

    private String register(String email) throws Exception {
        return read(mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("fullName", "Verse Tester", "email", email, "password", "Steady-Harbor-Lamp-42"))))
                .andExpect(status().isCreated())).get("token").asString();
    }

    private ResultActions send(MockHttpServletRequestBuilder request, String token, Object body) throws Exception {
        return mockMvc.perform(request.header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(body)));
    }

    private JsonNode read(ResultActions result) throws Exception {
        return objectMapper.readTree(result.andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8));
    }
}
