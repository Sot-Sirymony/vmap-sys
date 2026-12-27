package com.visionmapping.controller;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/** V114 (FR-114-04, FR-114-06): the language of the account comes with every sign-in answer. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AccountLanguageV114FlowTests {

    private static final String PASSWORD = "Steady-Harbor-Lamp-42";

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void theLanguageComesWithSignInAndWithARenewedSession() throws Exception {
        String email = "v114-language-" + System.nanoTime() + "@example.com";
        JsonNode created = read(send(post("/api/auth/register"), Map.of("fullName", "Bopha", "email", email, "password", PASSWORD))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.language").doesNotExist()));

        mockMvc.perform(put("/api/account/language").header("Authorization", "Bearer " + created.get("token").asString())
                .contentType(MediaType.APPLICATION_JSON).content("{\"language\":\"km\",\"onlyIfNone\":true}")).andExpect(status().isNoContent());

        send(post("/api/auth/login"), Map.of("email", email, "password", PASSWORD)).andExpect(status().isOk())
                .andExpect(jsonPath("$.language").value("km"));
        send(post("/api/auth/refresh"), Map.of("refreshToken", created.get("refreshToken").asString())).andExpect(status().isOk())
                .andExpect(jsonPath("$.language").value("km"));
    }

    private ResultActions send(MockHttpServletRequestBuilder request, Map<String, ?> body) throws Exception {
        return mockMvc.perform(request.header("X-Forwarded-For", "10.114.0.1").contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(body)));
    }

    private JsonNode read(ResultActions result) throws Exception {
        return objectMapper.readTree(result.andReturn().getResponse().getContentAsString());
    }
}
