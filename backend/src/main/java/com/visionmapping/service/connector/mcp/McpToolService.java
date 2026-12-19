package com.visionmapping.service.connector.mcp;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.node.NullNode;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.lang.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * V72 (FR-72-12 to FR-72-19), V72.1: every tool Claude can call on the
 * user's plan, gathered from the tool groups.
 *
 * <p>Every tool runs as the signed-in user through the same services as the
 * REST API, so the same ownership checks and business rules apply (FR-72-16,
 * BR-72-01, BR-72.1-01). Private logs are never read here (BR-72-04), and
 * obstacles are answered without their conflict and criticism fields.
 */
@Service
public class McpToolService {

    private final Map<String, McpTool> tools = new LinkedHashMap<>();

    public McpToolService(List<McpToolProvider> providers) {
        providers.stream().sorted(Comparator.comparingInt(McpToolProvider::order))
                .flatMap(provider -> provider.tools().stream())
                .forEach(tool -> {
                    if (tools.put(tool.name(), tool) != null) {
                        throw new IllegalStateException("Two connector tools are named " + tool.name());
                    }
                });
    }

    /** Every tool, in the order Claude sees them. */
    public List<McpTool> all() {
        return List.copyOf(tools.values());
    }

    @Nullable
    public McpTool find(String name) {
        return name == null ? null : tools.get(name);
    }

    /**
     * Runs one tool in one transaction: a refused write changes nothing, and a
     * batch is all or nothing (NFR-72.1-02). Business-rule errors pass through
     * for the caller to answer as tool errors.
     */
    @Transactional
    public Object call(McpTool tool, JsonNode arguments) {
        return tool.handler().apply(arguments == null || arguments.isNull() ? NullNode.getInstance() : arguments);
    }
}
