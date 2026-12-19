package com.visionmapping.service.connector.mcp;

import com.fasterxml.jackson.databind.JsonNode;
import com.visionmapping.service.connector.ConnectorScopes;
import com.visionmapping.util.Copies;
import java.util.Map;
import java.util.function.Function;

/**
 * V72 (FR-72-12, FR-72-14, FR-72-15): one tool the MCP server offers.
 * V72.1 (FR-72.1-25): each tool names the scope it needs. Tools that need
 * more than {@code plan.read} change data, so Claude asks the user before
 * each call; {@code plan.archive} tools are also marked destructive.
 */
public record McpTool(String name, String title, String description, Map<String, Object> inputSchema, String scope,
                      Function<JsonNode, Object> handler) {

    public McpTool {
        inputSchema = Copies.map(inputSchema);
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

    static McpTool archive(String name, String title, String description, Map<String, Object> schema,
                           Function<JsonNode, Object> handler) {
        return new McpTool(name, title, description, schema, ConnectorScopes.PLAN_ARCHIVE, handler);
    }
}
