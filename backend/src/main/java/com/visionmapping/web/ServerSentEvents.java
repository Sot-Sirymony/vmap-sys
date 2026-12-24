package com.visionmapping.web;

import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.ObjectMapper;

/**
 * Writes server-sent events (event name plus one JSON data line) and flushes
 * each one at once. If the browser goes away it stops writing quietly, so the
 * reply still finishes, is saved to the history and counts against the budget.
 */
public final class ServerSentEvents {

    private final OutputStream output;
    private final ObjectMapper objectMapper;
    private boolean open = true;

    public ServerSentEvents(OutputStream output, ObjectMapper objectMapper) {
        this.output = output;
        this.objectMapper = objectMapper;
    }

    /** False once the browser has gone away; known only after a send. */
    public boolean isOpen() {
        return open;
    }

    public void send(String event, Object data) {
        if (!open) {
            return;
        }
        try {
            String frame = "event: " + event + "\ndata: " + objectMapper.writeValueAsString(data) + "\n\n";
            output.write(frame.getBytes(StandardCharsets.UTF_8));
            output.flush();
        } catch (IOException | JacksonException exception) {
            // V75: Jackson 3 errors are unchecked; both end the stream quietly, as before.
            open = false;
        }
    }
}
