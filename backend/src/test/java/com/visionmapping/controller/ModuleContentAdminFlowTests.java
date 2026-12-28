package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.AfterEach;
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

/** V8 Phase 4: Khmer module text, admin-only editing, reordering, and Khmer in the PDF. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ModuleContentAdminFlowTests {

    private static final List<Integer> JOURNEY = List.of(4, 1, 2, 3, 5, 6, 14, 15, 7, 8, 9, 10, 11, 12, 13);
    private static final String MODULE_SEVEN = "/api/admin/modules/7/content/km";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    private String savedTitle;
    private Map<String, Object> savedText;

    /** Other test classes share this database, so anything changed here is put back. */
    @AfterEach
    void restoreModules() {
        jdbcTemplate.update("UPDATE learning_modules SET position = position + 1000");
        for (int index = 0; index < JOURNEY.size(); index++) {
            jdbcTemplate.update("UPDATE learning_modules SET position = ? WHERE module_number = ?", index + 1, JOURNEY.get(index));
        }
        if (savedTitle != null) {
            jdbcTemplate.update("UPDATE learning_module_content SET title = ? WHERE module_number = 4 AND language = 'en'", savedTitle);
        }
        if (savedText != null) {
            jdbcTemplate.update("UPDATE learning_module_content SET title = ?, summary = ?, guidance = ?, exercise_instructions = ?, "
                    + "text_version = 1, changed_at = null, changed_by_id = null, previous_title = null, previous_summary = null, "
                    + "previous_guidance = null, previous_exercise_instructions = null, previous_fields_json = null "
                    + "WHERE module_number = 7 AND language = 'km'", savedText.get("title"), savedText.get("summary"),
                    savedText.get("guidance"), savedText.get("exercise_instructions"));
        }
    }

    @Test
    void everyModuleHasKhmerTextAndFieldLabels() throws Exception {
        String token = register("km", false);
        JsonNode modules = read(mockMvc.perform(get("/api/modules").param("language", "km").header("Authorization", "Bearer " + token)));
        modules.forEach(module -> assertThat(module.get("title").asString()).matches(".*[\\u1780-\\u17FF].*"));

        Integer count = jdbcTemplate.queryForObject(
                "select count(*) from learning_module_content k join learning_module_content e on e.module_number = k.module_number and e.language = 'en' "
                        + "where k.language = 'km' and (k.fields_json is null) = (e.fields_json is null)", Integer.class);
        assertThat(count).isEqualTo(15);
    }

    @Test
    void anUnknownLanguageFallsBackToEnglish() throws Exception {
        String token = register("fallback", false);
        mockMvc.perform(get("/api/modules").param("language", "fr").header("Authorization", "Bearer " + token))
                .andExpect(jsonPath("$[0].title").value("See Your Dream Clearly"));
    }

    @Test
    void onlyAnAdminCanEditOrReorderOrEvenList() throws Exception {
        String user = register("not-admin", false);
        mockMvc.perform(get("/api/admin/modules").header("Authorization", "Bearer " + user)).andExpect(status().isForbidden());
        send(put("/api/admin/modules/4/content/en"), user, content("Hacked")).andExpect(status().isForbidden());
        send(put("/api/admin/modules/order"), user, Map.of("orderedNumbers", JOURNEY)).andExpect(status().isForbidden());
        assertThat(jdbcTemplate.queryForObject("select title from learning_module_content where module_number = 4 and language = 'en'", String.class)).isNotEqualTo("Hacked");
    }

    @Test
    void anAdminEditShowsUpForUsers() throws Exception {
        savedTitle = jdbcTemplate.queryForObject("select title from learning_module_content where module_number = 4 and language = 'en'", String.class);
        String admin = register("admin", true);
        send(put("/api/admin/modules/4/content/en"), admin, content("A Clearer Title")).andExpect(status().isOk());

        String user = register("reader", false);
        mockMvc.perform(get("/api/modules/4").header("Authorization", "Bearer " + user))
                .andExpect(jsonPath("$.title").value("A Clearer Title"));
        send(put("/api/admin/modules/4/content/fr"), admin, content("Non")).andExpect(status().isBadRequest());
    }

    @Test
    void reorderingKeepsProgressAndRejectsAnIncompleteList() throws Exception {
        String admin = register("order", true);
        send(put("/api/admin/modules/order"), admin, Map.of("orderedNumbers", List.of(1, 4))).andExpect(status().isBadRequest());

        List<Integer> changed = new ArrayList<>(JOURNEY);
        changed.remove(Integer.valueOf(1));
        changed.add(0, 1);
        send(put("/api/admin/modules/order"), admin, Map.of("orderedNumbers", changed)).andExpect(status().isNoContent());

        JsonNode modules = read(mockMvc.perform(get("/api/modules").header("Authorization", "Bearer " + admin)));
        assertThat(modules.get(0).get("number").asInt()).isEqualTo(1);
        assertThat(modules.get(0).get("status").asString()).isEqualTo("AVAILABLE");
        assertThat(modules.get(1).get("status").asString()).isEqualTo("LOCKED");
    }

    /** V119 (FR-119-10): the text from before is kept with date and name, and comes back by a swap. */
    @Test
    void theTextFromBeforeCanBeBroughtBack() throws Exception {
        keepModuleSeven();
        String admin = register("bring-back", true);
        JsonNode before = moduleSeven(admin);
        assertThat(before.get("previous").isNull()).isTrue();
        send(post(MODULE_SEVEN + "/restore"), admin, Map.of("version", before.get("version").asInt())).andExpect(status().isBadRequest());

        JsonNode saved = read(send(put(MODULE_SEVEN), admin, content("Wrong text")).andExpect(status().isOk()));
        assertThat(saved.get("version").asInt()).isEqualTo(before.get("version").asInt() + 1);
        assertThat(saved.get("previous").get("title").asString()).isEqualTo(before.get("title").asString());
        assertThat(saved.get("previous").get("replacedBy").asString()).isEqualTo("V8 Test User");
        assertThat(saved.get("previous").get("replacedAt").isNull()).isFalse();

        // Saving the same text again keeps the earlier one.
        JsonNode same = read(send(put(MODULE_SEVEN), admin, content("Wrong text")).andExpect(status().isOk()));
        assertThat(same.get("version").asInt()).isEqualTo(saved.get("version").asInt());
        assertThat(same.get("previous").get("title").asString()).isEqualTo(before.get("title").asString());

        Integer logged = moduleEvents();
        JsonNode back = read(send(post(MODULE_SEVEN + "/restore"), admin, Map.of("version", saved.get("version").asInt())).andExpect(status().isOk()));
        assertThat(back.get("title").asString()).isEqualTo(before.get("title").asString());
        assertThat(back.get("fields")).isEqualTo(before.get("fields"));
        assertThat(back.get("previous").get("title").asString()).isEqualTo("Wrong text");
        assertThat(moduleEvents()).isEqualTo(logged + 1);
    }

    /** V119 (NFR-119-02): the second of two people who started from the same text is refused, and nothing is lost. */
    @Test
    void aSaveThatStartedFromAnOlderTextIsRefused() throws Exception {
        keepModuleSeven();
        String admin = register("two-people", true);
        int version = moduleSeven(admin).get("version").asInt();
        send(put(MODULE_SEVEN), admin, content("First person", version)).andExpect(status().isOk());
        send(put(MODULE_SEVEN), admin, content("Second person", version)).andExpect(status().isConflict());
        send(post(MODULE_SEVEN + "/restore"), admin, Map.of("version", version)).andExpect(status().isConflict());
        assertThat(moduleSeven(admin).get("title").asString()).isEqualTo("First person");
    }

    @Test
    void onlyAnAdminCanBringBackAText() throws Exception {
        String user = register("no-bring-back", false);
        send(post(MODULE_SEVEN + "/restore"), user, Map.of("version", 1)).andExpect(status().isForbidden());
    }

    private void keepModuleSeven() {
        savedText = jdbcTemplate.queryForMap("select title, summary, guidance, exercise_instructions from learning_module_content "
                + "where module_number = 7 and language = 'km'");
    }

    private Integer moduleEvents() {
        return jdbcTemplate.queryForObject("select count(*) from security_events where event_type = 'MODULE_CONTENT_CHANGED'", Integer.class);
    }

    private JsonNode moduleSeven(String token) throws Exception {
        JsonNode modules = read(mockMvc.perform(get("/api/admin/modules").param("language", "km").header("Authorization", "Bearer " + token)));
        for (JsonNode module : modules) {
            if (module.get("number").asInt() == 7) {
                return module;
            }
        }
        throw new AssertionError("Module 7 is missing");
    }

    private Map<String, Object> content(String title, int version) {
        Map<String, Object> body = new HashMap<>(content(title));
        body.put("version", version);
        return body;
    }

    @Test
    void aPlanWithKhmerTextEmbedsTheKhmerFont() throws Exception {
        String token = register("pdf-km", false);
        long areaId = id(send(post("/api/vision-areas"), token, Map.of("name", "អាជីព", "priority", "HIGH", "status", "ACTIVE")));
        long dreamId = id(send(post("/api/dreams"), token, Map.of("visionAreaId", areaId, "title", "ក្តីស្រមៃរបស់ខ្ញុំ Plan", "whyImportant", "It matters to me", "dreamType", "LONG_TERM",
                "priority", "MEDIUM", "status", "IDEA", "moonshot", false, "scheduleMode", "BOTTOM_UP", "targetDate", LocalDate.now().plusYears(1).toString())));

        byte[] pdf = mockMvc.perform(get("/api/dreams/" + dreamId + "/plan.pdf").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsByteArray();
        assertThat(new String(pdf, java.nio.charset.StandardCharsets.ISO_8859_1)).contains("NotoSansKhmer");
    }

    private Map<String, Object> content(String title) {
        return Map.of("title", title, "summary", "S", "guidance", "G", "exerciseInstructions", "E");
    }

    private ResultActions send(MockHttpServletRequestBuilder request, String token, Object body) throws Exception {
        return mockMvc.perform(request.header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(body)));
    }

    private JsonNode read(ResultActions result) throws Exception {
        return objectMapper.readTree(result.andReturn().getResponse().getContentAsString());
    }

    private long id(ResultActions result) throws Exception {
        return read(result.andExpect(status().isCreated())).get("id").asLong();
    }

    private String register(String prefix, boolean admin) throws Exception {
        String email = prefix + "-" + System.nanoTime() + "@example.com";
        String content = mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("fullName", "V8 Test User", "email", email, "password", "Steady-Harbor-Lamp-42"))))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        if (admin) {
            jdbcTemplate.update("update app_users set role = 'ADMIN' where email = ?", email);
        }
        return objectMapper.readTree(content).get("token").asString();
    }
}
