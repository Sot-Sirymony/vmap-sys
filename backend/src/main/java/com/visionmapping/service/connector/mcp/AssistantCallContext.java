package com.visionmapping.service.connector.mcp;

import java.util.Set;
import java.util.function.Supplier;
import org.jspecify.annotations.Nullable;

/**
 * V83 (FR-83-01, FR-83-13): while the in-app assistant runs a tool, this says
 * so. The tools then check the person's assistant permissions in place of a
 * connection's scopes, and the change log names "VMS assistant" with the
 * conversation and reply the change came from.
 */
public final class AssistantCallContext {

    public static final String APP_NAME = "VMS assistant";

    public record Call(Set<String> scopes, @Nullable Long conversationId, @Nullable Long messageId) {
        public Call {
            scopes = com.visionmapping.util.Copies.set(scopes);
        }
    }

    private static final ThreadLocal<Call> CURRENT = new ThreadLocal<>();

    private AssistantCallContext() {
    }

    @Nullable
    public static Call current() {
        return CURRENT.get();
    }

    public static <T> T run(Call call, Supplier<T> work) {
        Call before = CURRENT.get();
        CURRENT.set(call);
        try {
            return work.get();
        } finally {
            if (before == null) {
                CURRENT.remove();
            } else {
                CURRENT.set(before);
            }
        }
    }
}
