package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/** Records created at the same moment each get a code of their own, instead of one of them failing. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class RecordCodeFlowTests {

    private static final int AT_ONCE = 8;

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void recordsCreatedAtTheSameMomentGetDifferentCodes() throws Exception {
        String token = read("/api/auth/register", null, Map.of("fullName", "Many At Once",
                "email", "codes-" + System.nanoTime() + "@example.com", "password", "Steady-Harbor-Lamp-42")).get("token").asString();

        List<String> codes = new ArrayList<>();
        ExecutorService pool = Executors.newFixedThreadPool(AT_ONCE);
        try {
            CountDownLatch start = new CountDownLatch(1);
            List<Future<String>> created = new ArrayList<>();
            for (int i = 0; i < AT_ONCE; i++) {
                Map<String, Object> area = Map.of("name", "Made at once " + i, "priority", "HIGH", "status", "ACTIVE");
                created.add(pool.submit(() -> {
                    start.await();
                    return read("/api/vision-areas", token, area).get("code").asString();
                }));
            }
            start.countDown();
            for (Future<String> code : created) {
                codes.add(code.get());
            }
        } finally {
            pool.shutdownNow();
        }

        assertThat(codes).containsExactlyInAnyOrder("VA-001", "VA-002", "VA-003", "VA-004", "VA-005", "VA-006", "VA-007", "VA-008");
    }

    private JsonNode read(String path, String token, Map<String, Object> body) throws Exception {
        var request = post(path).contentType(MediaType.APPLICATION_JSON).content(objectMapper.writeValueAsString(body));
        if (token != null) {
            request.header("Authorization", "Bearer " + token);
        }
        var response = mockMvc.perform(request).andReturn().getResponse();
        assertThat(response.getStatus()).as(response.getContentAsString()).isLessThan(300);
        return objectMapper.readTree(response.getContentAsString());
    }
}
