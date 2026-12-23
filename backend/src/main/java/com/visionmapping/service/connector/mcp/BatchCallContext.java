package com.visionmapping.service.connector.mcp;

import com.visionmapping.entity.ConnectorChange;
import java.util.function.Consumer;
import java.util.function.Supplier;
import org.jspecify.annotations.Nullable;

/**
 * V90 (FR-90-17, FR-90-30): while one item of a batch, or one call with a
 * request id, is saved, this says so. Every change made is then stored with the
 * batch and the request id, and collected here for the item's result.
 */
final class BatchCallContext {

    /** made is told each change while the work runs. */
    record Call(@Nullable String batchKey, @Nullable String requestId, Consumer<ConnectorChange> made) {
    }

    private static final ThreadLocal<Call> CURRENT = new ThreadLocal<>();

    private BatchCallContext() {
    }

    @Nullable
    static Call current() {
        return CURRENT.get();
    }

    static <T> T run(Call call, Supplier<T> work) {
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
