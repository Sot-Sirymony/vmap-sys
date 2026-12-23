package com.visionmapping.service.batch;

import com.visionmapping.dto.response.PlanBatchResponses.PlanBatchView;
import com.visionmapping.dto.response.PlanBatchResponses.BatchCounts;
import com.visionmapping.dto.response.PlanBatchResponses.BatchPart;
import com.visionmapping.dto.response.PlanBatchResponses.BatchRow;
import com.visionmapping.entity.PlanBatch;
import com.visionmapping.entity.PlanBatchItem;
import com.visionmapping.entity.PlanBatchItem.FailureKind;
import com.visionmapping.entity.PlanBatchItem.State;
import com.visionmapping.repository.PlanBatchItemRepository;
import com.visionmapping.repository.PlanBatchItemRepository.Count;
import com.visionmapping.service.connector.mcp.ConnectorUndoService;
import java.time.Clock;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Predicate;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/** V90 (FR-90-07, FR-90-24, FR-90-28): a batch as the app shows it. */
@Component
@RequiredArgsConstructor
class PlanBatchViews {

    /** The order of the plan, for the title. */
    private static final List<String> KINDS = List.of("AREA", "DREAM", "GOAL", "STEP", "TASK");

    private final PlanBatchItemRepository items;
    private final PlanBatchPerson json;
    private final Clock clock;

    PlanBatchView full(PlanBatch batch) {
        List<PlanBatchItem> all = items.findByBatchIdOrderByRowNo(batch.getId());
        List<Count> counts = all.stream().map(item -> new Count(batch.getId(), item.getAction(), item.getKind(), item.getState(),
                item.getFailureKind(), 1)).toList();
        return batch(batch, counts, all.stream().map(item -> row(batch, item)).toList());
    }

    List<PlanBatchView> list(List<PlanBatch> batches) {
        if (batches.isEmpty()) {
            return List.of();
        }
        Map<Long, List<Count>> counts = items.counts(batches.stream().map(PlanBatch::getId).toList()).stream()
                .collect(Collectors.groupingBy(Count::batchId));
        return batches.stream().map(batch -> batch(batch, counts.getOrDefault(batch.getId(), List.of()), List.of())).toList();
    }

    private PlanBatchView batch(PlanBatch batch, List<Count> counts, List<BatchRow> rows) {
        Instant now = clock.instant();
        boolean expired = batch.getState() == PlanBatch.State.PLANNED && batch.getExpiresAt().isBefore(now);
        boolean ended = batch.getState() == PlanBatch.State.DONE || batch.getState() == PlanBatch.State.PARTLY_DONE;
        long again = sum(counts, count -> retryable(count.state(), count.failureKind()));
        long done = sum(counts, count -> count.state() == State.DONE);
        boolean undoable = (ended || batch.getState() == PlanBatch.State.CANCELLED) && done > 0 && batch.getUndoneAt() == null
                && batch.getApprovedAt() != null && batch.getApprovedAt().isAfter(now.minus(ConnectorUndoService.UNDO_WINDOW));
        return new PlanBatchView(batch.getBatchKey(), batch.getSource().name(), batch.getTitle(), parts(counts),
                (expired ? PlanBatch.State.EXPIRED : batch.getState()).name(), batch.getCreatedAt(), batch.getExpiresAt(),
                batch.getFinishedAt(),
                new BatchCounts(sum(counts, count -> true), sum(counts, count -> count.state() == State.READY),
                        sum(counts, count -> count.state().open()), done, sum(counts, count -> count.state() == State.SKIPPED),
                        sum(counts, count -> count.state() == State.FAILED), sum(counts, count -> count.state() == State.UNTICKED),
                        sum(counts, count -> count.state() == State.CANCELLED)),
                rows, batch.getConversationId(), batch.getSummaryMessageId(), ended && again > 0 && batch.getUndoneAt() == null, undoable,
                batch.getUndoneAt() != null, PlanBatchQueue.MAX_TRIES);
    }

    /** FR-90-22: a wrong input is tried again only after it is changed; everything else that failed may be. */
    static boolean retryable(State state, FailureKind failure) {
        return state == State.FAILED && failure != FailureKind.FIX_INPUT
                || state == State.SKIPPED && failure != null;
    }

    private static long sum(List<Count> counts, Predicate<Count> which) {
        return counts.stream().filter(which).mapToLong(Count::items).sum();
    }

    /** The parts of the title: what the batch adds and changes, plan kinds first; refused and unticked rows are not in it. */
    static List<BatchPart> parts(List<Count> counts) {
        Map<String, BatchPart> parts = new LinkedHashMap<>();
        List<Count> ordered = new ArrayList<>(counts);
        ordered.sort(java.util.Comparator.comparingInt((Count count) -> "ADD".equals(count.action()) ? 0 : 1)
                .thenComparingInt(count -> KINDS.contains(count.kind()) ? KINDS.indexOf(count.kind()) : KINDS.size()));
        for (Count count : ordered) {
            boolean there = count.state() == State.SKIPPED && count.failureKind() == null;
            if (count.state() != State.UNTICKED && !there) {
                parts.merge(count.action() + " " + count.kind(), new BatchPart(count.action(), count.kind(), count.items()),
                        (one, more) -> new BatchPart(one.action(), one.kind(), one.count() + more.count()));
            }
        }
        return List.copyOf(parts.values());
    }

    /** English words for the title, such as "Add 1 dream, 4 goals and 12 steps"; the app has its own in Khmer. */
    static String title(List<BatchPart> parts) {
        Map<String, List<String>> words = new LinkedHashMap<>();
        for (BatchPart part : parts) {
            String kind = PlanBatchPlanner.label(part.kind());
            words.computeIfAbsent(verb(part.action()), key -> new ArrayList<>())
                    .add(part.count() + " " + (part.count() == 1 ? kind : plural(kind)));
        }
        String text = words.entrySet().stream().map(entry -> entry.getKey() + " " + joined(entry.getValue()))
                .collect(Collectors.joining(", "));
        String title = text.isEmpty() ? "No changes" : text.substring(0, 1).toUpperCase(java.util.Locale.ROOT) + text.substring(1);
        return title.length() <= 300 ? title : title.substring(0, 299) + "…";
    }

    private static String verb(String action) {
        return switch (action) {
            case "ADD" -> "add";
            case "MOVE" -> "move";
            case "SHIFT" -> "shift the dates of";
            case "ARCHIVE" -> "archive";
            case "RESTORE" -> "restore";
            default -> "change";
        };
    }

    private static String plural(String kind) {
        return kind.endsWith("y") && !kind.endsWith("day") ? kind.substring(0, kind.length() - 1) + "ies" : kind + "s";
    }

    private static String joined(List<String> words) {
        return words.size() == 1 ? words.get(0)
                : String.join(", ", words.subList(0, words.size() - 1)) + " and " + words.get(words.size() - 1);
    }

    private BatchRow row(PlanBatch batch, PlanBatchItem item) {
        PlanBatchPlanner.Shown shown = json.read(item.getShown(), PlanBatchPlanner.Shown.class);
        boolean canTick = batch.getState() == PlanBatch.State.PLANNED && item.getState() == State.READY;
        return new BatchRow(item.getRowNo(), shown.parentRow(), shown.parent(), item.getAction(), item.getKind(), shown.title(), shown.target(),
                shown.fields(), shown.note(), item.getState().name(), item.getTries(),
                item.getFailureKind() == null ? null : item.getFailureKind().name(), item.getMessage(), item.getResultCode(),
                item.getResultPath(), canTick);
    }
}
