package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.visionmapping.service.support.YouVersionKeyChecker;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.ObjectMapper;

/** V140 (BRD 140, section 6.1): the admin's YouVersion app key. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class BibleSettingsFlowTests {

    private static final String KEY = "yv-test-app-key-0000000000wxyz";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @MockitoBean
    private YouVersionKeyChecker keyChecker;

    @BeforeEach
    void reset() {
        jdbcTemplate.update("update bible_settings set khmer_version_id = 85, app_key_encrypted = null, "
                + "app_key_last4 = null, last_test_at = null, last_test_ok = null, last_test_message = null, use_for_khmer = false");
    }

    @Test
    void theSwitchNeedsAPassedTestAndGoesOffWithAnotherVersionOrNoKey() throws Exception {
        String admin = admin();
        Map<String, Object> on = Map.of("khmerVersionId", 85, "useForKhmer", true);
        send(put("/api/admin/bible-settings"), admin, on).andExpect(status().isBadRequest());
        send(put("/api/admin/bible-settings/app-key"), admin, Map.of("appKey", KEY)).andExpect(status().isOk());
        when(keyChecker.check(anyString(), anyInt())).thenReturn(new YouVersionKeyChecker.Result(true, "Connected."));
        mockMvc.perform(post("/api/admin/bible-settings/test").header("Authorization", "Bearer " + admin));
        send(put("/api/admin/bible-settings"), admin, on).andExpect(jsonPath("$.useForKhmer").value(true));
        send(put("/api/admin/bible-settings"), admin, Map.of("khmerVersionId", 1))
                .andExpect(jsonPath("$.useForKhmer").value(false));

        jdbcTemplate.update("update bible_settings set use_for_khmer = true");
        mockMvc.perform(delete("/api/admin/bible-settings/app-key").header("Authorization", "Bearer " + admin))
                .andExpect(jsonPath("$.useForKhmer").value(false));
    }

    @Test
    void onlyAnAdminSeesOrChangesTheSettings() throws Exception {
        String user = register("user");
        mockMvc.perform(get("/api/admin/bible-settings").header("Authorization", "Bearer " + user))
                .andExpect(status().isForbidden());
        send(put("/api/admin/bible-settings/app-key"), user, Map.of("appKey", KEY)).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/admin/bible-settings")).andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/admin/bible-settings").header("Authorization", "Bearer " + admin()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.keySource").value("NONE"))
                .andExpect(jsonPath("$.khmerVersionId").value(85));
    }

    @Test
    void aSavedKeyIsEncryptedNeverReturnedReplacedAndRemoved() throws Exception {
        String admin = admin();
        send(put("/api/admin/bible-settings/app-key"), admin, Map.of("appKey", "has a space in the middle 1234"))
                .andExpect(status().isBadRequest());

        String body = send(put("/api/admin/bible-settings/app-key"), admin, Map.of("appKey", "  " + KEY + " "))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.keySource").value("DATABASE"))
                .andExpect(jsonPath("$.keyReadable").value(true))
                .andExpect(jsonPath("$.keyLast4").value("wxyz"))
                .andReturn().getResponse().getContentAsString();
        assertThat(body).doesNotContain(KEY);
        assertThat(jdbcTemplate.queryForObject("select app_key_encrypted from bible_settings", String.class))
                .startsWith("v1:").doesNotContain(KEY);

        send(put("/api/admin/bible-settings/app-key"), admin, Map.of("appKey", KEY + "-new9"))
                .andExpect(jsonPath("$.keyLast4").value("new9"));
        mockMvc.perform(delete("/api/admin/bible-settings/app-key").header("Authorization", "Bearer " + admin))
                .andExpect(jsonPath("$.keySource").value("NONE"));
    }

    @Test
    void theTestUsesTheSavedKeyAndVersionAndAChangeForgetsIt() throws Exception {
        String admin = admin();
        mockMvc.perform(post("/api/admin/bible-settings/test").header("Authorization", "Bearer " + admin))
                .andExpect(jsonPath("$.lastTestOk").value(false))
                .andExpect(jsonPath("$.lastTestMessage").value("There is no app key to test."));

        send(put("/api/admin/bible-settings/app-key"), admin, Map.of("appKey", KEY)).andExpect(status().isOk());
        when(keyChecker.check(anyString(), anyInt())).thenReturn(new YouVersionKeyChecker.Result(true, "Connected."));
        mockMvc.perform(post("/api/admin/bible-settings/test").header("Authorization", "Bearer " + admin))
                .andExpect(jsonPath("$.lastTestOk").value(true));
        verify(keyChecker).check(eq(KEY), eq(85));

        send(put("/api/admin/bible-settings"), admin, Map.of("khmerVersionId", 0)).andExpect(status().isBadRequest());
        send(put("/api/admin/bible-settings"), admin, Map.of("khmerVersionId", 1))
                .andExpect(jsonPath("$.khmerVersionId").value(1))
                .andExpect(jsonPath("$.lastTestOk").doesNotExist());
    }

    @Test
    void aKeySealedWithAnotherEncryptionKeyIsReportedUnreadable() throws Exception {
        jdbcTemplate.update("update bible_settings set app_key_encrypted = 'v1:AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA', "
                + "app_key_last4 = 'abcd'");
        mockMvc.perform(get("/api/admin/bible-settings").header("Authorization", "Bearer " + admin()))
                .andExpect(jsonPath("$.keySource").value("DATABASE"))
                .andExpect(jsonPath("$.keyReadable").value(false));
    }

    private String admin() throws Exception {
        String email = "admin-" + System.nanoTime() + "@example.com";
        String token = register(email);
        jdbcTemplate.update("update app_users set role = 'ADMIN' where email = ?", email);
        return token;
    }

    private String register(String prefix) throws Exception {
        String email = prefix.contains("@") ? prefix : prefix + "-" + System.nanoTime() + "@example.com";
        String content = mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("fullName", "AI Admin", "email", email, "password", "Steady-Harbor-Lamp-42"))))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(content).get("token").asString();
    }

    private ResultActions send(MockHttpServletRequestBuilder request, String token, Object body) throws Exception {
        return mockMvc.perform(request.header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(body)));
    }
}
