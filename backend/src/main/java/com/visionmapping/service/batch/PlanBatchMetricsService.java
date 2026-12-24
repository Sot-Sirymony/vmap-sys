package com.visionmapping.service.batch;

import com.visionmapping.dto.response.PlanBatchResponses.BatchMetrics;
import com.visionmapping.dto.response.PlanBatchResponses.BatchWeek;
import com.visionmapping.entity.PlanBatch;
import com.visionmapping.entity.PlanBatchItem.FailureKind;
import com.visionmapping.entity.PlanBatchItem.State;
import com.visionmapping.repository.PlanBatchItemRepository;
import com.visionmapping.repository.PlanBatchItemRepository.Count;
import com.visionmapping.repository.PlanBatchRepository;
import java.time.Clock;
import java.time.DayOfWeek;
import java.time.Duration;
import java.time.LocalDate;
import java.time.temporal.TemporalAdjusters;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * V90 (FR-90-35): how batches go, by week, in numbers only. A week in which
 * fewer than 10 people ran a batch says only that, so no figure points at
 * anyone.
 */
@Service
@RequiredArgsConstructor
public class PlanBatchMetricsService {

    static final int MINIMUM_PEOPLE = 10;
    static final int WEEKS = 8;

    private final PlanBatchRepository batches;
    private final PlanBatchItemRepository items;
    private final Clock clock;

    @Transactional(readOnly = true)
    public BatchMetrics weekly() {
        LocalDate monday = LocalDate.now(clock).with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
        LocalDate first = monday.minusWeeks(WEEKS - 1L);
        Map<LocalDate, List<PlanBatch>> byWeek = new TreeMap<>(java.util.Comparator.reverseOrder());
        for (int week = 0; week < WEEKS; week++) {
            byWeek.put(monday.minusWeeks(week), new ArrayList<>());
        }
        for (PlanBatch batch : batches.findByApprovedAtGreaterThanEqual(first.atStartOfDay(clock.getZone()).toInstant())) {
            LocalDate day = LocalDate.ofInstant(batch.getApprovedAt(), clock.getZone());
            List<PlanBatch> week = byWeek.get(day.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY)));
            if (week != null) {
                week.add(batch);
            }
        }
        return new BatchMetrics(MINIMUM_PEOPLE, byWeek.entrySet().stream().map(entry -> week(entry.getKey(), entry.getValue())).toList());
    }

    private BatchWeek week(LocalDate start, List<PlanBatch> all) {
        if (all.stream().map(PlanBatch::getUserId).distinct().count() < MINIMUM_PEOPLE) {
            return new BatchWeek(start.toString(), true, null, null, null, null, Map.of(), null);
        }
        List<Count> counts = items.counts(all.stream().map(PlanBatch::getId).toList());
        long ran = counts.stream().filter(count -> count.state() != State.UNTICKED && count.state() != State.CANCELLED)
                .mapToLong(Count::items).sum();
        long saved = counts.stream().filter(count -> count.state() == State.DONE).mapToLong(Count::items).sum();
        long failed = counts.stream().filter(count -> count.state() == State.FAILED).mapToLong(Count::items).sum();
        Map<String, Long> failures = new TreeMap<>();
        for (Count count : counts) {
            FailureKind kind = count.failureKind();
            if (count.state() == State.FAILED && kind != null) {
                failures.merge(kind.name(), count.items(), Long::sum);
            }
        }
        double rate = saved + failed == 0 ? 1 : (double) saved / (saved + failed);
        return new BatchWeek(start.toString(), false, (long) all.size(), ran, saved, rate, failures, median(all));
    }

    private static Double median(List<PlanBatch> all) {
        List<Double> seconds = all.stream().filter(batch -> batch.getFinishedAt() != null && batch.getStartedAt() != null && batch.getRuns() == 1)
                .map(batch -> Duration.between(batch.getStartedAt(), batch.getFinishedAt()).toMillis() / 1000.0).sorted().toList();
        if (seconds.isEmpty()) {
            return null;
        }
        int middle = seconds.size() / 2;
        return seconds.size() % 2 == 1 ? seconds.get(middle) : (seconds.get(middle - 1) + seconds.get(middle)) / 2;
    }
}
