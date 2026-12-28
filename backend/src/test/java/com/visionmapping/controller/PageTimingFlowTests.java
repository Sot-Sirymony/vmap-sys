package com.visionmapping.controller;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class PageTimingFlowTests {

    @Autowired
    private MockMvc mockMvc;

    @Test
    void refusesACallerWhoIsNotSignedIn() throws Exception {
        mockMvc.perform(post("/api/v1/page-timings").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"page\":\"today\",\"contentMs\":1,\"loadMs\":1}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @WithMockUser
    void takesAKnownPageOnly() throws Exception {
        mockMvc.perform(post("/api/v1/page-timings").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"page\":\"today\",\"contentMs\":3200,\"loadMs\":4100}"))
                .andExpect(status().isNoContent());
        mockMvc.perform(post("/api/v1/page-timings").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"page\":\"dreams/12\",\"contentMs\":1,\"loadMs\":1}"))
                .andExpect(status().isBadRequest());
    }
}
