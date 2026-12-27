package com.visionmapping.excel;

import java.io.Serial;
import java.util.HashMap;
import java.util.Map;

/**
 * Signals that a single import row cannot be turned into a valid record.
 * Caught per row so one bad row is skipped and reported, not fatal to the
 * whole import. The message is one of {@link ImportReasons}.
 */
class RowParseException extends RuntimeException {

    @Serial
    private static final long serialVersionUID = 1L;

    private final HashMap<String, String> values;

    RowParseException(String message) {
        this(message, Map.of());
    }

    RowParseException(String message, Map<String, String> values) {
        super(message);
        this.values = new HashMap<>(values);
    }

    Map<String, String> values() {
        return Map.copyOf(values);
    }
}
