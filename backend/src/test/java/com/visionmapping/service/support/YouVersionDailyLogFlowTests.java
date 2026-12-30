package com.visionmapping.service.support;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.visionmapping.support.FlowClient;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/** V140 (FR-140-08 to FR-140-13): the Daily Log with YouVersion switched on. */
@SpringBootTest(properties = "app.youversion.app-key=server-key-for-tests-0001")
@AutoConfigureMockMvc
@ActiveProfiles("test")
class YouVersionDailyLogFlowTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbc;

    @MockitoBean
    private YouVersionClient youVersion;

    @BeforeEach
    void on() {
        jdbc.update("update bible_settings set use_for_khmer = true, khmer_version_id = 85, app_key_encrypted = null");
    }

    @AfterEach
    void off() {
        jdbc.update("update bible_settings set use_for_khmer = false");
        jdbc.update("delete from proverbs_km_edition");
    }

    @Test
    void theChapterComesFromYouVersionWithItsNameAndNotice() throws Exception {
        when(youVersion.version(anyString(), anyInt()))
                .thenReturn(Optional.of(new YouVersionClient.Version("Name", "Notice")));
        when(youVersion.proverbs(anyString(), anyInt(), anyInt()))
                .thenReturn(Optional.of(List.of(new YouVersionPassage.Verse(1, 2, "ពាក្យ"))));

        JsonNode day = day("yv-on");

        assertThat(day.get("khmer").get("version").asString()).isEqualTo("Name");
        assertThat(day.get("khmer").get("notice").asString()).isEqualTo("Notice");
        assertThat(day.get("chapterText").get(1).get("textKm").asString()).isEqualTo("ពាក្យ");
        assertThat(day.get("chapterText").get(1).get("kmTo").asInt()).isEqualTo(2);
        assertThat(day.get("chapterText").get(2).has("textKm")).isFalse();
    }

    @Test
    void whenYouVersionCannotBeReadTheStoredTextShowsAndSaysSo() throws Exception {
        when(youVersion.version(anyString(), anyInt())).thenReturn(Optional.empty());
        jdbc.update("insert into proverbs_km_edition (id, version_name, notice) values (1, 'Stored', 'Its notice')");

        JsonNode day = day("yv-down");

        assertThat(day.get("khmer").get("version").asString()).isEqualTo("Stored");
        assertThat(day.get("khmer").get("notice").asString()).contains("could not be read", "Its notice");
    }

    private JsonNode day(String name) throws Exception {
        FlowClient client = new FlowClient(mockMvc, objectMapper);
        String token = client.register(name);
        return client.read(client.send(get("/api/daily-log").param("date", "2025-03-01"), token, null)
                .andExpect(status().isOk()));
    }
}
