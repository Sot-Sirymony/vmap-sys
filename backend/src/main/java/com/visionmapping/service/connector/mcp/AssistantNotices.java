package com.visionmapping.service.connector.mcp;

import com.visionmapping.service.connector.ConnectorScopes;
import java.util.Map;

/**
 * V83 (FR-83-17): what the assistant is told when a person has not allowed
 * something, naming the box to tick in Account → AI so it can say so.
 */
public final class AssistantNotices {

    /** The boxes under Account → AI → What the assistant may do, by scope. */
    public static final Map<String, String> BOXES = Map.of(
            ConnectorScopes.PLAN_READ, "See my plan",
            ConnectorScopes.PLAN_WRITE, "Add and change items",
            ConnectorScopes.PLAN_ARCHIVE, "Archive and restore",
            ConnectorScopes.REFLECTIONS, "Private reflections",
            ConnectorScopes.SHARING, "Share links",
            ConnectorScopes.CRITICISM, "Criticism log");

    private AssistantNotices() {
    }

    public static String needs(String scope) {
        return "Not allowed: the person has not ticked \"" + BOXES.getOrDefault(scope, scope)
                + "\" in Account → AI → What the assistant may do. Tell them they can tick it there; do not try another way.";
    }
}
