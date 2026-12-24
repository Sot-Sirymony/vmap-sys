package com.visionmapping.dto.response;

import com.visionmapping.dto.response.AssistantResponses.Field;
import com.visionmapping.util.Copies;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import org.jspecify.annotations.Nullable;

/** V90: a batch of plan changes, for the chat's cards, Account → AI and the admin's counts. */
public final class PlanBatchResponses {

    private PlanBatchResponses() {
    }

    /** One part of the title, such as ADD 12 STEP; the app puts it into words. */
    public record BatchPart(String action, String kind, long count) {
    }

    /**
     * One change (FR-90-07, FR-90-24). parentRow is the row of its new parent,
     * parent the code and title of one already in the plan. code and path are
     * set once it is saved, or for the item it matches. canTick is false for a
     * refused or skipped row.
     */
    public record BatchRow(int row, @Nullable Integer parentRow, @Nullable String parent, String action, String kind,
                      @Nullable String title, @Nullable String target, List<Field> fields, @Nullable String note,
                      String state, int tries, @Nullable String failureKind, @Nullable String message,
                      @Nullable String code, @Nullable String path, boolean canTick) {
        public BatchRow {
            fields = Copies.list(fields);
        }
    }

    public record BatchCounts(long total, long ready, long open, long done, long skipped, long failed, long unticked, long cancelled) {
    }

    /** rows is empty in a list. summaryMessageId is the assistant's end message (FR-90-25). */
    public record PlanBatchView(String id, String source, String title, List<BatchPart> parts, String state, Instant createdAt,
                        Instant expiresAt, @Nullable Instant finishedAt, BatchCounts counts, List<BatchRow> rows,
                        @Nullable Long conversationId, @Nullable Long summaryMessageId, boolean canRetry, boolean canUndo,
                        boolean undone, int maxTries) {
        public PlanBatchView {
            parts = Copies.list(parts);
            rows = Copies.list(rows);
        }
    }

    /** FR-90-26: what Undo all put back, and the items it could not, with why. */
    public record BatchUndone(int undone, List<String> notUndone, PlanBatchView batch) {
        public BatchUndone {
            notUndone = Copies.list(notUndone);
        }
    }

    /**
     * FR-90-35: one week, in numbers only. Every figure but the week is null
     * while fewer than 10 people ran a batch that week.
     */
    public record BatchWeek(String weekStart, boolean withheld, @Nullable Long batches, @Nullable Long items, @Nullable Long saved,
                       @Nullable Double successRate, Map<String, Long> failures, @Nullable Double medianSeconds) {
        public BatchWeek {
            failures = Copies.map(failures);
        }
    }

    public record BatchMetrics(int minimumPeople, List<BatchWeek> weeks) {
        public BatchMetrics {
            weeks = Copies.list(weeks);
        }
    }
}
