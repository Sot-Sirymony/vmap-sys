package com.visionmapping.controller;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.HashMap;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;
import tools.jackson.databind.ObjectMapper;

/**
 * FR-39: appearance preferences through the real web/security/JPA stack — the
 * column defaults the migration wrote, a saved change surviving a fresh read
 * (FR-39.6, the cross-browser guarantee), and the endpoint refusing anonymous
 * callers.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AppearancePreferenceFlowTests {

    private static final String PATH = "/api/preferences/appearance";
    private static final String ACCENT = "$.themeAccent";
    private static final String MODE = "$.themeMode";
    private static final String FONT_SIZE = "$.fontSize";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    /**
     * AC-8: an account created without touching Appearance reads back the
     * defaults. V127 (AC-127-01): the colour mode is Light.
     */
    @Test
    void aNewAccountReadsBackTheDocumentedDefaults() throws Exception {
        String token = registerAndToken("appearance-defaults");

        readAppearance(token)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.themePreset").value("FLUENT_LIGHT"))
                .andExpect(jsonPath(MODE).value("LIGHT"))
                .andExpect(jsonPath(ACCENT).value("BLUE"))
                .andExpect(jsonPath("$.uiDensity").value("COMFORTABLE"))
                .andExpect(jsonPath(FONT_SIZE).value("MEDIUM"))
                .andExpect(jsonPath("$.backgroundTone").value("NEUTRAL"))
                .andExpect(jsonPath("$.fontFamily").value("NUNITO_SANS"))
                .andExpect(jsonPath("$.highContrast").value(false))
                .andExpect(jsonPath("$.reduceMotion").value(false))
                .andExpect(jsonPath("$.solidSurfaces").value(false));
    }

    /**
     * FR-39.6: the whole point of account persistence — a saved look is still
     * there on a later, independent request, which is what makes it survive a
     * different browser.
     */
    @Test
    void savedPreferencesSurviveAFreshRead() throws Exception {
        String token = registerAndToken("appearance-persist");

        Map<String, Object> body = new HashMap<>();
        body.put("themePreset", "MIDNIGHT");
        body.put("themeMode", "DARK");
        body.put("themeAccent", "PURPLE");
        body.put("uiDensity", "COMPACT");
        body.put("fontSize", "LARGE");
        body.put("backgroundTone", "WARM");
        body.put("fontFamily", "INTER");
        body.put("highContrast", true);
        body.put("reduceMotion", true);
        body.put("solidSurfaces", true);

        saveAppearance(token, body)
                .andExpect(status().isOk())
                .andExpect(jsonPath(ACCENT).value("PURPLE"));

        readAppearance(token)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.themePreset").value("MIDNIGHT"))
                .andExpect(jsonPath(MODE).value("DARK"))
                .andExpect(jsonPath(ACCENT).value("PURPLE"))
                .andExpect(jsonPath("$.uiDensity").value("COMPACT"))
                .andExpect(jsonPath(FONT_SIZE).value("LARGE"))
                .andExpect(jsonPath("$.backgroundTone").value("WARM"))
                .andExpect(jsonPath("$.fontFamily").value("INTER"))
                .andExpect(jsonPath("$.highContrast").value(true))
                .andExpect(jsonPath("$.reduceMotion").value(true))
                .andExpect(jsonPath("$.solidSurfaces").value(true));
    }

    /** A one-control change must not reset the controls it didn't mention. */
    @Test
    void aPartialUpdateLeavesTheOtherControlsAlone() throws Exception {
        String token = registerAndToken("appearance-partial");

        saveAppearance(token, Map.of("themeAccent", "BRASS"))
                .andExpect(status().isOk());

        saveAppearance(token, Map.of("fontSize", "SMALL"))
                .andExpect(status().isOk())
                .andExpect(jsonPath(ACCENT).value("BRASS"))
                .andExpect(jsonPath(FONT_SIZE).value("SMALL"));
    }

    /**
     * FR-39.6: the login response carries the theme, so the client never has to
     * paint a default theme while a second request is in flight.
     */
    @Test
    void theLoginResponseCarriesTheSavedAppearance() throws Exception {
        String email = "appearance-login-" + System.nanoTime() + "@example.com";
        String token = registerWithEmail(email);

        saveAppearance(token, Map.of("themeAccent", "STEEL", "themeMode", "DARK"))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", email, "password", "Steady-Harbor-Lamp-42"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.appearance.themeAccent").value("STEEL"))
                .andExpect(jsonPath("$.appearance.themeMode").value("DARK"));
    }

    /**
     * BR-33: the endpoint is not public — no session, no preferences. It falls
     * under {@code anyRequest().authenticated()} rather than needing its own
     * matcher.
     *
     * <p>401, since there are no credentials to judge. The app answered 403 here
     * until an {@code authenticationEntryPoint} was configured.
     */
    @Test
    void anonymousCallersAreRejected() throws Exception {
        mockMvc.perform(get(PATH)).andExpect(status().isUnauthorized());
    }

    /**
     * BR-33: a value outside the curated set is refused at the boundary rather
     * than stored, so the database can only ever hold a renderable option.
     */
    @Test
    void anUnknownAccentIsRejectedRatherThanStored() throws Exception {
        String token = registerAndToken("appearance-bad-enum");

        mockMvc.perform(put(PATH)
                        .header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"themeAccent\":\"CHARTREUSE\"}"))
                .andExpect(status().isBadRequest());

        readAppearance(token).andExpect(jsonPath(ACCENT).value("BLUE"));
    }

    /** One user's appearance is invisible to another (AC-7). */
    @Test
    void oneUsersAppearanceDoesNotLeakIntoAnothers() throws Exception {
        String mine = registerAndToken("appearance-mine");
        String theirs = registerAndToken("appearance-theirs");

        saveAppearance(mine, Map.of("themeAccent", "MAGENTA"))
                .andExpect(status().isOk());

        readAppearance(theirs)
                .andExpect(status().isOk())
                .andExpect(jsonPath(ACCENT).value("BLUE"));
    }

    /** BRD V146: the Serenity settings are nothing until saved, survive a fresh read, and stay when a save leaves them out. */
    @Test
    void theSerenitySettingsAreSavedAsOnePartAndKept() throws Exception {
        String token = registerAndToken("appearance-serenity");
        readAppearance(token).andExpect(status().isOk()).andExpect(jsonPath("$.serenity").isEmpty());

        saveAppearance(token, Map.of("themePreset", "SERENITY", "interfaceStyle", "SERENITY", "serenity", serenity()))
                .andExpect(status().isOk());
        saveAppearance(token, Map.of("themePreset", "OCEAN", "interfaceStyle", "MODERN"))
                .andExpect(status().isOk());

        readAppearance(token)
                .andExpect(jsonPath("$.themePreset").value("OCEAN"))
                .andExpect(jsonPath("$.serenity.scene").value("KHMER_SERENITY"))
                .andExpect(jsonPath("$.serenity.lighting").value("SUNSET"))
                .andExpect(jsonPath("$.serenity.accent").value("PINE"))
                .andExpect(jsonPath("$.serenity.glassTransparency").value(65))
                .andExpect(jsonPath("$.serenity.blur").value(0))
                .andExpect(jsonPath("$.serenity.reducedTransparency").value(true));
    }

    /** BRD V146 (section 7.2): the server checks every choice and range, and a half part is refused. */
    @Test
    void aSerenityValueOutsideItsRangeIsRefused() throws Exception {
        String token = registerAndToken("appearance-serenity-bad");
        Map<String, Object> wrong = Map.of(
                "glassTransparency", 66, "sidebarTransparency", -1, "blur", 41, "brightness", 69, "saturation", 131,
                "scene", "THE_MOON");
        for (Map.Entry<String, Object> entry : wrong.entrySet()) {
            Map<String, Object> part = serenity();
            part.put(entry.getKey(), entry.getValue());
            saveAppearance(token, Map.of("serenity", part)).andExpect(status().isBadRequest());
        }
        Map<String, Object> half = serenity();
        half.remove("lighting");
        saveAppearance(token, Map.of("serenity", half)).andExpect(status().isBadRequest());

        readAppearance(token).andExpect(jsonPath("$.serenity").isEmpty());
    }

    private static Map<String, Object> serenity() {
        Map<String, Object> part = new HashMap<>();
        part.put("scene", "KHMER_SERENITY");
        part.put("lighting", "SUNSET");
        part.put("accent", "PINE");
        part.put("glassTransparency", 65);
        part.put("sidebarTransparency", 40);
        part.put("blur", 0);
        part.put("brightness", 100);
        part.put("saturation", 100);
        part.put("animationsEnabled", true);
        part.put("animationIntensity", "HIGH");
        part.put("reducedTransparency", true);
        return part;
    }

    private ResultActions readAppearance(String token) throws Exception {
        return mockMvc.perform(get(PATH).header(HttpHeaders.AUTHORIZATION, bearer(token)));
    }

    private ResultActions saveAppearance(String token, Map<String, Object> body) throws Exception {
        return mockMvc.perform(put(PATH)
                .header(HttpHeaders.AUTHORIZATION, bearer(token))
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(body)));
    }

    private static String bearer(String token) {
        return "Bearer " + token;
    }

    /** Registers a throwaway account and returns its token. */
    private String registerAndToken(String prefix) throws Exception {
        return registerWithEmail(prefix + "-" + System.nanoTime() + "@example.com");
    }

    /** For the one test that logs back in, and so needs the email it used. */
    private String registerWithEmail(String email) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "fullName", "Appearance Test User",
                                "email", email,
                                "password", "Steady-Harbor-Lamp-42"
                        ))))
                .andExpect(status().isCreated())
                .andReturn();

        return objectMapper.readTree(result.getResponse().getContentAsString()).get("token").asString();
    }
}
