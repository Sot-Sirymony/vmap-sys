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
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.visionmapping.entity.SituationFileContent;
import com.visionmapping.repository.SituationFileContentRepository;
import com.visionmapping.service.AiTestSettings;
import com.visionmapping.service.SituationFileService;
import com.visionmapping.service.ai.AiDrafts;
import com.visionmapping.service.ai.AiDrafts.SituationFactDraft;
import com.visionmapping.service.ai.ClaudeClient;
import com.visionmapping.service.support.SecretCipher;
import com.visionmapping.service.support.SecretResealJob;
import com.visionmapping.support.FlowClient;
import com.visionmapping.support.ResumeFiles;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/** V134 phase 2 (FR-134-09 to 15, NFR-134-01 to 07): the kept files, and AI reading them. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class SituationFileFlowTests {

    private static final String FILES = "/api/current-situation/files";

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private ObjectMapper objectMapper;
    @Autowired
    private JdbcTemplate jdbc;
    @Autowired
    private SituationFileContentRepository contents;
    @Autowired
    private SecretCipher cipher;
    @Autowired
    private SecretResealJob resealJob;
    @Value("${app.security.jwt-secret}")
    private String jwtSecret;
    @MockitoBean
    private ClaudeClient claudeClient;

    private FlowClient client;
    private String token;

    @BeforeEach
    void register() throws Exception {
        reset(claudeClient);
        client = new FlowClient(mockMvc, objectMapper);
        token = client.register("files");
    }

    @Test
    void theSameFileComesBackAndOneEarlierVersionIsKept() throws Exception {
        byte[] first = ResumeFiles.word("First");
        byte[] second = ResumeFiles.pdf(1, "Second");
        long firstId = client.read(upload(token, "RESUME", "../../My résumé <1>.docx", first).andExpect(status().isOk())).get(0).get("id").asLong();
        upload(token, "COVER_LETTER", "letter.docx", ResumeFiles.word("Dear")).andExpect(status().isOk());

        client.send(get(FILES + "/" + firstId + "/content"), token, null).andExpect(status().isOk()).andExpect(content().bytes(first))
                .andExpect(header().string("Content-Disposition", containsString("attachment")))
                .andExpect(header().string("X-Content-Type-Options", "nosniff"));

        JsonNode files = client.read(upload(token, "RESUME", "new.pdf", second).andExpect(status().isOk()));
        assertThat(files.valueStream().map(file -> file.get("fileName").asString() + ' ' + file.get("latest").asBoolean()).toList())
                .containsExactly("new.pdf true", "My résumé 1.docx false", "letter.docx true");
        assertThat(files.get(0).has("contentBase64")).isFalse();

        // The third one lets the first go for good.
        upload(token, "RESUME", "third.docx", ResumeFiles.word("Third")).andExpect(jsonPath("$.length()").value(3));
        client.send(get(FILES + "/" + firstId + "/content"), token, null).andExpect(status().isNotFound());
        assertThat(contents.findById(firstId)).isEmpty();
    }

    @Test
    void theDatabaseHoldsNoReadableFileAndOnlyTheOwnerReachesIt() throws Exception {
        byte[] file = ResumeFiles.word("Secret words");
        long id = client.read(upload(token, "RESUME", "cv.docx", file)).get(0).get("id").asLong();
        byte[] sealed = contents.findById(id).orElseThrow().getSealed();
        assertThat(new String(sealed, StandardCharsets.ISO_8859_1)).doesNotContain("word/document.xml");
        assertThat(cipher.decryptBytes(sealed)).hasValueSatisfying(plain -> assertThat(plain).isEqualTo(file));

        String other = client.register("other");
        client.send(get(FILES + "/" + id + "/content"), other, null).andExpect(status().isNotFound());
        client.send(get(FILES + "/" + id + "/text"), other, null).andExpect(status().isNotFound());
        client.send(delete(FILES + "/" + id), other, null).andExpect(status().isNotFound());

        client.send(delete(FILES + "/" + id), token, null).andExpect(status().isNoContent());
        client.send(get(FILES + "/" + id + "/content"), token, null).andExpect(status().isNotFound());
        assertThat(contents.findById(id)).isEmpty();
    }

    @Test
    void aNewKeyIsWrittenToTheDatabaseAtStartUp() throws Exception {
        byte[] file = ResumeFiles.word("Before the new key");
        long id = client.read(upload(token, "RESUME", "cv.docx", file)).get(0).get("id").asLong();
        // Sealed with the key from before V10, which the app still opens and must seal again. A key of its own is not
        // set in the tests, so the same job runs with one here.
        SecretCipher old = new SecretCipher("the-old-key", jwtSecret);
        contents.save(new SituationFileContent(id, old.encryptBytes(file)));
        SecretCipher rotated = new SecretCipher("the-new-key", "the-old-key", jwtSecret);
        org.springframework.test.util.ReflectionTestUtils.setField(resealJob, "cipher", rotated);
        try {
            resealJob.onStartup();
        } finally {
            org.springframework.test.util.ReflectionTestUtils.setField(resealJob, "cipher", cipher);
        }
        SecretCipher after = new SecretCipher("the-new-key", jwtSecret);
        assertThat(after.decryptBytes(contents.findById(id).orElseThrow().getSealed()))
                .hasValueSatisfying(plain -> assertThat(plain).isEqualTo(file));
    }

    @Test
    void refusedFilesSayWhyAndTheEleventhInAnHourWaits() throws Exception {
        upload(token, "RESUME", "cv.exe", new byte[] {1}).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(containsString("Choose a Word file")));
        for (int count = 0; count < 9; count++) {
            upload(token, "RESUME", "cv.pdf", new byte[] {1}).andExpect(status().isBadRequest());
        }
        upload(token, "RESUME", "cv.docx", ResumeFiles.word("Late")).andExpect(status().isTooManyRequests());
    }

    @Test
    void theTextIsShownWithoutContactDetailsBeforeItIsSent() throws Exception {
        long word = client.read(upload(token, "RESUME", "cv.docx", ResumeFiles.word("Sok Dara", "dara@example.com", "Data officer")))
                .get(0).get("id").asLong();
        client.send(get(FILES + "/" + word + "/text"), token, null).andExpect(status().isOk())
                .andExpect(jsonPath("$.text").value("Sok Dara\n[…]\nData officer")).andExpect(jsonPath("$.shortened").value(false));
        long pdf = client.read(upload(token, "RESUME", "cv.pdf", ResumeFiles.pdf(1, "Data officer"))).get(0).get("id").asLong();
        client.send(get(FILES + "/" + pdf + "/text"), token, null).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(containsString("paste it here")));
        client.send(post(FILES + "/pasted-text"), token, Map.of("text", "Call 012 345 678")).andExpect(jsonPath("$.text").value("Call […]"));
        verifyNoInteractions(claudeClient);
    }

    @Test
    void aiProposesOnlyFactsWhoseWordsAreInTheText() throws Exception {
        AiTestSettings.turnOn(jdbc, cipher);
        Map<String, Object> resume = Map.of("kind", "RESUME", "text", "Data officer at the health office since 2021. Mail: dara@example.com. Clerk 2019-2020. Excel.");
        // No consent yet.
        client.send(post("/api/ai/current-situation/read"), token, resume).andExpect(status().isBadRequest());
        client.send(put("/api/ai/consent"), token, Map.of("consent", true)).andExpect(status().isOk());
        client.send(put("/api/current-situation/parts/SKILLS"), token, Map.of("entries", List.of(Map.of("kind", "SKILL", "title", "Excel"))));
        answer(fact("CURRENT_ROLE", "Data officer", "2021", "Data officer at the health office since 2021"),
                fact("EARLIER_ROLE", "Clerk", "2019-13", "Clerk 2019-2020"),
                fact("SKILL", "Leadership", null, "Led a team of ten"),
                fact("SKILL", "Excel", null, "Excel"),
                fact("RELIGION", "x", null, "Excel"));

        JsonNode facts = client.read(client.send(post("/api/ai/current-situation/read"), token, resume).andExpect(status().isOk())).get("facts");

        assertThat(facts.valueStream().map(fact -> fact.get("title").asString()).toList()).containsExactly("Data officer", "Clerk");
        assertThat(facts.get(0).get("startDate").asString()).isEqualTo("2021-01-01");
        assertThat(facts.get(1).get("startDate").isNull()).isTrue();
        ArgumentCaptor<String> system = ArgumentCaptor.forClass(String.class);
        verify(claudeClient).structured(anyString(), anyString(), system.capture(), anyString(), eq(AiDrafts.SituationFactsDraft.class));
        assertThat(system.getValue()).contains("Clerk 2019-2020").doesNotContain("dara@example.com");
        // FR-134-14: a proposal is not saved.
        client.send(get("/api/current-situation"), token, null).andExpect(jsonPath("$.roleTitle").doesNotExist())
                .andExpect(jsonPath("$.entries.length()").value(1));

        // FR-134-09: a cover letter is no proof of a skill.
        answer(fact("SKILL", "Excel tables", null, "Excel"), fact("BACKGROUND", "Wants to help hospitals", null, "I want to help hospitals"));
        JsonNode letter = client.read(client.send(post("/api/ai/current-situation/read"), token,
                Map.of("kind", "COVER_LETTER", "text", "I want to help hospitals. Excel."))).get("facts");
        assertThat(letter.valueStream().map(fact -> fact.get("kind").asString()).toList()).containsExactly("BACKGROUND");
    }

    @Test
    void aFileNameIsNeverAPath() {
        assertThat(safe("C:\\cv\\..\\me.pdf")).isEqualTo("me.pdf");
        assertThat(safe("ប្រវត្តិរូប.pdf")).isEqualTo("ប្រវត្តិរូប.pdf");
        assertThat(safe("\"<>.pdf")).isEqualTo("document.pdf");
        assertThat(safe("a".repeat(400) + ".pdf")).hasSize(154);
    }

    private static String safe(String name) {
        return org.springframework.test.util.ReflectionTestUtils.invokeMethod(SituationFileService.class, "safeName", name,
                com.visionmapping.entity.enums.SituationFileType.PDF);
    }

    private void answer(SituationFactDraft... facts) {
        when(claudeClient.structured(anyString(), anyString(), anyString(), anyString(), eq(AiDrafts.SituationFactsDraft.class)))
                .thenReturn(new ClaudeClient.Structured<>(new AiDrafts.SituationFactsDraft(List.of(facts)), "test-model", 10, 10, false));
    }

    private static SituationFactDraft fact(String kind, String title, String start, String evidence) {
        return new SituationFactDraft(kind, title, null, null, start, null, evidence);
    }

    private ResultActions upload(String owner, String kind, String name, byte[] content) throws Exception {
        return mockMvc.perform(multipart(FILES).file(new MockMultipartFile("file", name, "application/octet-stream", content))
                .param("kind", kind).header("Authorization", "Bearer " + owner));
    }
}
