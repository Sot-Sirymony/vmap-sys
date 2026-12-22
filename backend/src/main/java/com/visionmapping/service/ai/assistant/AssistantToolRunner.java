package com.visionmapping.service.ai.assistant;

import com.visionmapping.entity.AssistantToolCall;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.exception.ResourceNotFoundException;
import com.visionmapping.exception.StateConflictException;
import com.visionmapping.repository.AssistantToolCallRepository;
import com.visionmapping.service.connector.mcp.AssistantCallContext;
import com.visionmapping.service.connector.mcp.McpTool;
import com.visionmapping.service.connector.mcp.McpToolException;
import com.visionmapping.service.connector.mcp.McpToolService;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Supplier;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.Nullable;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/**
 * V83 (FR-83-01, NFR-83-02): runs one of the MCP tools in the app, as the
 * signed-in person and within the assistant permissions they chose. A streamed
 * reply runs on another thread, so the person's sign-in travels with the call.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class AssistantToolRunner {

    /** FR-83-05: longer tool answers are shortened before they go to Claude. */
    static final int RESULT_LIMIT = 20_000;
    static final String SHORTENED = "\n[Shortened: the answer was longer than 20,000 characters. Ask for less.]";
    static final int MAX_LINKS = 12;
    static final String FAILED = "Something went wrong in Vision Mapping. Try again in a moment.";

    private final McpToolService tools;
    private final com.visionmapping.service.connector.mcp.McpRecords records;
    private final AssistantToolCallRepository calls;
    private final ObjectMapper objectMapper;

    /** text goes to Claude (shortened); full is the whole answer, kept only for a preview table. */
    public record Result(String text, String full, boolean error) {
    }

    public Result run(McpTool tool, Map<String, Object> input, @Nullable Authentication person, Set<String> scopes,
                      @Nullable Long conversationId, @Nullable Long messageId) {
        AssistantCallContext.Call context = new AssistantCallContext.Call(scopes, conversationId, messageId);
        try {
            Object answer = as(person, () -> AssistantCallContext.run(context,
                    () -> tools.call(tool, objectMapper.valueToTree(input))));
            String full = objectMapper.writeValueAsString(answer);
            String text = full.length() <= RESULT_LIMIT ? full : full.substring(0, RESULT_LIMIT) + SHORTENED;
            return new Result(text, full, false);
        } catch (McpToolException | BusinessRuleException | ResourceNotFoundException | StateConflictException refused) {
            return new Result(refused.getMessage(), refused.getMessage(), true);
        } catch (RuntimeException failed) {
            log.error("Assistant tool {} failed", tool.name(), failed);
            return new Result(FAILED, FAILED, true);
        }
    }

    /** FR-83-08: the item a change is about, as it is now, for the card's old values; null when it cannot be read. */
    @Nullable
    public JsonNode read(String code, @Nullable Authentication person, Set<String> scopes) {
        McpTool getItem = tools.find(AssistantToolCatalog.GET_ITEM);
        if (getItem == null) {
            return null;
        }
        Result result = run(getItem, Map.of("code", code), person, scopes, null, null);
        if (result.error()) {
            return null;
        }
        try {
            return objectMapper.readTree(result.full());
        } catch (JacksonException unreadable) {
            return null;
        }
    }

    /** FR-83-10: the old → new table of a preview this person made in the last 30 minutes. */
    public List<Map<String, Object>> previewRows(Long userId, String previewId, Instant since) {
        return previewRows(calls.findByUserIdAndToolAndStartedAtAfterOrderByIdDesc(userId, AssistantToolCatalog.PREVIEW, since)
                .stream().map(AssistantToolCall::getPreview).filter(java.util.Objects::nonNull).toList(), previewId);
    }

    /** The table of the preview with this id, from preview answers. */
    @SuppressWarnings("unchecked")
    public List<Map<String, Object>> previewRows(List<String> answers, String previewId) {
        String marker = "\"preview_id\":\"" + previewId + "\"";
        for (String json : answers) {
            if (!json.contains(marker)) {
                continue;
            }
            try {
                Map<String, Object> answer = objectMapper.readValue(json, Map.class);
                List<Map<String, Object>> table = new ArrayList<>();
                if (answer.get("changes") instanceof List<?> rows) {
                    rows.forEach(row -> {
                        if (row instanceof Map<?, ?> map) {
                            Map<String, Object> copy = new LinkedHashMap<>();
                            map.forEach((key, value) -> copy.put(String.valueOf(key), value));
                            table.add(copy);
                        }
                    });
                }
                return table;
            } catch (JacksonException unreadable) {
                return List.of();
            }
        }
        return List.of();
    }

    /** FR-83-20: the app page of each item code the person owns; codes that are not theirs are left out. */
    public Map<String, String> links(java.util.Collection<String> codes, @Nullable Authentication person) {
        Map<String, String> links = new LinkedHashMap<>();
        codes.stream().distinct().limit(MAX_LINKS).forEach(code -> {
            try {
                com.visionmapping.service.connector.mcp.McpRecords.Found found = as(person, () -> records.findByCode(code));
                links.put(code, found.kind().path(records.id(found.record())));
            } catch (RuntimeException notFound) {
                // Not one of the person's codes, or not a code at all.
            }
        });
        return links;
    }

    public String json(Object value) {
        return objectMapper.writeValueAsString(value);
    }

    @SuppressWarnings("unchecked")
    public Map<String, Object> map(@Nullable String json) {
        if (json == null || json.isBlank()) {
            return Map.of();
        }
        try {
            return objectMapper.readValue(json, Map.class);
        } catch (JacksonException unreadable) {
            return Map.of();
        }
    }

    /** Runs work as the person, whichever thread it is on. */
    static <T> T as(@Nullable Authentication person, Supplier<T> work) {
        if (person == null) {
            return work.get();
        }
        SecurityContext before = SecurityContextHolder.getContext();
        if (before.getAuthentication() == person) {
            return work.get();
        }
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(person);
        SecurityContextHolder.setContext(context);
        try {
            return work.get();
        } finally {
            SecurityContextHolder.setContext(before);
        }
    }
}
