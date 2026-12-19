package com.visionmapping.service.connector.mcp;

import com.fasterxml.jackson.databind.JsonNode;
import com.visionmapping.service.connector.ConnectorScopes;
import com.visionmapping.util.Copies;
import java.util.Map;
import java.util.function.Function;
import java.util.function.Predicate;
import org.springframework.lang.Nullable;

/**
 * V72 (FR-72-12, FR-72-14, FR-72-15): one tool the MCP server offers.
 * V72.1 (FR-72.1-25): each tool names the scope it needs. Tools that need
 * more than {@code plan.read} change data, so Claude asks the user before
 * each call; {@code plan.archive} tools are also marked destructive.
 */
public record McpTool(String name, String title, String description, Map<String, Object> inputSchema, String scope,
                      Function<JsonNode, Object> handler, @Nullable String altScope) {

    public McpTool {
        inputSchema = Copies.map(inputSchema);
    }

    public McpTool(String name, String title, String description, Map<String, Object> inputSchema, String scope,
                   Function<JsonNode, Object> handler) {
        this(name, title, description, inputSchema, scope, handler, null);
    }

    /** V73: a tool is offered with its scope, or with its other scope when it has one (FR-73-23). */
    public boolean allowedBy(Predicate<String> hasScope) {
        return hasScope.test(scope) || (altScope != null && hasScope.test(altScope));
    }

    /** True for a tool that adds, changes, archives or restores. */
    public boolean write() {
        return !ConnectorScopes.PLAN_READ.equals(scope);
    }

    /** True for archive and restore, which need {@code plan.archive}. */
    public boolean destructive() {
        return ConnectorScopes.PLAN_ARCHIVE.equals(scope);
    }

    static McpTool read(String name, String title, String description, Map<String, Object> schema,
                        Function<JsonNode, Object> handler) {
        return new McpTool(name, title, description, schema, ConnectorScopes.PLAN_READ, handler);
    }

    static McpTool write(String name, String title, String description, Map<String, Object> schema,
                         Function<JsonNode, Object> handler) {
        return new McpTool(name, title, description, schema, ConnectorScopes.PLAN_WRITE, handler);
    }

    /** V73: a write tool that also serves private reflections, so {@code reflections} alone allows it. */
    static McpTool writeOrReflections(String name, String title, String description, Map<String, Object> schema,
                                      Function<JsonNode, Object> handler) {
        return new McpTool(name, title, description, schema, ConnectorScopes.PLAN_WRITE, handler, ConnectorScopes.REFLECTIONS);
    }

    static McpTool archive(String name, String title, String description, Map<String, Object> schema,
                           Function<JsonNode, Object> handler) {
        return new McpTool(name, title, description, schema, ConnectorScopes.PLAN_ARCHIVE, handler);
    }
}
