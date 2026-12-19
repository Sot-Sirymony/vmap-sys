package com.visionmapping.service.connector.mcp;

import com.fasterxml.jackson.databind.JsonNode;
import com.visionmapping.util.Copies;
import java.util.Map;
import java.util.function.Function;

/**
 * V72 (FR-72-12, FR-72-14, FR-72-15): one tool the MCP server offers.
 * {@code write} tools need the {@code plan.write} scope and are marked as
 * changing data, so Claude asks the user before each call.
 */
public record McpTool(String name, String title, String description, Map<String, Object> inputSchema, boolean write,
                      Function<JsonNode, Object> handler) {

    public McpTool {
        inputSchema = Copies.map(inputSchema);
    }
}
