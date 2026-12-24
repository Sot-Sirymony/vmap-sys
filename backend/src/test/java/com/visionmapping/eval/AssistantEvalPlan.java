package com.visionmapping.eval;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/** Seeds the plan of the assistant's test sets for one new person, through the API. */
record AssistantEvalPlan(MockMvc mockMvc, ObjectMapper json, LocalDate today) {

    String register(String email) throws Exception {
        String content = mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("fullName", "Eval Tester", "email", email,
                                "password", "Steady-Harbor-Lamp-42"))))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return json.readTree(content).get("token").asString();
    }

    /** Each plan key's code; the vision area is under "area". */
    Map<String, String> seed(AssistantEvalSet set, String token) throws Exception {
        Map<String, String> codes = new HashMap<>();
        Map<String, Long> ids = new HashMap<>();
        JsonNode area = read(send(post("/api/vision-areas"), token, Map.of("name", "Home", "priority", "HIGH", "status", "ACTIVE")));
        codes.put("area", area.get("code").asString());
        for (String kind : List.of("DREAM", "GOAL", "STEP", "TASK")) {
            for (Map.Entry<String, AssistantEvalSet.Item> entry : set.plan().entrySet()) {
                AssistantEvalSet.Item item = entry.getValue();
                if (kind.equals(item.kind()) && !"other".equals(item.owner())) {
                    JsonNode saved = create(token, item, item.parent() == null ? area.get("id").asLong() : ids.get(item.parent()));
                    ids.put(entry.getKey(), saved.get("id").asLong());
                    codes.put(entry.getKey(), saved.get("code").asString());
                }
            }
        }
        return codes;
    }

    private JsonNode create(String token, AssistantEvalSet.Item item, long parentId) throws Exception {
        Map<String, Object> body = new HashMap<>(Map.of("title", item.title(), "priority", "MEDIUM"));
        String path = switch (item.kind()) {
            case "DREAM" -> {
                body.putAll(Map.of("visionAreaId", parentId, "whyImportant", "A safe place for the family", "successDefinition",
                        "Keys in hand", "letterRank", "A", "dreamType", "LONG_TERM", "status", "ACTIVE", "moonshot", false,
                        "scheduleMode", "BOTTOM_UP", "targetDate", today.plusDays(item.target()).toString()));
                yield "/api/dreams";
            }
            case "GOAL" -> {
                body.putAll(Map.of("dreamId", parentId, "status", "IN_PROGRESS", "scheduleMode", "BOTTOM_UP",
                        "targetDate", today.plusDays(item.target()).toString()));
                yield "/api/goals";
            }
            case "STEP" -> {
                body.putAll(Map.of("goalId", parentId, "owner", "Me", "sequenceNumber", 1, "complex", true, "status", "IN_PROGRESS",
                        "targetDate", today.plusDays(item.target()).toString()));
                yield "/api/steps";
            }
            default -> {
                body.putAll(Map.of("stepId", parentId, "owner", "Me", "status", item.status(), "dueDate",
                        today.plusDays(item.due()).toString(), "progressPercent", "COMPLETED".equals(item.status()) ? 100 : 0));
                if (item.blocker() != null) {
                    body.put("blockerReason", item.blocker());
                }
                yield "/api/tasks";
            }
        };
        return read(send(post(path), token, body).andExpect(status().isCreated()));
    }

    ResultActions send(MockHttpServletRequestBuilder request, String token, Object body) throws Exception {
        request.header("Authorization", "Bearer " + token);
        if (body != null) {
            request.contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(body));
        }
        return mockMvc.perform(request);
    }

    JsonNode read(ResultActions result) throws Exception {
        return json.readTree(result.andReturn().getResponse().getContentAsString(java.nio.charset.StandardCharsets.UTF_8));
    }
}
