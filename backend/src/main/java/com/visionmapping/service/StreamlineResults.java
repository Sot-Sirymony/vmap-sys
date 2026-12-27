package com.visionmapping.service;

import com.visionmapping.dto.response.StreamlineResponses;
import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.StreamlineItem;
import com.visionmapping.entity.StreamlineReview;
import com.visionmapping.entity.StreamlineReviewResult;
import com.visionmapping.entity.TaskItem;
import com.visionmapping.entity.enums.AutomationChoice;
import com.visionmapping.entity.enums.StreamlineDecision;
import com.visionmapping.entity.enums.StreamlineStatus;
import com.visionmapping.entity.enums.WorkStatus;
import com.visionmapping.repository.StreamlineItemRepository;
import com.visionmapping.repository.StreamlineReviewRepository;
import com.visionmapping.repository.StreamlineReviewResultRepository;
import com.visionmapping.repository.TaskRepeatRuleRepository;
import com.visionmapping.security.Permission;
import com.visionmapping.security.PermissionService;
import com.visionmapping.service.support.CycleTimeCalculator;
import com.visionmapping.service.support.EntityLookup;
import com.visionmapping.service.support.GrowthClock;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * V45 (BRD 45): what Streamline reviews achieve.
 *
 * <ul>
 *   <li>FR-45-02: 90 days after a review is completed, its result is fixed.</li>
 *   <li>FR-45-03 and FR-45-04: the user's results, and the same, read-only, for their coach.</li>
 *   <li>FR-45-05: the product owner's report, counts only, with small groups hidden (NFR-45-04).</li>
 * </ul>
 */
@Service
@Transactional
@RequiredArgsConstructor
public class StreamlineResults {

    /** D-27-4: the follow-up window after which a review's result is fixed. */
    static final Duration RESULT_AFTER = Duration.ofDays(90);
    /** NFR-45-04: a breakdown covering fewer users than this is hidden. */
    public static final int MIN_GROUP = 5;
    static final List<Integer> REPORT_DAYS = List.of(30, 90, 365);

    private final StreamlineReviewRepository reviews;
    private final StreamlineItemRepository items;
    private final StreamlineReviewResultRepository results;
    private final TaskRepeatRuleRepository repeatRules;
    private final StreamlineReviewService reviewService;
    private final StreamlineGroundViews groundViews;
    private final PermissionService permissions;
    private final EntityLookup lookup;
    private final Clock clock;

    // ---------- FR-45-02: the 90-day result ----------

    /** The reviews completed at least 90 days ago that have no result yet. */
    @Transactional(readOnly = true)
    public List<Long> dueReviewIds() {
        Instant cutoff = Instant.now(clock).minus(RESULT_AFTER);
        return reviews.findByStatusAndCompletedAtBefore(StreamlineStatus.COMPLETED, cutoff).stream()
                .map(StreamlineReview::getId)
                .filter(id -> !results.existsByReview_Id(id))
                .toList();
    }

    /** Fixes one review's result. Safe to run twice: a review that has one is left alone (NFR-45-02). */
    public void snapshot(Long reviewId) {
        if (results.existsByReview_Id(reviewId)) {
            return;
        }
        StreamlineReview review = reviews.findById(reviewId).orElse(null);
        if (review == null || review.getStatus() != StreamlineStatus.COMPLETED || review.getCompletedAt() == null) {
            return;
        }
        List<StreamlineItem> all = items.findByReview_IdOrderByIdAsc(review.getId());
        reviewService.noteRestores(all);
        Instant completedAt = review.getCompletedAt();
        List<BigDecimal> cycles = all.stream()
                .filter(item -> !item.isStep())
                .map(StreamlineItem::getTask)
                .filter(task -> task.cycleTimeDays() != null && task.getCompletedAt().isAfter(completedAt))
                .map(TaskItem::cycleTimeDays)
                .toList();
        BigDecimal hoursRemoved = review.getBaselineHours().subtract(StreamlineReviewService.currentHours(all)).setScale(2, RoundingMode.HALF_UP);
        results.save(StreamlineReviewResult.builder()
                .review(review)
                .user(review.getUser())
                .snapshotDate(GrowthClock.today(clock, review.getUser()))
                .cutCount((int) all.stream().filter(StreamlineResults::cut).count())
                .broughtBackCount((int) all.stream().filter(StreamlineResults::broughtBack).count())
                .hoursRemoved(hoursRemoved)
                .baselineCycleDays(review.getBaselineCycleDays())
                .actualCycleDays(CycleTimeCalculator.median(cycles))
                .finishedTasks(cycles.size())
                .activeAutomations(activeAutomations(review.getUser().getId(), all))
                .build());
    }

    /** Repeat rules from the review still running, and Remind me items still open. */
    private int activeAutomations(Long userId, List<StreamlineItem> all) {
        int count = 0;
        for (StreamlineItem item : all) {
            if (item.getAutomation() == AutomationChoice.REPEAT && !item.isStep()
                    && repeatRules.findFirstBySourceTask_IdAndUser_IdAndActiveTrue(item.getTask().getId(), userId).isPresent()) {
                count++;
            } else if (item.getAutomation() == AutomationChoice.REMIND && !item.targetArchived() && !completed(item)) {
                count++;
            }
        }
        return count;
    }

    private static boolean completed(StreamlineItem item) {
        return (item.isStep() ? item.getStep().getStatus() : item.getTask().getStatus()) == WorkStatus.COMPLETED;
    }

    private static boolean cut(StreamlineItem item) {
        return item.getDecision() == StreamlineDecision.DELETE || item.getDecision() == StreamlineDecision.MERGE;
    }

    /** The summary's rule (D-27-5): restored, and not an item that was kept. */
    private static boolean broughtBack(StreamlineItem item) {
        return item.getRestoredAt() != null && item.getDecision() != StreamlineDecision.KEEP;
    }

    // ---------- FR-45-03 and FR-45-04: the user's results ----------

    /** FR-45-03: the signed-in user's results. */
    public StreamlineResponses.Results mine() {
        return resultsOf(lookup.userId());
    }

    /** FR-45-04: a participant's results; the caller has checked the coach may see them (D-27-10). */
    @Transactional(readOnly = true)
    public StreamlineResponses.Results resultsOf(Long userId) {
        Map<Long, StreamlineReviewResult> fixed = results.findByUser_Id(userId).stream()
                .collect(Collectors.toMap(result -> result.getReview().getId(), result -> result));
        int completed = 0;
        long cut = 0;
        long back = 0;
        BigDecimal hours = BigDecimal.ZERO;
        Map<String, Integer> outcomes = new HashMap<>();
        for (StreamlineReview review : reviews.findByUser_IdOrderByStartedAtDescIdDesc(userId)) {
            if (review.getStatus() != StreamlineStatus.COMPLETED) {
                continue;
            }
            completed++;
            StreamlineReviewResult result = fixed.get(review.getId());
            if (result != null) {
                cut += result.getCutCount();
                back += result.getBroughtBackCount();
                hours = hours.add(result.getHoursRemoved());
                outcomes.merge(result.outcome(), 1, Integer::sum);
            } else {
                // Still within 90 days: today's figures, which can still change.
                List<StreamlineItem> all = items.findByReview_IdOrderByIdAsc(review.getId());
                cut += all.stream().filter(StreamlineResults::cut).count();
                back += all.stream().filter(StreamlineResults::broughtBack).count();
                hours = hours.add(review.getBaselineHours().subtract(StreamlineReviewService.currentHours(all)));
            }
        }
        int withResult = fixed.size();
        // V82 (FR-82-23): the new answers tried in completed reviews, and the tests finished.
        StreamlineGroundViews.Counts ground = groundViews.counts(reviews.findByUser_IdOrderByStartedAtDescIdDesc(userId).stream()
                .filter(review -> review.getStatus() == StreamlineStatus.COMPLETED).toList());
        return new StreamlineResponses.Results(completed, withResult, completed - withResult, cut, back, cut - back,
                hours.setScale(2, RoundingMode.HALF_UP), outcomes.getOrDefault("FASTER", 0), outcomes.getOrDefault("SLOWER", 0),
                outcomes.getOrDefault("SAME", 0), outcomes.getOrDefault("NO_DATA", 0), ground.testsCreated(), ground.testsFinished());
    }

    // ---------- FR-45-05: the product owner's report ----------

    /**
     * FR-45-05: counts across every user, for holders of "View Streamline report".
     * No titles, codes or people (NFR-45-04, D-23-3). Origins and stages cover the
     * reviews started in the period; results cover those fixed in the period.
     */
    @Transactional(readOnly = true)
    public StreamlineResponses.Report report(int days) {
        AppUser viewer = lookup.currentUser();
        permissions.require(viewer, Permission.VIEW_STREAMLINE_REPORT, "You do not have permission to perform this action.");
        int period = REPORT_DAYS.contains(days) ? days : 90;
        Instant since = Instant.now(clock).minus(Duration.ofDays(period));
        List<StreamlineReview> all = reviews.findByStartedAtGreaterThanEqual(since);
        // V46 (FR-46-20): a cancelled review was a wrong click, not a start; it is counted on its own.
        long cancelled = all.stream().filter(review -> review.getStatus() == StreamlineStatus.CANCELLED).count();
        List<StreamlineReview> started = all.stream().filter(review -> review.getStatus() != StreamlineStatus.CANCELLED).toList();
        Set<Long> users = started.stream().map(StreamlineReviewService::ownerId).collect(Collectors.toSet());
        long completed = started.stream().filter(review -> review.getStatus() == StreamlineStatus.COMPLETED).count();
        long abandoned = started.stream().filter(review -> review.getStatus() == StreamlineStatus.ABANDONED).count();

        // Where reviews were started from; reviews before V45 have no origin.
        Map<String, List<StreamlineReview>> byOrigin = new LinkedHashMap<>();
        for (com.visionmapping.entity.enums.StreamlineOrigin origin : com.visionmapping.entity.enums.StreamlineOrigin.values()) {
            byOrigin.put(origin.name(), new ArrayList<>());
        }
        byOrigin.put("NOT_RECORDED", new ArrayList<>());
        for (StreamlineReview review : started) {
            byOrigin.get(review.getOrigin() == null ? "NOT_RECORDED" : review.getOrigin().name()).add(review);
        }
        List<StreamlineResponses.ReportRow> origins = new ArrayList<>();
        byOrigin.forEach((key, group) -> {
            if (!group.isEmpty()) {
                origins.add(row(key, group, group.size(),
                        group.stream().filter(review -> review.getStatus() == StreamlineStatus.COMPLETED).count()));
            }
        });

        // KPI-02: how many reviews reached each stage.
        List<StreamlineResponses.ReportRow> stages = new ArrayList<>();
        for (int stage = 1; stage <= StreamlineReview.STAGES; stage++) {
            int number = stage;
            List<StreamlineReview> reached = started.stream()
                    .filter(review -> review.getStatus() == StreamlineStatus.COMPLETED || review.getCurrentStage() >= number).toList();
            stages.add(row(String.valueOf(stage), reached, reached.size(), null));
        }

        // KPI-03 and KPI-04: the 90-day results fixed in the period.
        List<StreamlineReviewResult> fixed = results.findBySnapshotDateGreaterThanEqual(LocalDate.now(clock).minusDays(period));
        boolean resultsHidden = fixed.stream().map(result -> result.getUser().getId()).distinct().count() < MIN_GROUP;
        Map<String, Long> outcomes = fixed.stream().collect(Collectors.groupingBy(StreamlineReviewResult::outcome, Collectors.counting()));
        Long net = resultsHidden ? null : fixed.stream().mapToLong(result -> result.getCutCount() - (long) result.getBroughtBackCount()).sum();
        BigDecimal hours = resultsHidden ? null : fixed.stream().map(StreamlineReviewResult::getHoursRemoved)
                .reduce(BigDecimal.ZERO, BigDecimal::add).setScale(2, RoundingMode.HALF_UP);

        // KPI-05 and KPI-08: named owners in stage 1, and how often the add-back hint shows.
        Object[] owners = first(items.countOwners(since));
        long ownerUsers = number(owners, 0);
        Set<Long> completedUsers = started.stream().filter(review -> review.getStatus() == StreamlineStatus.COMPLETED)
                .map(StreamlineReviewService::ownerId).collect(Collectors.toSet());
        boolean methodHidden = ownerUsers < MIN_GROUP || completedUsers.size() < MIN_GROUP;
        long withHint = items.countCutPerCompletedReview(since).stream()
                .filter(cutRow -> StreamlineReviewService.addBackHint(number(cutRow, 1), number(cutRow, 2))).count();

        // V46 (FR-46-20): time to finish and refused "Done" presses, hidden like the method counts.
        List<StreamlineReview> finished = started.stream()
                .filter(review -> review.getStatus() == StreamlineStatus.COMPLETED && review.getCompletedAt() != null).toList();
        boolean uxHidden = completedUsers.size() < MIN_GROUP || finished.isEmpty();
        BigDecimal medianDays = uxHidden ? null : median(finished.stream()
                .map(review -> BigDecimal.valueOf(Duration.between(review.getStartedAt(), review.getCompletedAt()).toMinutes())
                        .divide(BigDecimal.valueOf(MINUTES_PER_DAY), 1, RoundingMode.HALF_UP))
                .toList());
        BigDecimal refused = uxHidden ? null : BigDecimal.valueOf(finished.stream().mapToLong(StreamlineReview::getRefusedCompletions).sum())
                .divide(BigDecimal.valueOf(finished.size()), 1, RoundingMode.HALF_UP);

        // V82 (FR-82-26): Boil it down, hidden like the other breakdowns.
        StreamlineGroundViews.Counts ground = groundViews.counts(started);
        boolean groundHidden = ground.users() < MIN_GROUP;

        return new StreamlineResponses.Report(period, users.size(), started.size(), completed, abandoned, origins, stages,
                resultsHidden, resultsHidden ? null : (long) fixed.size(), net, hours,
                resultsHidden ? null : outcomes.getOrDefault("FASTER", 0L),
                resultsHidden ? null : outcomes.getOrDefault("SLOWER", 0L),
                resultsHidden ? null : outcomes.getOrDefault("NO_DATA", 0L),
                methodHidden, methodHidden ? null : number(owners, 1), methodHidden ? null : number(owners, 2),
                methodHidden ? null : withHint, cancelled, medianDays, refused,
                groundHidden, groundHidden ? null : ground.withGround(), groundHidden ? null : ground.beliefsInherited(),
                groundHidden ? null : ground.testsCreated(), groundHidden ? null : ground.testsFinished());
    }

    private static final long MINUTES_PER_DAY = 24L * 60;

    /** The middle value, or the mean of the two middle values, to one decimal place. */
    static BigDecimal median(List<BigDecimal> values) {
        List<BigDecimal> sorted = values.stream().sorted().toList();
        int middle = sorted.size() / 2;
        BigDecimal value = sorted.size() % 2 == 1 ? sorted.get(middle)
                : sorted.get(middle - 1).add(sorted.get(middle)).divide(BigDecimal.valueOf(2), 1, RoundingMode.HALF_UP);
        return value.setScale(1, RoundingMode.HALF_UP);
    }

    /** NFR-45-04: a group with fewer than MIN_GROUP users shows no counts. */
    private static StreamlineResponses.ReportRow row(String key, List<StreamlineReview> group, long count, Long completedCount) {
        long groupUsers = group.stream().map(StreamlineReviewService::ownerId).filter(Objects::nonNull).distinct().count();
        if (groupUsers < MIN_GROUP) {
            return new StreamlineResponses.ReportRow(key, null, null, null, true);
        }
        return new StreamlineResponses.ReportRow(key, groupUsers, count, completedCount, false);
    }

    private static Object[] first(List<Object[]> rows) {
        return rows.isEmpty() || rows.get(0) == null ? new Object[3] : rows.get(0);
    }

    private static long number(Object[] row, int index) {
        return row.length > index && row[index] instanceof Number value ? value.longValue() : 0L;
    }
}
