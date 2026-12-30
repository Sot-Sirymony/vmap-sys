package com.visionmapping.service.support;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.visionmapping.service.DailyLogService;
import com.visionmapping.support.FlowClient;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.support.TransactionTemplate;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/**
 * V137 (BRD 137): the Khmer Proverbs from a private file. The Khmer here are made-up test sentences, never
 * scripture.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class KhmerProverbsFlowTests {

    private static final String HEADER = "\uFEFF# version: ការបោះពុម្ពសាកល្បង\n# notice: សេចក្តីជូនដំណឹងសាកល្បង\n";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private TransactionTemplate transaction;

    @Autowired
    private KhmerProverbsLoader loader;

    @Autowired
    private DailyLogService dailyLog;

    @Autowired
    private UserDetailsService users;

    @TempDir
    private Path folder;

    @AfterEach
    void forgetTheTestText() {
        jdbc.update("delete from proverbs_verses_km");
        jdbc.update("delete from proverbs_km_edition");
    }

    @Test
    void withoutAFileTheDayIsEnglishOnly() throws Exception {
        FlowClient client = new FlowClient(mockMvc, objectMapper);
        String token = client.register("km-none");

        JsonNode day = client.read(client.send(get("/api/daily-log"), token, null).andExpect(status().isOk()));

        assertThat(day.has("khmer")).isFalse();
        assertThat(day.get("chapterText").get(0).has("textKm")).isFalse();
    }

    @Test
    void theDayCarriesKhmerForTheChapterTheExtraReadingAndTheSavedVerse() throws Exception {
        assertThat(loader.load(file(HEADER + "# a comment\n\n28\t1\tសាកល្បងមួយ\n28\t2-3\tសាកល្បងពីរ\n29\t1\tសាកល្បងបី\n")))
                .isEqualTo(4);
        FlowClient client = new FlowClient(mockMvc, objectMapper);
        String token = client.register("km-day");
        client.send(put("/api/daily-log/time-zone"), token, Map.of("timeZone", "UTC")).andExpect(status().isOk());
        client.send(post("/api/verses"), token, Map.of("reference", "Proverbs 28:3", "ownWords", "My words",
                "ofTheDay", true, "verseDate", "2025-02-28", "chapter", 28, "verseNumber", 3))
                .andExpect(status().isCreated());

        JsonNode day = client.read(client.send(get("/api/daily-log").param("date", "2025-02-28"), token, null)
                .andExpect(status().isOk()));

        assertThat(day.get("khmer").get("version").asString()).isEqualTo("ការបោះពុម្ពសាកល្បង");
        assertThat(day.get("khmer").get("notice").asString()).isEqualTo("សេចក្តីជូនដំណឹងសាកល្បង");
        JsonNode lines = day.get("chapterText");
        assertThat(lines.get(0).get("textKm").asString()).isEqualTo("សាកល្បងមួយ");
        // FR-137-10: verses the Khmer version joins carry the same words and the whole range.
        assertThat(lines.get(2).get("textKm").asString()).isEqualTo("សាកល្បងពីរ");
        assertThat(lines.get(2).get("kmFrom").asInt()).isEqualTo(2);
        assertThat(lines.get(2).get("kmTo").asInt()).isEqualTo(3);
        // FR-137-09: a verse without Khmer keeps its English and gets no Khmer field.
        assertThat(lines.get(3).has("textKm")).isFalse();
        assertThat(lines.get(3).get("text").asString()).isNotBlank();
        assertThat(day.get("extraReading").get(0).get("lines").get(0).get("textKm").asString()).isEqualTo("សាកល្បងបី");
        assertThat(day.get("khmer").get("verseOfDay").get("textKm").asString()).isEqualTo("សាកល្បងពីរ");
        // FR-137-07: what was saved is not translated.
        assertThat(day.get("verseOfDay").get("reference").asString()).isEqualTo("Proverbs 28:3");
        assertThat(day.get("verseOfDay").get("ownWords").asString()).isEqualTo("My words");
    }

    /** Today shows no chapter, so it asks without the Khmer text and downloads less. */
    @Test
    void aPageCanAskForTheDayWithoutTheKhmerText() throws Exception {
        loader.load(file(HEADER + "1\t1\tសាកល្បង\n"));
        FlowClient client = new FlowClient(mockMvc, objectMapper);
        String token = client.register("km-without");

        JsonNode day = client.read(client.send(get("/api/daily-log").param("date", "2025-03-01").param("khmer", "false"),
                token, null).andExpect(status().isOk()));

        assertThat(day.has("khmer")).isFalse();
        assertThat(day.get("chapterText").get(0).has("textKm")).isFalse();
    }

    @Test
    void theSharedDayThatTheConnectedAppReadsStaysEnglish() throws Exception {
        loader.load(file(HEADER + "1\t1\tសាកល្បង\n"));
        FlowClient client = new FlowClient(mockMvc, objectMapper);
        String email = "km-shared-" + System.nanoTime() + "@example.com";
        client.register("km-shared", email);
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(users.loadUserByUsername(email), null, List.of()));
        try {
            var day = dailyLog.day(null);
            assertThat(day.khmer()).isNull();
            assertThat(day.chapterText()).allSatisfy(line -> assertThat(line.textKm()).isNull());
        } finally {
            SecurityContextHolder.clearContext();
        }
    }

    @Test
    void aFileWithAMistakeChangesNothing() throws Exception {
        loader.load(file(HEADER + "1\t1\tសាកល្បង\n"));

        for (String wrong : List.of(HEADER + "1 1 no tabs\n", HEADER + "32\t1\tx\n", HEADER + "1\t999\tx\n",
                HEADER + "1\t3-2\tx\n", HEADER + "1\t1-2\tx\n1\t2\ty\n", HEADER, "1\t1\tx\n",
                HEADER + "1\t1\t" + "x".repeat(4001) + "\n")) {
            Path path = file(wrong);
            assertThatThrownBy(() -> loader.load(path)).isInstanceOf(IllegalArgumentException.class);
        }
        assertThat(jdbc.queryForObject("select count(*) from proverbs_verses_km", Integer.class)).isEqualTo(1);
    }

    @Test
    void atStartTheConfiguredFileIsLoadedAndAMissingOneDoesNotStopTheApp() throws Exception {
        Path path = file(HEADER + "1\t1\tសាកល្បង\n");

        new KhmerProverbsLoader(jdbc, transaction, "", false).run(new DefaultApplicationArguments());
        new KhmerProverbsLoader(jdbc, transaction, folder.resolve("absent.tsv").toString(), true)
                .run(new DefaultApplicationArguments());
        assertThat(jdbc.queryForObject("select count(*) from proverbs_verses_km", Integer.class)).isZero();

        new KhmerProverbsLoader(jdbc, transaction, path.toString(), true).run(new DefaultApplicationArguments());
        assertThat(jdbc.queryForObject("select count(*) from proverbs_verses_km", Integer.class)).isEqualTo(1);
    }

    @Test
    void withoutAPrivateFileTheAppsOwnTranslationIsLoadedAndSaysWhatItIs() {
        new KhmerProverbsLoader(jdbc, transaction, "", true).run(new DefaultApplicationArguments());

        // Every verse of the English text has its Khmer, so Khmer shows on every day of the month.
        assertThat(jdbc.queryForObject("select count(*) from proverbs_verses_km", Integer.class)).isEqualTo(915);
        assertThat(jdbc.queryForObject("""
                select count(*) from proverbs_verses e
                where not exists (select 1 from proverbs_verses_km k where k.chapter = e.chapter and k.verse = e.verse)
                """, Integer.class)).isZero();
        assertThat(jdbc.queryForObject("select notice from proverbs_km_edition", String.class))
                .contains("not a Bible version", "not yet checked");
    }

    private Path file(String content) throws IOException {
        return Files.writeString(Files.createTempFile(folder, "km", ".tsv"), content, StandardCharsets.UTF_8);
    }
}
