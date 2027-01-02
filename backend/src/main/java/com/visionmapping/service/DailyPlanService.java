package com.visionmapping.service;

import static com.visionmapping.entity.HideableEntity.inView;
import com.visionmapping.dto.response.AttitudeCheckInResponse;
import com.visionmapping.dto.response.DailyPlanResponse.Item;
import com.visionmapping.dto.response.DailyPlanResponse.ItemRef;
import com.visionmapping.dto.response.DailyPlanResponse.Kind;
import com.visionmapping.dto.response.DailyPlanResponse;
import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.Dream;
import com.visionmapping.entity.Review;
import com.visionmapping.entity.TaskItem;
import com.visionmapping.entity.VisionStep;
import com.visionmapping.entity.enums.DreamStatus;
import com.visionmapping.entity.enums.ReviewType;
import com.visionmapping.entity.enums.WorkStatus;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.exception.ResourceNotFoundException;
import com.visionmapping.mapper.VisionMappingMapper;
import com.visionmapping.repository.AttitudeCheckInRepository;
import com.visionmapping.repository.DreamRepository;
import com.visionmapping.repository.DreamReviewRhythmRepository;
import com.visionmapping.repository.ReviewRepository;
import com.visionmapping.repository.TaskItemRepository;
import com.visionmapping.repository.VisionStepRepository;
import com.visionmapping.service.support.ArchiveFilter;
import com.visionmapping.service.support.EntityLookup;
import com.visionmapping.util.Copies;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Optional;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.Comparator;
import com.visionmapping.service.support.GrowthClock;
import java.util.List;
import java.util.stream.Stream;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * FR-67 and FR-70: the day's work. Only steps and tasks due on the date or
 * overdue appear (AC-04). Completed work is done and paused work is on hold by
 * the user's own choice, so neither asks for attention today.
 */
@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class DailyPlanService {

    private static final List<WorkStatus> NOT_ACTIONABLE = List.of(WorkStatus.COMPLETED, WorkStatus.PAUSED);
    private static final int WEEKLY_REVIEW_INTERVAL_DAYS = 7;
    private static final int NEXT_DUE_CANDIDATES = 5;

    private final EntityLookup lookup;
    private final VisionMappingMapper mapper;
    private final VisionStepRepository visionStepRepository;
    private final TaskItemRepository taskItemRepository;
    private final AttitudeCheckInRepository attitudeCheckInRepository;
    private final ReviewRepository reviewRepository;
    private final ReviewLinks reviewLinks;
    private final HabitService habitService;
    private final StreamlineReminders streamlineReminders;
    private final TodayInMotion inMotion;
    private final ActivityService activityService;
    private final ReviewRhythmService reviewRhythms;
    private final DreamReviewRhythmRepository rhythmRepository;
    private final DreamRepository dreamRepository;
    private final Clock personClock;

    public DailyPlanResponse planFor(LocalDate date) {
        return planFor(date, null);
    }

    /**
     * V111 (BR-111-1): the person's saved zone decides what "Done today" covers.
     * {@code timeZone} is what clients before V111 send (V52, FR-52-22); they
     * keep their answer.
     */
    public DailyPlanResponse planFor(LocalDate date, @Nullable String timeZone) {
        return plan(date, timeZone, true);
    }

    /** V159 (FR-159-06): the plan for the cache, which never holds the private texts, so they are not read for it. */
    public DailyPlanResponse sharedPlanFor(LocalDate date, @Nullable String timeZone) {
        return plan(date, timeZone, false);
    }

    private DailyPlanResponse plan(LocalDate date, @Nullable String timeZone, boolean withPrivate) {
        Long userId = lookup.userId();
        List<Item> items = itemsFor(userId, date);
        AttitudeCheckInResponse attitude = withPrivate
                ? attitudeCheckInRepository.findByUser_IdAndCheckInDate(userId, date).map(mapper::toResponse).orElse(null)
                : null;
        LocalDate lastWeeklyReview = lastWeeklyReview(userId);
        Optional<Review> planned = reviewOfWeekBefore(userId, date);
        ZoneId zone = zoneFor(timeZone);
        // V55 (FR-55-03): Late and Due today leave out what is in Focus, Stuck or Waiting.
        TodayInMotion.Day day = inMotion.build(lookup.currentUser(), date, zone);
        return new DailyPlanResponse(date, items, attitude, habitService.listHabits(date, ArchiveFilter.ACTIVE_ONLY),
                weeklyReviewDue(userId, date, lastWeeklyReview), lastWeeklyReview,
                visionStepRepository.countOpenWithoutDate(userId),
                streamlineReminders.dueFor(userId, date),
                day.late(), day.dueToday(), doneOn(userId, date, zone), nextDue(userId, date),
                dailyReviewId(userId, date), day.groups(), day.load(), day.week(), day.focusPlanned(), day.yesterdayFocus(),
                daysSinceActivity(zone, date), planned.map(reviewLinks::topItemsOf).orElse(List.of()),
                withPrivate ? planned.map(Review::getNextWeekFocus).orElse(null) : null, day.dayHours(), day.comingDays(),
                dreamRepository.countByUser_IdAndArchivedFalseAndStatus(userId, DreamStatus.PAUSED), 0);
    }

    /** V130 (FR-130-26): the private texts of a day's plan, read live for a cached plan. */
    @Transactional(readOnly = true)
    public DailyPlanResponse privatePartOf(DailyPlanResponse plan) {
        Long userId = lookup.userId();
        return plan.withPrivate(
                attitudeCheckInRepository.findByUser_IdAndCheckInDate(userId, plan.date()).map(mapper::toResponse).orElse(null),
                reviewOfWeekBefore(userId, plan.date()).map(Review::getNextWeekFocus).orElse(null));
    }

    /**
     * V81 (FR-81-22, D-81-3), V108 (FR-108-07): the finished weekly review of the
     * week before the date's week. Its top three and its focus show for the week
     * they were chosen for and no longer after it.
     */
    private Optional<Review> reviewOfWeekBefore(Long userId, LocalDate date) {
        LocalDate lastWeek = GrowthClock.weekStart(date).minusWeeks(1);
        return reviewRepository
                .findFirstByUser_IdAndReviewTypeAndWeekStartAndArchivedFalseAndDraftFalseOrderByReviewDateDescIdDesc(userId, ReviewType.WEEKLY, lastWeek);
    }

    /**
     * V71 (FR-71-09, Q-71-02): Today visits are not recorded, so Catch up reads
     * "away" as no plan activity, the same measure reminders and coaches use.
     */
    private long daysSinceActivity(ZoneId zone, LocalDate date) {
        LocalDate last = activityService.lastActivity(lookup.currentUser()).atZone(zone).toLocalDate();
        return Math.max(0, ChronoUnit.DAYS.between(last, date));
    }

    /**
     * V55 (FR-55-06, FR-55-07): saves the day's Focus, up to three of the
     * user's own steps or tasks in order. Another user's item answers 404
     * (NFR-55-05). Focus never changes an item (BR-55-04).
     */
    @Transactional
    public void saveFocus(LocalDate date, List<ItemRef> items) {
        List<ItemRef> distinct = items.stream().distinct().toList();
        if (distinct.size() > 3) {
            throw new BusinessRuleException("Choose up to three items to focus on.");
        }
        if (inMotion.ownedCount(lookup.userId(), distinct) != distinct.size()) {
            throw new ResourceNotFoundException("Item not found");
        }
        inMotion.saveFocus(lookup.currentUser(), date, distinct);
    }

    /** V52 (FR-52-04): steps and tasks completed on the date, earliest first. */
    private List<Item> doneOn(Long userId, LocalDate date, ZoneId zone) {
        Instant from = date.atStartOfDay(zone).toInstant();
        Instant to = date.plusDays(1).atStartOfDay(zone).toInstant();
        return Stream.concat(
                        inView(visionStepRepository.findCompletedBetween(userId, from, to)).stream()
                                .map(step -> new Done(step.getCompletedAt(), toItem(step, date))),
                        inView(taskItemRepository.findCompletedBetween(userId, from, to)).stream()
                                .map(task -> new Done(task.getCompletedAt(), toItem(task, date))))
                .sorted(Comparator.comparing(Done::at))
                .map(Done::item)
                .toList();
    }

    private record Done(Instant at, Item item) {
    }

    /** V52 (FR-52-16): the earliest open item due after the date; on a tie, the most important. */
    @Nullable
    private Item nextDue(Long userId, LocalDate date) {
        PageRequest firstFew = PageRequest.of(0, NEXT_DUE_CANDIDATES);
        return Stream.concat(
                        visionStepRepository.findDueAfter(userId, date, NOT_ACTIONABLE, firstFew).stream().map(step -> toItem(step, date)),
                        taskItemRepository.findDueAfter(userId, date, NOT_ACTIONABLE, firstFew).stream().map(task -> toItem(task, date)))
                .min(Comparator.comparing(Item::dueDate)
                        .thenComparing(Comparator.comparing(Item::priority).reversed())
                        .thenComparing(Item::title))
                .orElse(null);
    }

    @Nullable
    private Long dailyReviewId(Long userId, LocalDate date) {
        return reviewRepository
                .findFirstByUser_IdAndReviewTypeAndArchivedFalseAndReviewDateGreaterThanEqualAndReviewDateLessThanOrderByReviewDateDesc(
                        userId, ReviewType.DAILY, date.atStartOfDay(), date.plusDays(1).atStartOfDay())
                .map(Review::getId)
                .orElse(null);
    }

    private ZoneId zoneFor(@Nullable String timeZone) {
        if (timeZone != null && !timeZone.isBlank() && GrowthClock.isKnownZone(timeZone)) {
            return ZoneId.of(timeZone);
        }
        return GrowthClock.zone(personClock, lookup.currentUser());
    }

    /** V87 (FR-87-04): the day's Focus items that are still open, in the person's order, for the morning reminder. */
    public List<Item> openFocusFor(AppUser user, LocalDate date) {
        return inMotion.openFocus(user.getId(), date, GrowthClock.zone(personClock, user));
    }

    /** V132 (FR-132-19): the open steps and tasks of the day in the groups of Today, each once, for the assistant's records. */
    public DayGroups groupsFor(AppUser user, LocalDate date) {
        TodayInMotion.Day day = inMotion.build(user, date, GrowthClock.zone(personClock, user));
        DailyPlanResponse.Groups groups = day.groups();
        return new DayGroups(groups.focus(), groups.stuck(), groups.waiting(), day.late(), day.dueToday(), groups.inProgress(),
                groups.comingUp());
    }

    /** V132: the groups of Your day, in the order Today shows them. */
    public record DayGroups(List<Item> focus, List<Item> stuck, List<Item> waiting, List<Item> late, List<Item> dueToday,
                            List<Item> inProgress, List<Item> comingUp) {
        public DayGroups {
            focus = Copies.list(focus);
            stuck = Copies.list(stuck);
            waiting = Copies.list(waiting);
            late = Copies.list(late);
            dueToday = Copies.list(dueToday);
            inProgress = Copies.list(inProgress);
            comingUp = Copies.list(comingUp);
        }
    }

    /** Takes the user explicitly because the reminder job runs with nobody signed in. */
    public List<Item> itemsFor(Long userId, LocalDate date) {
        return Stream.concat(
                        inView(visionStepRepository.findDueForDailyPlan(userId, date, NOT_ACTIONABLE)).stream().map(step -> toItem(step, date)),
                        inView(taskItemRepository.findDueForDailyPlan(userId, date, NOT_ACTIONABLE)).stream().map(task -> toItem(task, date)))
                .sorted(Comparator.comparing(Item::priority).reversed()
                        .thenComparing(Item::dueDate)
                        .thenComparing(Item::title))
                .toList();
    }

    /**
     * V76 (FR-76-41, D-76-7): with a weekly review day on any active dream, due from that day until the review is
     * written; without one, seven days after the last. A weekly review that names no dream looks back at every dream.
     * V99 (D-99-5, BR-99-3): never before the person has a dream, and the first one seven days after the first dream.
     */
    public boolean weeklyReviewDueFor(Long userId, LocalDate date) {
        return weeklyReviewDue(userId, date, lastWeeklyReview(userId));
    }

    private boolean weeklyReviewDue(Long userId, LocalDate date, @Nullable LocalDate lastReview) {
        LocalDate firstDream = firstDreamSaved(userId);
        if (firstDream == null || (lastReview == null && firstDream.plusDays(WEEKLY_REVIEW_INTERVAL_DAYS).isAfter(date))) {
            return false;
        }
        boolean chosen = rhythmRepository.findByUser_IdAndDream_ArchivedFalse(userId).stream().anyMatch(rhythm -> rhythm.getWeeklyDay() != null);
        if (!chosen) {
            return weeklyReviewDue(lastReview, date);
        }
        return reviewRhythms.dueFor(userId, date).stream()
                .filter(due -> ReviewType.WEEKLY.name().equals(due.reviewType()))
                .anyMatch(due -> !reviewRepository
                        .existsByUser_IdAndRelatedDreamIsNullAndReviewTypeAndArchivedFalseAndDraftFalseAndReviewDateGreaterThanEqual(
                                userId, ReviewType.WEEKLY, due.dueSince().atStartOfDay()));
    }

    @Nullable
    private LocalDate firstDreamSaved(Long userId) {
        return dreamRepository.findFirstByUser_IdOrderByCreatedAtAsc(userId)
                .map(dream -> LocalDate.ofInstant(dream.getCreatedAt(), GrowthClock.zone(personClock, dream.getUser())))
                .orElse(null);
    }

    @Nullable
    private LocalDate lastWeeklyReview(Long userId) {
        return reviewRepository
                .findFirstByUser_IdAndReviewTypeAndArchivedFalseAndDraftFalseOrderByReviewDateDesc(userId, ReviewType.WEEKLY)
                .map(Review::getReviewDate)
                .map(reviewDate -> reviewDate.toLocalDate())
                .orElse(null);
    }

    private static boolean weeklyReviewDue(@Nullable LocalDate lastWeeklyReview, LocalDate date) {
        return lastWeeklyReview == null || !lastWeeklyReview.plusDays(WEEKLY_REVIEW_INTERVAL_DAYS).isAfter(date);
    }

    private Item toItem(VisionStep step, LocalDate date) {
        Dream dream = step.getGoal().getDream();
        return new Item(Kind.STEP, step.getId(), step.getCode(), step.getTitle(), step.getOwner(), step.getPriority(),
                step.getTargetDate(), step.getStatus(), isBefore(step.getTargetDate(), date), dream.getId(), dream.getTitle(),
                step.getProgressPercent(), null, step.getPlannedWeek(), TodayInMotion.isPlanned(step.getPlannedWeek(), date),
                step.getGoal().getId(), step.getGoal().getTitle());
    }

    private Item toItem(TaskItem task, LocalDate date) {
        Dream dream = task.getStep().getGoal().getDream();
        return new Item(Kind.TASK, task.getId(), task.getCode(), task.getTitle(), task.getOwner(), task.getPriority(),
                task.getDueDate(), task.getStatus(), isBefore(task.getDueDate(), date), dream.getId(), dream.getTitle(),
                task.getProgressPercent(), null, task.getPlannedWeek(), TodayInMotion.isPlanned(task.getPlannedWeek(), date),
                task.getStep().getGoal().getId(), task.getStep().getGoal().getTitle());
    }

    /** A done step may have no date (V52 Done today); it is never late. */
    private static boolean isBefore(@Nullable LocalDate due, LocalDate date) {
        return due != null && due.isBefore(date);
    }
}
