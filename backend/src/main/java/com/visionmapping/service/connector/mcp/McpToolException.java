package com.visionmapping.service.connector.mcp;

/** V72 (FR-72-16): a tool call that cannot be done; its message goes back to Claude as a tool error. */
public class McpToolException extends RuntimeException {

    @java.io.Serial
    private static final long serialVersionUID = 1L;

    public McpToolException(String message) {
        super(message);
    }
}
