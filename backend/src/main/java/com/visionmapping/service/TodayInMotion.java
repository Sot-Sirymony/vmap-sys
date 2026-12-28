package com.visionmapping.service;

import static com.visionmapping.entity.HideableEntity.inView;
import com.visionmapping.dto.response.DailyPlanResponse.DayHours;
import com.visionmapping.dto.response.DailyPlanResponse.Details;
import com.visionmapping.dto.response.DailyPlanResponse.Groups;
import com.visionmapping.dto.response.DailyPlanResponse.Item;
import com.visionmapping.dto.response.DailyPlanResponse.ItemRef;
import com.visionmapping.dto.response.DailyPlanResponse.Kind;
import com.visionmapping.dto.response.DailyPlanResponse.Load;
import com.visionmapping.dto.response.DailyPlanResponse.WeekDay;
import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.CommunicationMessage;
import com.visionmapping.entity.DailyFocus;
import com.visionmapping.entity.Dream;
import com.visionmapping.entity.FollowUpAction;
import com.visionmapping.entity.HideableEntity;
import com.visionmapping.entity.Obstacle;
import com.visionmapping.entity.ObstacleHelper;
import com.visionmapping.entity.Review;
import com.visionmapping.entity.TaskItem;
import com.visionmapping.entity.VisionStep;
import com.visionmapping.entity.enums.HelpStatus;
import com.visionmapping.entity.enums.ReviewType;
import com.visionmapping.entity.enums.WorkStatus;
import com.visionmapping.repository.CommunicationMessageRepository;
import com.visionmapping.repository.DailyFocusRepository;
import com.visionmapping.repository.FollowUpActionRepository;
import com.visionmapping.repository.ObstacleHelperRepository;
import com.visionmapping.repository.ObstacleRepository;
import com.visionmapping.repository.ReviewRepository;
import com.visionmapping.repository.TaskItemRepository;
import com.visionmapping.repository.VisionStepRepository;
import com.visionmapping.util.Copies;
import com.visionmapping.service.support.GrowthClock;
import com.visionmapping.service.support.WorkDays;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.function.Predicate;
import java.util.stream.IntStream;
import java.util.stream.Stream;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;

/**
 * V55 (BRD 55): what Today adds to the due list: everything in motion, each
 * item in one group only (FR-55-03), the day's Focus (FR-55-07), its load
 * (FR-55-08) and the week strip (FR-55-11). It reads only; Focus never changes
 * an item (BR-55-04).
 */
@Component
@RequiredArgsConstructor
class TodayInMotion {

    /** FR-55-02, FR-55-04, FR-55-05: Coming up, Stuck and Waiting look a week ahead (Q-55-5). */
    static final int DAYS_AHEAD = 7;
    /** FR-55-10: the why line is one line of up to 120 characters. */
    static final int WHY_LENGTH = 120;
    private static final List<WorkStatus> NOT_ACTIONABLE = List.of(WorkStatus.COMPLETED, WorkStatus.PAUSED);
    private static final Comparator<Item> MOST_IMPORTANT = Comparator.comparing(Item::priority).reversed()
            .thenComparing(Item::dueDate, Comparator.nullsLast(Comparator.naturalOrder()))
            .thenComparing(Item::title);
    private static final Comparator<Item> SOONEST = Comparator.comparing(Item::dueDate, Comparator.nullsLast(Comparator.naturalOrder()))
            .thenComparing(Comparator.comparing(Item::priority).reversed())
            .thenComparing(Item::title);

    /** V111 (FR-111-09): what the person planned for this week stands above the rest of Coming up. */
    private static final Comparator<Item> PLANNED_FIRST = Comparator.comparing(Item::plannedThisWeek).reversed().thenComparing(SOONEST);

    private final VisionStepRepository visionStepRepository;
    private final TaskItemRepository taskItemRepository;
    private final DailyFocusRepository dailyFocusRepository;
    private final ObstacleRepository obstacleRepository;
    private final ObstacleHelperRepository obstacleHelperRepository;
    private final CommunicationMessageRepository messageRepository;
    private final FollowUpActionRepository followUpActionRepository;
    private final ReviewRepository reviewRepository;

    /** The day's groups, load and week. */
    record Day(List<Item> late, List<Item> dueToday, Groups groups, Load load, List<WeekDay> week,
               boolean focusPlanned, List<ItemRef> yesterdayFocus, DayHours dayHours, List<DayHours> comingDays) {

        Day {
            late = Copies.list(late);
            dueToday = Copies.list(dueToday);
            week = Copies.list(week);
            yesterdayFocus = Copies.list(yesterdayFocus);
            comingDays = Copies.list(comingDays);
        }
    }

    /** One step or task with what its row needs. */
    private record Entry(Item item, @Nullable VisionStep step, @Nullable TaskItem task) {

        String key() {
            return item.kind() + "-" + item.id();
        }
    }

    Day build(AppUser user, LocalDate date, ZoneId zone) {
        Long userId = user.getId();
        LocalDate ahead = date.plusDays(DAYS_AHEAD);
        LocalDate monday = GrowthClock.weekStart(date);
        Map<String, Entry> open = new LinkedHashMap<>();
        inView(visionStepRepository.findInMotion(userId, ahead, monday, NOT_ACTIONABLE)).forEach(step -> put(open, entry(step, date, zone)));
        inView(taskItemRepository.findInMotion(userId, ahead, monday, NOT_ACTIONABLE)).forEach(task -> put(open, entry(task, date, zone)));

        // FR-55-07: the Focus, in the user's order. A focus item may be due later than a week ahead.
        List<DailyFocus> focusRows = dailyFocusRepository.findByUser_IdAndFocusDateOrderByPosition(userId, date);
        Map<String, Entry> focusEntries = focusEntries(userId, focusRows, date, zone);
        List<Entry> focus = new ArrayList<>();
        int focusDone = 0;
        for (DailyFocus row : focusRows) {
            Entry entry = focusEntries.get(row.getItemKind() + "-" + row.getItemId());
            if (entry == null) {
                continue;
            }
            if (entry.item().status() == WorkStatus.COMPLETED) {
                focusDone++;
            } else if (entry.item().status() != WorkStatus.PAUSED) {
                focus.add(entry);
            }
        }
        int focusTotal = focusDone + focus.size();

        // FR-55-03: one group per item, first match wins.
        Set<String> placed = new HashSet<>();
        focus.forEach(entry -> placed.add(entry.key()));
        List<Entry> stuck = take(open, placed, entry -> entry.item().status() == WorkStatus.BLOCKED && isSoon(entry, ahead));
        List<Entry> waiting = take(open, placed, entry -> entry.item().status() == WorkStatus.WAITING && isSoon(entry, ahead));
        List<Entry> late = take(open, placed, entry -> entry.item().overdue());
        List<Entry> dueToday = take(open, placed, entry -> date.equals(entry.item().dueDate()));
        List<Entry> inProgress = take(open, placed, entry -> entry.item().status() == WorkStatus.IN_PROGRESS);
        // Late and due today are taken: what is left is due after the date, or was planned for this week (FR-111-09).
        List<Entry> comingUp = take(open, placed, entry -> entry.item().status() == WorkStatus.NOT_STARTED && isSoon(entry, ahead));

        Map<String, Details> stuckDetails = stuckDetails(userId, stuck);
        Map<String, Details> waitingDetails = waitingDetails(userId, waiting);

        Groups groups = new Groups(
                items(focus, Map.of()), focusDone, focusTotal,
                sorted(items(stuck, stuckDetails), SOONEST),
                sorted(items(waiting, waitingDetails), SOONEST),
                sorted(items(inProgress, Map.of()), SOONEST),
                sorted(items(comingUp, Map.of()), PLANNED_FIRST));
        List<Item> lateItems = items(late, Map.of()).stream()
                .sorted(Comparator.comparing(Item::dueDate).thenComparing(Comparator.comparing(Item::priority).reversed()).thenComparing(Item::title))
                .toList();
        List<Item> dueItems = sorted(items(dueToday, Map.of()), MOST_IMPORTANT);

        List<Item> counted = Stream.of(groups.focus(), lateItems, dueItems).flatMap(List::stream).toList();
        List<DayHours> days = daysFrom(date, open.values().stream().map(Entry::item).toList(), WorkDays.of(user.getPlanWorkDays()));
        return new Day(lateItems, dueItems, groups, load(user, counted), week(userId, date, zone, days),
                !focusRows.isEmpty(), yesterdayFocus(userId, date, zone), days.get(0), days.subList(1, days.size()));
    }

    /** V87 (FR-87-04): the Focus of a day without what is done or paused. */
    List<Item> openFocus(Long userId, LocalDate date, ZoneId zone) {
        List<DailyFocus> rows = dailyFocusRepository.findByUser_IdAndFocusDateOrderByPosition(userId, date);
        Map<String, Entry> entries = focusEntries(userId, rows, date, zone);
        return rows.stream()
                .map(row -> entries.get(row.getItemKind() + "-" + row.getItemId()))
                .filter(Objects::nonNull)
                .map(Entry::item)
                .filter(item -> item.status() != WorkStatus.COMPLETED && item.status() != WorkStatus.PAUSED)
                .toList();
    }

    /** V55 (FR-55-07): replaces the day's Focus. Each item must be the user's own (NFR-55-05), checked by the caller. */
    void saveFocus(AppUser user, LocalDate date, List<ItemRef> items) {
        // V66 (GS-FR-15): an item that stays in the Focus keeps its scores.
        Map<String, DailyFocus> before = new java.util.HashMap<>();
        dailyFocusRepository.findByUser_IdAndFocusDateOrderByPosition(user.getId(), date)
                .forEach(row -> before.put(row.getItemKind() + "-" + row.getItemId(), row));
        List<DailyFocus> hiddenRows = before.values().stream()
                .filter(row -> items.stream().noneMatch(item -> item.kind().name().equals(row.getItemKind()) && item.id().equals(row.getItemId())))
                .filter(row -> isOutOfView(user.getId(), row))
                .sorted(Comparator.comparingInt(DailyFocus::getPosition))
                .toList();
        dailyFocusRepository.deleteForDay(user.getId(), date);
        for (int position = 0; position < items.size(); position++) {
            ItemRef item = items.get(position);
            DailyFocus kept = before.get(item.kind().name() + "-" + item.id());
            dailyFocusRepository.save(DailyFocus.builder().user(user).focusDate(date)
                    .itemKind(item.kind().name()).itemId(item.id()).position(position)
                    .rightThing(kept == null ? null : kept.getRightThing())
                    .quality(kept == null ? null : kept.getQuality())
                    .finished(kept == null ? null : kept.getFinished())
                    .build());
        }
        int next = items.size();
        for (DailyFocus row : hiddenRows) {
            dailyFocusRepository.save(DailyFocus.builder().user(user).focusDate(date)
                    .itemKind(row.getItemKind()).itemId(row.getItemId()).position(next++)
                    .rightThing(row.getRightThing()).quality(row.getQuality()).finished(row.getFinished())
                    .build());
        }
    }

    private boolean isOutOfView(Long userId, DailyFocus row) {
        List<Long> id = List.of(row.getItemId());
        return "STEP".equals(row.getItemKind())
                ? visionStepRepository.findOwnWithDream(userId, id).stream().anyMatch(HideableEntity::isOutOfView)
                : taskItemRepository.findOwnWithDream(userId, id).stream().anyMatch(HideableEntity::isOutOfView);
    }

    /** NFR-55-05: how many of these items are the user's own and not archived. */
    int ownedCount(Long userId, List<ItemRef> items) {
        List<Long> stepIds = idsOf(items, Kind.STEP);
        List<Long> taskIds = idsOf(items, Kind.TASK);
        int steps = stepIds.isEmpty() ? 0 : visionStepRepository.findOwnWithDream(userId, stepIds).size();
        int tasks = taskIds.isEmpty() ? 0 : taskItemRepository.findOwnWithDream(userId, taskIds).size();
        return steps + tasks;
    }

    private Map<String, Entry> focusEntries(Long userId, List<DailyFocus> rows, LocalDate date, ZoneId zone) {
        Map<String, Entry> found = new HashMap<>();
        List<Long> stepIds = rows.stream().filter(row -> "STEP".equals(row.getItemKind())).map(DailyFocus::getItemId).toList();
        List<Long> taskIds = rows.stream().filter(row -> "TASK".equals(row.getItemKind())).map(DailyFocus::getItemId).toList();
        if (!stepIds.isEmpty()) {
            inView(visionStepRepository.findOwnWithDream(userId, stepIds)).stream().filter(step -> !step.isResting())
                    .forEach(step -> put(found, entry(step, date, zone)));
        }
        if (!taskIds.isEmpty()) {
            inView(taskItemRepository.findOwnWithDream(userId, taskIds)).stream().filter(task -> !task.isResting())
                    .forEach(task -> put(found, entry(task, date, zone)));
        }
        return found;
    }

    /** BR-55-13: yesterday's Focus items that are still open, offered first in Plan my day. */
    private List<ItemRef> yesterdayFocus(Long userId, LocalDate date, ZoneId zone) {
        List<DailyFocus> rows = dailyFocusRepository.findByUser_IdAndFocusDateOrderByPosition(userId, date.minusDays(1));
        if (rows.isEmpty()) {
            return List.of();
        }
        Map<String, Entry> entries = focusEntries(userId, rows, date, zone);
        return rows.stream()
                .map(row -> entries.get(row.getItemKind() + "-" + row.getItemId()))
                .filter(Objects::nonNull)
                .filter(entry -> !NOT_ACTIONABLE.contains(entry.item().status()))
                .map(entry -> new ItemRef(entry.item().kind(), entry.item().id(), entry.item().title()))
                .toList();
    }

    /** V111 (BR-111-3): a planned week is a wish for when to work; true when it is the week of the date. */
    static boolean isPlanned(@Nullable LocalDate plannedWeek, LocalDate date) {
        return GrowthClock.weekStart(date).equals(plannedWeek);
    }

    /** V111 (FR-111-14 to FR-111-17): the date and each of the seven days after it, with the open work due that day. */
    private static List<DayHours> daysFrom(LocalDate date, List<Item> open, WorkDays workDays) {
        return IntStream.rangeClosed(0, DAYS_AHEAD).mapToObj(date::plusDays).map(day -> {
            List<Item> due = open.stream().filter(item -> day.equals(item.dueDate())).toList();
            return new DayHours(day, due.size(), hoursOf(due), unestimated(due), workDays.works(day));
        }).toList();
    }

    private static BigDecimal hoursOf(List<Item> items) {
        return items.stream().filter(TodayInMotion::hasEstimate).map(item -> item.details().estimatedHours())
                .reduce(BigDecimal.ZERO, BigDecimal::add).setScale(1, RoundingMode.HALF_UP);
    }

    private static int unestimated(List<Item> items) {
        return (int) items.stream().filter(item -> !hasEstimate(item)).count();
    }

    private static boolean hasEstimate(Item item) {
        return item.details() != null && item.details().estimatedHours() != null && item.details().estimatedHours().signum() > 0;
    }

    /** FR-55-08: hours of Focus, Late and Due today; those without an estimate are counted, never guessed (R-03). */
    private static Load load(AppUser user, List<Item> counted) {
        BigDecimal weekly = user.getPlanHoursPerWeek();
        BigDecimal daily = weekly == null || weekly.signum() <= 0 ? null
                : weekly.divide(BigDecimal.valueOf(WorkDays.of(user.getPlanWorkDays()).perWeek()), 1, RoundingMode.HALF_UP);
        return new Load(hoursOf(counted), unestimated(counted), daily);
    }

    /** FR-55-11 (Q-55-4): Monday to Sunday of the date's week, with what was done, the closed days and what is due on the coming ones. */
    private List<WeekDay> week(Long userId, LocalDate date, ZoneId zone, List<DayHours> hours) {
        LocalDate monday = date.with(DayOfWeek.MONDAY);
        Instant from = monday.atStartOfDay(zone).toInstant();
        Instant to = monday.plusDays(7).atStartOfDay(zone).toInstant();
        Map<LocalDate, List<ItemRef>> done = new HashMap<>();
        inView(visionStepRepository.findCompletedBetween(userId, from, to)).forEach(step -> done
                .computeIfAbsent(LocalDate.ofInstant(step.getCompletedAt(), zone), day -> new ArrayList<>())
                .add(new ItemRef(Kind.STEP, step.getId(), step.getTitle())));
        inView(taskItemRepository.findCompletedBetween(userId, from, to)).forEach(task -> done
                .computeIfAbsent(LocalDate.ofInstant(task.getCompletedAt(), zone), day -> new ArrayList<>())
                .add(new ItemRef(Kind.TASK, task.getId(), task.getTitle())));
        Set<LocalDate> closed = new HashSet<>();
        reviewRepository.findByUser_IdAndReviewTypeAndArchivedFalseAndReviewDateGreaterThanEqualAndReviewDateLessThan(
                        userId, ReviewType.DAILY, monday.atStartOfDay(), monday.plusDays(7).atStartOfDay())
                .stream().map(Review::getReviewDate).filter(Objects::nonNull)
                .forEach(reviewDate -> closed.add(reviewDate.toLocalDate()));
        Map<LocalDate, Integer> due = new HashMap<>();
        hours.stream().filter(day -> day.date().isAfter(date)).forEach(day -> due.put(day.date(), day.due()));
        List<WeekDay> days = new ArrayList<>();
        for (int offset = 0; offset < 7; offset++) {
            LocalDate day = monday.plusDays(offset);
            List<ItemRef> items = done.getOrDefault(day, List.of());
            days.add(new WeekDay(day, items.size(), closed.contains(day), items, due.getOrDefault(day, 0)));
        }
        return days;
    }

    /** FR-55-04: the blocker reason, the open obstacle and its helpers ("2 helpers · 1 asked"). */
    private Map<String, Details> stuckDetails(Long userId, List<Entry> stuck) {
        if (stuck.isEmpty()) {
            return Map.of();
        }
        List<Obstacle> obstacles = obstacleRepository.findOpenForItems(userId, orNone(idsOfEntries(stuck, Kind.TASK)),
                orNone(idsOfEntries(stuck, Kind.STEP)));
        Map<Long, List<ObstacleHelper>> helpers = new HashMap<>();
        if (!obstacles.isEmpty()) {
            obstacleHelperRepository.findByObstacleIds(obstacles.stream().map(Obstacle::getId).toList())
                    .forEach(link -> helpers.computeIfAbsent(link.getObstacle().getId(), id -> new ArrayList<>()).add(link));
        }
        Map<String, Details> details = new HashMap<>();
        for (Entry entry : stuck) {
            Obstacle obstacle = obstacles.stream().filter(candidate -> isOn(candidate, entry)).findFirst().orElse(null);
            List<ObstacleHelper> links = obstacle == null ? List.of() : helpers.getOrDefault(obstacle.getId(), List.of());
            int asked = (int) links.stream().filter(link -> link.getHelpStatus() == HelpStatus.ASKED).count();
            String reason = entry.task() != null && hasText(entry.task().getBlockerReason()) ? entry.task().getBlockerReason()
                    : obstacle == null ? null : obstacle.getTitle();
            Details base = entry.item().details();
            details.put(entry.key(), new Details(base.estimatedHours(), base.startedOn(), reason, base.nextAction(),
                    links.size(), asked, obstacle == null ? null : obstacle.getId(), null, null, base.dreamWhy(), base.stepId()));
        }
        return details;
    }

    /** FR-55-05: the next action and the earliest open follow-up on the item (a message on it, or one it came from). */
    private Map<String, Details> waitingDetails(Long userId, List<Entry> waiting) {
        if (waiting.isEmpty()) {
            return Map.of();
        }
        List<Long> taskIds = idsOfEntries(waiting, Kind.TASK);
        List<Long> stepIds = idsOfEntries(waiting, Kind.STEP);
        List<FollowUpAction> actions = followUpActionRepository.findFromMessagesFor(userId, orNone(taskIds), orNone(stepIds));
        List<CommunicationMessage> messages = messageRepository.findOpenFollowUps(userId, orNone(taskIds),
                orNone(actions.stream().map(FollowUpAction::getSourceId).toList()));
        Map<String, Details> details = new HashMap<>();
        for (Entry entry : waiting) {
            Set<Long> fromActions = new HashSet<>();
            actions.stream().filter(action -> entry.task() != null ? action.getTask() != null && action.getTask().getId().equals(entry.item().id())
                            : action.getStep() != null && action.getStep().getId().equals(entry.item().id()))
                    .forEach(action -> fromActions.add(action.getSourceId()));
            CommunicationMessage earliest = messages.stream()
                    .filter(message -> fromActions.contains(message.getId())
                            || entry.task() != null && message.getRelatedTask() != null && message.getRelatedTask().getId().equals(entry.item().id()))
                    .min(Comparator.comparing(CommunicationMessage::getFollowUpDate))
                    .orElse(null);
            Details base = entry.item().details();
            details.put(entry.key(), new Details(base.estimatedHours(), base.startedOn(), null, base.nextAction(), 0, 0, null,
                    earliest == null ? null : earliest.getFollowUpDate(), earliest == null ? null : earliest.getId(),
                    base.dreamWhy(), base.stepId()));
        }
        return details;
    }

    private static boolean isOn(Obstacle obstacle, Entry entry) {
        return entry.task() != null
                ? obstacle.getRelatedTask() != null && obstacle.getRelatedTask().getId().equals(entry.item().id())
                : obstacle.getRelatedStep() != null && obstacle.getRelatedStep().getId().equals(entry.item().id());
    }

    private static List<Entry> take(Map<String, Entry> open, Set<String> placed, Predicate<Entry> fits) {
        List<Entry> taken = new ArrayList<>();
        for (Entry entry : open.values()) {
            if (!placed.contains(entry.key()) && fits.test(entry)) {
                placed.add(entry.key());
                taken.add(entry);
            }
        }
        return taken;
    }

    private static boolean dueBy(Entry entry, LocalDate ahead) {
        return entry.item().dueDate() != null && !entry.item().dueDate().isAfter(ahead);
    }

    /** Due within the week ahead, or planned for this week whatever its date (FR-111-09). */
    private static boolean isSoon(Entry entry, LocalDate ahead) {
        return dueBy(entry, ahead) || entry.item().plannedThisWeek();
    }

    private static List<Item> items(List<Entry> entries, Map<String, Details> details) {
        return entries.stream()
                .map(entry -> details.containsKey(entry.key()) ? entry.item().withDetails(details.get(entry.key())) : entry.item())
                .toList();
    }

    private static List<Item> sorted(List<Item> items, Comparator<Item> order) {
        return items.stream().sorted(order).toList();
    }

    private static void put(Map<String, Entry> map, Entry entry) {
        map.put(entry.key(), entry);
    }

    private static List<Long> idsOf(List<ItemRef> items, Kind kind) {
        return items.stream().filter(item -> item.kind() == kind).map(ItemRef::id).toList();
    }

    private static List<Long> idsOfEntries(List<Entry> entries, Kind kind) {
        return entries.stream().filter(entry -> entry.item().kind() == kind).map(entry -> entry.item().id()).toList();
    }

    /** An IN list must not be empty: -1 matches nothing. */
    private static Collection<Long> orNone(List<Long> ids) {
        return ids.isEmpty() ? List.of(-1L) : ids;
    }

    private static Entry entry(VisionStep step, LocalDate date, ZoneId zone) {
        Dream dream = step.getGoal().getDream();
        Details details = new Details(step.getEstimatedHours(), null, null, null, 0, 0, null, null, null,
                why(dream), step.getId());
        Item item = new Item(Kind.STEP, step.getId(), step.getCode(), step.getTitle(), step.getOwner(), step.getPriority(),
                step.getTargetDate(), step.getStatus(), isBefore(step.getTargetDate(), date), dream.getId(), dream.getTitle(),
                step.getProgressPercent(), details, step.getPlannedWeek(), isPlanned(step.getPlannedWeek(), date),
                step.getGoal().getId(), step.getGoal().getTitle());
        return new Entry(item, step, null);
    }

    private static Entry entry(TaskItem task, LocalDate date, ZoneId zone) {
        Dream dream = task.getStep().getGoal().getDream();
        LocalDate started = task.getStartedAt() != null ? LocalDate.ofInstant(task.getStartedAt(), zone) : task.getStartDate();
        Details details = new Details(task.getEstimatedHours(), started, null, task.getNextAction(), 0, 0, null, null, null,
                why(dream), task.getStep().getId());
        Item item = new Item(Kind.TASK, task.getId(), task.getCode(), task.getTitle(), task.getOwner(), task.getPriority(),
                task.getDueDate(), task.getStatus(), isBefore(task.getDueDate(), date), dream.getId(), dream.getTitle(),
                task.getProgressPercent(), details, task.getPlannedWeek(), isPlanned(task.getPlannedWeek(), date),
                task.getStep().getGoal().getId(), task.getStep().getGoal().getTitle());
        return new Entry(item, null, task);
    }

    /** FR-55-10: the first line of why the dream matters, up to 120 characters; null when there is none. */
    @Nullable
    static String why(Dream dream) {
        String text = dream.getWhyImportant();
        if (!hasText(text)) {
            return null;
        }
        String first = text.strip().lines().findFirst().orElse("").strip();
        return first.length() <= WHY_LENGTH ? first : first.substring(0, WHY_LENGTH - 1).strip() + "…";
    }

    private static boolean hasText(@Nullable String value) {
        return value != null && !value.isBlank();
    }

    private static boolean isBefore(@Nullable LocalDate due, LocalDate date) {
        return due != null && due.isBefore(date);
    }
}
