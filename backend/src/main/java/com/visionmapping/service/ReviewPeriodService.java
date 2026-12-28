package com.visionmapping.service;

import static com.visionmapping.entity.HideableEntity.inView;
import com.visionmapping.dto.response.ReviewPeriodResponse;
import com.visionmapping.dto.response.ReviewResponse;
import com.visionmapping.dto.response.ReviewPeriodResponse.ReviewMissingItem;
import com.visionmapping.dto.response.ReviewPeriodResponse.ReviewPeriodItem;
import com.visionmapping.dto.response.ReviewPeriodResponse.ReviewWaitingRequest;
import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.CommunicationMessage;
import com.visionmapping.entity.Dream;
import com.visionmapping.entity.Helper;
import com.visionmapping.entity.Obstacle;
import com.visionmapping.entity.ObstacleHelper;
import com.visionmapping.entity.TaskItem;
import com.visionmapping.entity.VisionStep;
import com.visionmapping.entity.enums.ReviewItemKind;
import com.visionmapping.entity.enums.ReviewType;
import com.visionmapping.entity.enums.WorkStatus;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.repository.CommunicationMessageRepository;
import com.visionmapping.repository.ObstacleRepository;
import com.visionmapping.repository.SelfAssessmentItemRepository;
import com.visionmapping.repository.TaskItemRepository;
import com.visionmapping.repository.VisionStepRepository;
import com.visionmapping.service.support.EntityLookup;
import com.visionmapping.service.support.GrowthClock;
import com.visionmapping.service.support.ObstacleNextStep;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.TemporalAdjusters;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * V81 (FR-81-02, D-81-2): a review's period read from the plan. Completed work
 * is of the period (in the user's own time zone); stuck, overdue and waiting
 * work is as it stands today, since that is what next week starts from. Every
 * read is scoped to the caller.
 */
@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class ReviewPeriodService {

    static final String WEEKLY_OR_MONTHLY = "Only a weekly or monthly review has a period.";

    private final EntityLookup lookup;
    private final GrowthClock growthClock;
    private final TaskItemRepository tasks;
    private final VisionStepRepository steps;
    private final ObstacleRepository obstacles;
    private final CommunicationMessageRepository messages;
    private final SelfAssessmentItemRepository selfAssessment;
    private final com.visionmapping.repository.ReviewRepository reviews;
    private final ReviewLinks links;
    private final com.visionmapping.mapper.VisionMappingMapper mapper;
    private final com.visionmapping.service.support.WaitingRequests waitingRequests;

    /** The period of a weekly or monthly review that holds {@code date} (today when left out). */
    public ReviewPeriodResponse period(ReviewType type, @Nullable LocalDate date) {
        AppUser user = lookup.currentUser();
        ZoneId zone = growthClock.zoneOf(user);
        LocalDate today = growthClock.today(user);
        LocalDate day = date != null ? date : today;
        LocalDate start;
        LocalDate end;
        if (type == ReviewType.WEEKLY) {
            start = GrowthClock.weekStart(day);
            end = start.plusDays(6);
        } else if (type == ReviewType.MONTHLY) {
            start = day.withDayOfMonth(1);
            end = day.with(TemporalAdjusters.lastDayOfMonth());
        } else {
            throw new BusinessRuleException(WEEKLY_OR_MONTHLY);
        }
        Long userId = user.getId();
        return new ReviewPeriodResponse(type.name(), start, end, completed(userId, zone, start, end), stuck(userId, today),
                List.of(), waiting(userId, today), type == ReviewType.MONTHLY ? missing(userId) : List.of(),
                type == ReviewType.WEEKLY ? previous(userId, start) : null)
                .withOverdue(overdue(userId, today));
    }

    /** V108 (FR-108-09): the finished review of the week before, which this one starts from. */
    private @Nullable ReviewResponse previous(Long userId, LocalDate weekStart) {
        return reviews.findFirstByUser_IdAndReviewTypeAndWeekStartAndArchivedFalseAndDraftFalseOrderByReviewDateDescIdDesc(
                userId, ReviewType.WEEKLY, weekStart.minusWeeks(1)).map(review -> links.withLinks(review, mapper::toResponse)).orElse(null);
    }

    private List<ReviewPeriodItem> completed(Long userId, ZoneId zone, LocalDate start, LocalDate end) {
        Instant from = start.atStartOfDay(zone).toInstant();
        Instant to = end.plusDays(1).atStartOfDay(zone).toInstant();
        List<Done> done = new ArrayList<>();
        inView(steps.findCompletedBetween(userId, from, to)).forEach(step -> done.add(new Done(step.getCompletedAt(), item(step, null, null))));
        inView(tasks.findCompletedBetween(userId, from, to)).forEach(task -> done.add(new Done(task.getCompletedAt(), item(task, null, null))));
        done.sort(Comparator.comparing(Done::at));
        return done.stream().map(Done::item).toList();
    }

    private List<ReviewPeriodItem> stuck(Long userId, LocalDate today) {
        Map<String, ReviewPeriodItem> stuck = new LinkedHashMap<>();
        for (Obstacle obstacle : obstacles.findOpenWithAnchor(userId)) {
            TaskItem task = obstacle.getRelatedTask();
            VisionStep step = obstacle.getRelatedStep();
            if (task != null && task.isInView() && isOpen(task.isArchived(), task.getStatus())) {
                stuck.putIfAbsent(key(ReviewItemKind.TASK, task.getId()), withNextStep(item(task, obstacle.getTitle(), obstacle.getId()), obstacle, today));
            } else if (task == null && step != null && step.isInView() && isOpen(step.isArchived(), step.getStatus())) {
                stuck.putIfAbsent(key(ReviewItemKind.STEP, step.getId()), withNextStep(item(step, obstacle.getTitle(), obstacle.getId()), obstacle, today));
            }
        }
        for (TaskItem task : inView(tasks.findByUser_IdAndArchivedFalseAndStatus(userId, WorkStatus.BLOCKED))) {
            stuck.putIfAbsent(key(ReviewItemKind.TASK, task.getId()), item(task, task.getBlockerReason(), null));
        }
        for (VisionStep step : inView(steps.findByUser_IdAndArchivedFalseAndStatus(userId, WorkStatus.BLOCKED))) {
            stuck.putIfAbsent(key(ReviewItemKind.STEP, step.getId()), item(step, null, null));
        }
        return List.copyOf(stuck.values());
    }

    private List<ReviewPeriodItem> overdue(Long userId, LocalDate today) {
        return inView(tasks.findByUser_IdAndArchivedFalseAndDueDateBeforeAndStatusNotOrderByDueDateAscIdAsc(userId, today, WorkStatus.COMPLETED))
                .stream().filter(task -> !task.isResting()).map(task -> item(task, null, null)).toList();
    }

    /** FR-81-19: important gaps with no way to cover them, then open obstacles with no helper. */
    private List<ReviewMissingItem> missing(Long userId) {
        List<ReviewMissingItem> missing = new ArrayList<>();
        selfAssessment.findUncoveredGaps(userId).stream().filter(gap -> gap.getDream().isInView()).forEach(gap -> missing.add(
                new ReviewMissingItem("GAP", gap.getId(), gap.getDescription(), gap.getDream().getId(), gap.getDream().getTitle())));
        obstacles.findOpenWithoutHelper(userId).stream()
                .filter(obstacle -> !com.visionmapping.service.support.HiddenAnchors.isOnHidden(obstacle)).forEach(obstacle -> {
            Dream dream = obstacle.getRelatedDream();
            missing.add(new ReviewMissingItem("OBSTACLE", obstacle.getId(), obstacle.getTitle(),
                    dream == null ? null : dream.getId(), dream == null ? null : dream.getTitle()));
        });
        return missing;
    }

    /** V106 (FR-106-12): one line for each request that waits, on its latest message. */
    private List<ReviewWaitingRequest> waiting(Long userId, LocalDate today) {
        return waitingRequests.all(userId).stream()
                .filter(request -> request.waiting() && request.message() != null)
                .sorted(java.util.Comparator
                        .comparing((com.visionmapping.service.support.WaitingRequests.Request request) -> request.dueOn(),
                                java.util.Comparator.nullsLast(java.util.Comparator.naturalOrder()))
                        .thenComparing(request -> request.message().getId()))
                .map(request -> {
                    CommunicationMessage message = request.message();
                    return new ReviewWaitingRequest(message.getId(), message.getSubject(),
                            message.getPartner() == null ? null : message.getPartner().getId(),
                            message.getPartner() == null ? null : message.getPartner().getName(),
                            message.getStatus().name(), request.dueOn(), request.isDue(today));
                })
                .toList();
    }

    private static boolean isOpen(boolean archived, @Nullable WorkStatus status) {
        return !archived && status != WorkStatus.COMPLETED;
    }

    /** FR-81-10 with V80: the stuck line says the obstacle's one next step, as the Obstacles page does. */
    private ReviewPeriodItem withNextStep(ReviewPeriodItem item, Obstacle obstacle, LocalDate today) {
        ObstacleNextStep.Step next = ObstacleNextStep.of(obstacle, today, waitingRequests.on(obstacle));
        if (next == null) {
            return item;
        }
        @Nullable String helperName = next.helperId() == null ? null : obstacle.getHelperLinks().stream()
                .map(ObstacleHelper::getHelper)
                .filter(helper -> next.helperId().equals(helper.getId()))
                .map(Helper::getName)
                .findFirst().orElse(null);
        return item.withNextStep(next.kind().name(), helperName);
    }

    private static String key(ReviewItemKind kind, Long id) {
        return kind.name() + ":" + id;
    }

    private static ReviewPeriodItem item(TaskItem task, @Nullable String reason, @Nullable Long obstacleId) {
        return new ReviewPeriodItem(ReviewItemKind.TASK.name(), task.getId(), task.getCode(), task.getTitle(), name(task.getStatus()),
                task.getDueDate(), blankToNull(reason), obstacleId, line(task.getCode(), task.getTitle()), null, null);
    }

    private static ReviewPeriodItem item(VisionStep step, @Nullable String reason, @Nullable Long obstacleId) {
        return new ReviewPeriodItem(ReviewItemKind.STEP.name(), step.getId(), step.getCode(), step.getTitle(), name(step.getStatus()),
                step.getTargetDate(), blankToNull(reason), obstacleId, line(step.getCode(), step.getTitle()), null, null);
    }

    /** FR-81-04: the line saved in the review's text when the item is ticked. */
    static String line(@Nullable String code, String title) {
        return code == null || code.isBlank() ? title : code + " " + title;
    }

    private static @Nullable String name(@Nullable WorkStatus status) {
        return status == null ? null : status.name();
    }

    private static @Nullable String blankToNull(@Nullable String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private record Done(Instant at, ReviewPeriodItem item) {
    }
}
