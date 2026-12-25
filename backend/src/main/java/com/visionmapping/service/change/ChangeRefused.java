package com.visionmapping.service.change;

import java.io.Serial;
import org.jspecify.annotations.Nullable;

/** V103: why one record was not changed. The others of the same request go on. */
public class ChangeRefused extends RuntimeException {

    @Serial
    private static final long serialVersionUID = 1L;

    private final String code;
    private final String current;
    private final String suggestion;

    public ChangeRefused(String code, String message) {
        this(code, message, null, null);
    }

    public ChangeRefused(String code, String message, @Nullable String current, @Nullable String suggestion) {
        super(message);
        this.code = code;
        this.current = current;
        this.suggestion = suggestion;
    }

    public String code() {
        return code;
    }

    @Nullable
    public String current() {
        return current;
    }

    @Nullable
    public String suggestion() {
        return suggestion;
    }
}
