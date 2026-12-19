package com.visionmapping.service.connector.mcp;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.exception.ResourceNotFoundException;
import com.visionmapping.exception.StateConflictException;
import com.visionmapping.exception.TooManyRequestsException;
import com.visionmapping.security.ConnectorAuthentication;
import com.visionmapping.security.audit.SecurityEventService;
import com.visionmapping.security.audit.SecurityEventType;
import com.visionmapping.security.audit.SecurityOutcome;
import com.visionmapping.service.connector.ConnectorScopes;
import com.visionmapping.service.support.RequestRateLimiter;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

/**
 * V72 (FR-72-10 to FR-72-16): the MCP server, over JSON-RPC 2.0. Stateless:
 * each POST to {@code /mcp} is answered on its own, with no session to keep.
 * Supports {@code initialize}, {@code ping}, {@code tools/list} and
 * {@code tools/call}; notifications are accepted and not answered.
 * V73 (FR-73-18 to 20): {@code prompts/list} and {@code prompts/get}; a tool
 * that also serves private reflections is allowed by either of its scopes.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class McpServer {

    public static final String LATEST_PROTOCOL = "2025-06-18";
    public static final List<String> SUPPORTED_PROTOCOLS = List.of("2025-06-18", "2025-03-26", "2024-11-05");
    static final int PARSE_ERROR = -32700;
    static final int INVALID_REQUEST = -32600;
    static final int METHOD_NOT_FOUND = -32601;
    static final int INVALID_PARAMS = -32602;
    /** The MCP specification's code for an unknown resource. */
    static final int RESOURCE_NOT_FOUND = -32002;
    static final String SERVER_VERSION = "74.0.0";
    static final String NEEDS_WRITE = "Claude may only read this plan. To let Claude make changes, disconnect in Vision Mapping "
            + "(Account → Connected apps), connect again and tick \"Add and change items in my plan\".";
    static final String NEEDS_ARCHIVE = "Claude may not archive or restore items in this plan. To allow it, disconnect in Vision "
            + "Mapping (Account → Connected apps), connect again and tick \"Archive and restore items\".";
    static final String NEEDS_REFLECTIONS_OR_WRITE = "Claude may only read this plan. To let Claude make changes, disconnect "
            + "in Vision Mapping (Account → Connected apps), connect again and tick \"Add and change items in my plan\" (or "
            + "\"Read and write my private reflections\" for journal entries).";
    static final String INSTRUCTIONS = "Vision Mapping holds the user's plan: vision areas → dreams → goals → steps → tasks, "
            + "with obstacles, helpers, partners, messages and reviews. Find codes with list_dreams or find_items before calling "
            + "other tools. Ask the user before every tool that changes the plan. To change more than 3 items at once (for example "
            + "a 12-month timeline), call preview_plan_changes, show the user the table it returns, and call apply_plan_changes "
            + "only after they agree. Every change can be undone for 7 days with undo_change. Nothing is ever deleted; archive "
            + "and restore need the user's permission. Beyond the plan, describe_kinds lists every other kind of record (week plan, "
            + "follow-ups, checklists, habits, Streamline reviews, saved reports and more) for list_records, get_record, "
            + "add_record, update_record and run_action. Private reflections (journals, Daily Log) appear only when the user "
            + "allowed them. Files come as one-time links from export_file. get_insight with view check_item checks a dream, goal, "
            + "step or task against the app's rules; changes_since says what changed; calendar lists dated items. The method, "
            + "coaching and review questions and the growth content are resources (vms://...).";

    /** FR-74-26: tools that also answer structuredContent. */
    static final java.util.Set<String> STRUCTURED = java.util.Set.of("get_today", "get_plan", "list_dreams", "find_items",
            "list_records", "get_record", "get_insight");

    private final ObjectMapper objectMapper;
    private final McpToolService tools;
    private final RequestRateLimiter rateLimiter;
    private final SecurityEventService securityEvents;
    private final McpPrompts prompts;
    private final McpResources resources;

    /**
     * Answers one message. Empty for a notification or a response, which get
     * HTTP 202 with no body.
     */
    public Optional<JsonNode> handle(String body, ConnectorAuthentication caller) {
        JsonNode message;
        try {
            message = objectMapper.readTree(body);
        } catch (JsonProcessingException notJson) {
            return Optional.of(error(null, PARSE_ERROR, "The request is not valid JSON."));
        }
        if (message == null || !message.isObject()) {
            return Optional.of(error(null, INVALID_REQUEST, "Send one JSON-RPC message as an object."));
        }
        JsonNode id = message.get("id");
        if (!"2.0".equals(message.path("jsonrpc").asText()) ) {
            return Optional.of(error(id, INVALID_REQUEST, "jsonrpc must be \"2.0\"."));
        }
        if (!message.hasNonNull("method")) {
            // A response from the client (we send no requests): nothing to answer.
            return Optional.empty();
        }
        String method = message.get("method").asText();
        if (id == null || id.isNull()) {
            // Notifications such as notifications/initialized need no answer.
            return Optional.empty();
        }
        JsonNode params = message.path("params");
        return Optional.of(switch (method) {
            case "initialize" -> result(id, initialize(params));
            case "ping" -> result(id, objectMapper.createObjectNode());
            case "tools/list" -> result(id, listTools(caller));
            case "tools/call" -> callTool(id, params, caller);
            case "prompts/list" -> result(id, listPrompts());
            case "prompts/get" -> getPrompt(id, params);
            case "resources/list" -> result(id, listResources());
            case "resources/templates/list" -> result(id, listTemplates());
            case "resources/read" -> readResource(id, params, caller);
            case "completion/complete" -> result(id, complete(params));
            default -> error(id, METHOD_NOT_FOUND, "Unknown method: " + method);
        });
    }

    private ObjectNode initialize(JsonNode params) {
        String asked = params.path("protocolVersion").asText(LATEST_PROTOCOL);
        ObjectNode answer = objectMapper.createObjectNode();
        answer.put("protocolVersion", SUPPORTED_PROTOCOLS.contains(asked) ? asked : LATEST_PROTOCOL);
        ObjectNode capabilities = answer.putObject("capabilities");
        capabilities.putObject("tools").put("listChanged", false);
        capabilities.putObject("prompts").put("listChanged", false);
        capabilities.putObject("resources").put("listChanged", false).put("subscribe", false);
        capabilities.putObject("completions");
        ObjectNode info = answer.putObject("serverInfo");
        info.put("name", "vision-mapping");
        info.put("title", "Vision Mapping");
        info.put("version", SERVER_VERSION);
        answer.put("instructions", INSTRUCTIONS);
        return answer;
    }

    /** FR-72-11, FR-72.1-25: a tool is listed only with the scope it needs. */
    private ObjectNode listTools(ConnectorAuthentication caller) {
        ObjectNode answer = objectMapper.createObjectNode();
        ArrayNode list = answer.putArray("tools");
        for (McpTool tool : tools.all()) {
            if (!tool.allowedBy(caller::hasScope)) {
                continue;
            }
            ObjectNode item = list.addObject();
            item.put("name", tool.name());
            item.put("title", tool.title());
            item.put("description", tool.description());
            item.set("inputSchema", objectMapper.valueToTree(tool.inputSchema()));
            if (STRUCTURED.contains(tool.name())) {
                item.putObject("outputSchema").put("type", "object");
            }
            ObjectNode annotations = item.putObject("annotations");
            annotations.put("title", tool.title());
            annotations.put("readOnlyHint", !tool.write());
            annotations.put("destructiveHint", tool.destructive());
            annotations.put("idempotentHint", !tool.write());
            annotations.put("openWorldHint", false);
        }
        return answer;
    }

    private ObjectNode callTool(JsonNode id, JsonNode params, ConnectorAuthentication caller) {
        String name = params.path("name").asText(null);
        McpTool tool = tools.find(name);
        if (tool == null) {
            return error(id, INVALID_PARAMS, "Unknown tool: " + name);
        }
        Long userId = caller.getPrincipal().getId();
        if (!tool.allowedBy(caller::hasScope)) {
            record(userId, SecurityOutcome.DENIED, tool.name());
            String refusal;
            if (tool.destructive() && caller.hasScope(ConnectorScopes.PLAN_WRITE)) {
                refusal = NEEDS_ARCHIVE;
            } else {
                refusal = tool.altScope() != null ? NEEDS_REFLECTIONS_OR_WRITE : NEEDS_WRITE;
            }
            return result(id, toolResult(refusal, true));
        }
        JsonNode arguments = params.path("arguments");
        if (!arguments.isMissingNode() && !arguments.isNull() && !arguments.isObject()) {
            return error(id, INVALID_PARAMS, "arguments must be an object.");
        }
        try {
            rateLimiter.check(RequestRateLimiter.Action.CONNECTOR_CALL, "user:" + userId);
            rateLimiter.check(RequestRateLimiter.Action.CONNECTOR_DAY, "user:" + userId);
        } catch (TooManyRequestsException tooMany) {
            record(userId, SecurityOutcome.DENIED, tool.name());
            return result(id, toolResult(tooMany.getMessage(), true));
        }
        try {
            Object answer = tools.call(tool, arguments.isObject() ? arguments : objectMapper.createObjectNode());
            record(userId, SecurityOutcome.SUCCESS, tool.name());
            ObjectNode done = toolResult(objectMapper.writerWithDefaultPrettyPrinter().writeValueAsString(answer), false);
            if (STRUCTURED.contains(tool.name())) {
                done.set("structuredContent", structured(answer));
            }
            return result(id, done);
        } catch (McpToolException | BusinessRuleException | ResourceNotFoundException | StateConflictException refused) {
            // FR-72-16: the plain message the app shows, so Claude can tell the user.
            record(userId, SecurityOutcome.FAILURE, tool.name());
            return result(id, toolResult(refused.getMessage(), true));
        } catch (JsonProcessingException | RuntimeException failed) {
            log.error("Connector tool {} failed", tool.name(), failed);
            record(userId, SecurityOutcome.FAILURE, tool.name());
            return result(id, toolResult("Something went wrong in Vision Mapping. Try again in a moment.", true));
        }
    }

    /** FR-73-18: the ready-made conversations, for Claude's prompt menu. */
    private ObjectNode listPrompts() {
        ObjectNode answer = objectMapper.createObjectNode();
        ArrayNode list = answer.putArray("prompts");
        for (McpPrompts.Prompt prompt : prompts.all()) {
            ObjectNode item = list.addObject();
            item.put("name", prompt.name());
            item.put("title", prompt.title());
            item.put("description", prompt.description());
            ArrayNode arguments = item.putArray("arguments");
            for (McpPrompts.Argument argument : prompt.arguments()) {
                arguments.addObject().put("name", argument.name()).put("description", argument.description())
                        .put("required", argument.required());
            }
        }
        return answer;
    }

    /** FR-73-19: one prompt's words, with its arguments filled in. */
    private ObjectNode getPrompt(JsonNode id, JsonNode params) {
        McpPrompts.Prompt prompt = prompts.find(params.path("name").asText(null));
        if (prompt == null) {
            return error(id, INVALID_PARAMS, "Unknown prompt: " + params.path("name").asText(""));
        }
        java.util.Map<String, String> values = new java.util.HashMap<>();
        params.path("arguments").properties().forEach(entry -> values.put(entry.getKey(), entry.getValue().asText("")));
        String text;
        try {
            text = prompt.text(values);
        } catch (McpToolException missing) {
            return error(id, INVALID_PARAMS, missing.getMessage());
        }
        ObjectNode answer = objectMapper.createObjectNode();
        answer.put("description", prompt.description());
        ObjectNode message = answer.putArray("messages").addObject();
        message.put("role", "user");
        message.putObject("content").put("type", "text").put("text", text);
        return result(id, answer);
    }

    /** FR-74-26: the answer as an object; a list or a plain value is wrapped as {"result": …}. */
    private JsonNode structured(Object answer) {
        JsonNode tree = objectMapper.valueToTree(answer);
        if (tree != null && tree.isObject()) {
            return tree;
        }
        ObjectNode wrapped = objectMapper.createObjectNode();
        wrapped.set("result", tree);
        return wrapped;
    }

    /** FR-74-22: the fixed resources. */
    private ObjectNode listResources() {
        ObjectNode answer = objectMapper.createObjectNode();
        ArrayNode list = answer.putArray("resources");
        for (McpResources.Resource resource : resources.all()) {
            list.addObject().put("uri", resource.uri()).put("name", resource.name()).put("title", resource.title())
                    .put("description", resource.description()).put("mimeType", McpResources.MARKDOWN);
        }
        return answer;
    }

    /** FR-74-23: the person's own data as templates. */
    private ObjectNode listTemplates() {
        ObjectNode answer = objectMapper.createObjectNode();
        ArrayNode list = answer.putArray("resourceTemplates");
        for (McpResources.Template template : resources.templates()) {
            list.addObject().put("uriTemplate", template.uriTemplate()).put("name", template.name())
                    .put("title", template.title()).put("description", template.description())
                    .put("mimeType", McpResources.JSON);
        }
        return answer;
    }

    private ObjectNode readResource(JsonNode id, JsonNode params, ConnectorAuthentication caller) {
        if (!caller.hasScope(ConnectorScopes.PLAN_READ)) {
            return error(id, INVALID_REQUEST, "This connection may not read the plan.");
        }
        String uri = params.path("uri").asText(null);
        Map.Entry<String, String> read;
        try {
            read = resources.read(uri);
        } catch (McpToolException | BusinessRuleException | ResourceNotFoundException unknown) {
            return error(id, RESOURCE_NOT_FOUND, unknown.getMessage());
        }
        ObjectNode answer = objectMapper.createObjectNode();
        answer.putArray("contents").addObject().put("uri", uri).put("mimeType", read.getKey()).put("text", read.getValue());
        return result(id, answer);
    }

    /** FR-74-25: codes for a prompt or resource argument. */
    private ObjectNode complete(JsonNode params) {
        java.util.List<String> values = resources.complete(params.path("argument").path("name").asText(null),
                params.path("argument").path("value").asText(""));
        ObjectNode answer = objectMapper.createObjectNode();
        ObjectNode completion = answer.putObject("completion");
        ArrayNode list = completion.putArray("values");
        values.forEach(list::add);
        completion.put("total", values.size());
        completion.put("hasMore", false);
        return answer;
    }

    /** FR-72-21: the tool name only, never what was sent or answered. */
    private void record(Long userId, SecurityOutcome outcome, String tool) {
        securityEvents.recordFor(userId, SecurityEventType.CONNECTOR_TOOL_CALLED, outcome, tool);
    }

    private ObjectNode toolResult(String text, boolean isError) {
        ObjectNode answer = objectMapper.createObjectNode();
        ObjectNode content = answer.putArray("content").addObject();
        content.put("type", "text");
        content.put("text", text);
        answer.put("isError", isError);
        return answer;
    }

    private ObjectNode result(JsonNode id, JsonNode result) {
        ObjectNode message = objectMapper.createObjectNode();
        message.put("jsonrpc", "2.0");
        message.set("id", id);
        message.set("result", result);
        return message;
    }

    private ObjectNode error(JsonNode id, int code, String text) {
        ObjectNode message = objectMapper.createObjectNode();
        message.put("jsonrpc", "2.0");
        message.set("id", id == null ? objectMapper.nullNode() : id);
        ObjectNode error = message.putObject("error");
        error.put("code", code);
        error.put("message", text);
        return message;
    }
}
