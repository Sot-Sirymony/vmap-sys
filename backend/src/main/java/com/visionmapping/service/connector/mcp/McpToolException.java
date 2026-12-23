package com.visionmapping.service.connector.mcp;

/** V72 (FR-72-16): a tool call that cannot be done; its message goes back to Claude as a tool error. */
public class McpToolException extends RuntimeException {

    @java.io.Serial
    private static final long serialVersionUID = 1L;

    /** V90 (FR-90-20): why the call cannot be done. */
    public enum Reason { FIX_INPUT, NOT_ALLOWED, NOT_FOUND }

    private final Reason reason;

    public McpToolException(String message) {
        this(message, Reason.FIX_INPUT);
    }

    public McpToolException(String message, Reason reason) {
        super(message);
        this.reason = reason;
    }

    static McpToolException notFound(String message) {
        return new McpToolException(message, Reason.NOT_FOUND);
    }

    static McpToolException notAllowed(String message) {
        return new McpToolException(message, Reason.NOT_ALLOWED);
    }

    public Reason reason() {
        return reason;
    }
}
