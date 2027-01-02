package com.visionmapping.service;

import static com.visionmapping.entity.HideableEntity.inView;
import com.visionmapping.dto.request.GrowthRequests.DailyEntryRequest;
import com.visionmapping.dto.response.GrowthResponses.DailyEntryView;
import com.visionmapping.dto.response.GrowthResponses.DailyLogResponse;
import com.visionmapping.dto.response.GrowthResponses.ExtraChapter;
import com.visionmapping.dto.response.GrowthResponses.NextDreamStepResponse;
import com.visionmapping.dto.response.GrowthResponses.ProverbLine;
import com.visionmapping.dto.response.GrowthResponses.StepRef;
import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.DailyEntry;
import com.visionmapping.entity.Dream;
import com.visionmapping.entity.Goal;
import com.visionmapping.entity.Verse;
import com.visionmapping.entity.VisionStep;
import com.visionmapping.entity.enums.WorkStatus;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.repository.DailyEntryRepository;
import com.visionmapping.repository.DreamRepository;
import com.visionmapping.repository.VerseRepository;
import com.visionmapping.repository.VisionStepRepository;
import com.visionmapping.service.support.EntityLookup;
import com.visionmapping.service.support.GrowthClock;
import com.visionmapping.service.support.ProgressOverride;
import com.visionmapping.service.support.ProverbsText;
import com.visionmapping.util.Copies;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.NavigableSet;
import java.util.TreeSet;
import java.util.Objects;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * V66 (GS-FR-08 to GS-FR-14, BR-01 to BR-03): the Daily Log. Read the Proverbs
 * chapter for the day of the month, save a verse of the day, plan one action
 * and one dream step, then reflect in the evening. A day with all four done is
 * complete; complete days in a row are the streak.
 */
@Service
@Transactional
@RequiredArgsConstructor
public class DailyLogService {

    private final EntityLookup lookup;
    private final GrowthClock growthClock;
    private final JdbcTemplate jdbcTemplate;
    private final DailyEntryRepository dailyEntryRepository;
    private final VerseRepository verseRepository;
    private final DreamRepository dreamRepository;
    private final VisionStepRepository visionStepRepository;
    private final VisionStepService visionStepService;
    private final ProverbsText proverbs;

    @Transactional(readOnly = true)
    public DailyLogResponse day(@Nullable LocalDate requested) {
        AppUser user = lookup.currentUser();
        LocalDate today = growthClock.today(user);
        LocalDate date = checkedDate(requested, today);
        DailyEntry entry = dailyEntryRepository.findByUser_IdAndEntryDate(user.getId(), date).orElse(null);
        Verse verse = verseRepository.findFirstByUser_IdAndVerseDateAndOfTheDayTrueAndArchivedFalse(user.getId(), date)
                .orElse(null);
        Dream current = dreamRepository.findFirstByUser_IdAndCurrentTrueAndArchivedFalse(user.getId()).orElse(null);
        boolean read = entry != null && entry.isReadDone();
        boolean captured = verse != null;
        boolean planned = entry != null && hasText(entry.getActionText());
        boolean reflected = entry != null && entry.getApplied() != null;
        VisionStep suggested = current == null ? null : suggestedStep(openSteps(inView(visionStepRepository.findActiveForDream(user.getId(), current.getId()))), date);
        return new DailyLogResponse(date, today, growthClock.zoneOf(user).getId(), user.getTimeZone() != null,
                date.getDayOfMonth(), chapter(date.getDayOfMonth()), view(entry),
                verse == null ? null : VerseService.toResponse(verse, proverbs),
                suggested == null ? null : stepRef(suggested), suggested != null && plannedFor(suggested, date),
                current == null ? null : current.getId(), current == null ? null : current.getTitle(),
                read, captured, planned, reflected, read && captured && planned && reflected,
                streak(user.getId(), today), extraReading(date), null);
    }

    /**
     * V67 (GW-FR-01, BR-67-1): on the last day of a month shorter than 31 days, the chapters after that day up to
     * 31, so none is lost. Nothing about them is stored.
     */
    private List<ExtraChapter> extraReading(LocalDate date) {
        if (date.getDayOfMonth() != date.lengthOfMonth()) {
            return List.of();
        }
        List<ExtraChapter> extra = new ArrayList<>();
        for (int chapter = date.getDayOfMonth() + 1; chapter <= ProverbsText.CHAPTERS; chapter++) {
            extra.add(new ExtraChapter(chapter, chapter(chapter)));
        }
        return extra;
    }

    /** GS-FR-11 to GS-FR-13: saves what changed on one day; marking the step done marks the step done. */
    public DailyLogResponse save(LocalDate requested, DailyEntryRequest request) {
        AppUser user = lookup.currentUser();
        LocalDate date = checkedDate(requested, growthClock.today(user));
        DailyEntry entry = dailyEntryRepository.findByUser_IdAndEntryDate(user.getId(), date)
                .orElseGet(() -> DailyEntry.builder().user(user).entryDate(date).chapter(date.getDayOfMonth()).build());
        if (request.readDone() != null) {
            entry.setReadDone(request.readDone());
        }
        if (request.actionText() != null) {
            entry.setActionText(blankToNull(request.actionText()));
        }
        if (request.topStepId() != null) {
            entry.setTopStep(request.topStepId() == 0 ? null : lookup.step(request.topStepId()));
            entry.setStepDone(false);
            entry.setStepStatusBefore(null);
        }
        if (request.minutes() != null) {
            entry.setMinutes(request.minutes());
        }
        if (request.applied() != null) {
            entry.setApplied(request.applied());
        }
        if (request.lesson() != null) {
            entry.setLesson(blankToNull(request.lesson()));
        }
        if (request.whatHappened() != null) {
            entry.setWhatHappened(blankToNull(request.whatHappened()));
        }
        if (request.addRoutineSeconds() != null) {
            entry.setRoutineSeconds(entry.getRoutineSeconds() + request.addRoutineSeconds());
        }
        if (Boolean.TRUE.equals(request.stepDone())) {
            markStepDone(entry);
        } else if (Boolean.FALSE.equals(request.stepDone())) {
            undoStepDone(entry);
        }
        dailyEntryRepository.save(entry);
        return day(date);
    }

    /** GS-FR-12: completes today's step; CEO R3: remembers the status the tick changed, so Undo can put it back. */
    private void markStepDone(DailyEntry entry) {
        VisionStep step = entry.getTopStep();
        if (step == null) {
            throw new BusinessRuleException("Choose today's dream step first, then mark it done.");
        }
        if (step.getStatus() != WorkStatus.COMPLETED) {
            entry.setStepStatusBefore(step.getStatus());
            visionStepService.updateStepStatus(step.getId(), WorkStatus.COMPLETED, ProgressOverride.of(false));
        }
        entry.setStepDone(true);
    }

    /**
     * CEO R3 (V69): Undo puts the step back to its status before the tick. A step that was already Completed, or
     * that was changed elsewhere since the tick, is left as it is.
     */
    private void undoStepDone(DailyEntry entry) {
        VisionStep step = entry.getTopStep();
        WorkStatus before = entry.getStepStatusBefore();
        if (entry.isStepDone() && step != null && before != null && step.getStatus() == WorkStatus.COMPLETED) {
            visionStepService.updateStepStatus(step.getId(), before, ProgressOverride.of(false));
        }
        entry.setStepDone(false);
        entry.setStepStatusBefore(null);
    }

    /** BR-01: saves the browser's time zone when the user has none yet. */
    public DailyLogResponse saveTimeZone(String timeZone) {
        AppUser user = lookup.currentUser();
        if (!GrowthClock.isKnownZone(timeZone)) {
            throw new BusinessRuleException(TimeZoneService.UNKNOWN);
        }
        if (user.getTimeZone() == null) {
            user.setTimeZone(timeZone);
        }
        return day(null);
    }

    /** BR-02: complete days in a row up to today; an unfinished today does not break the streak. */
    @Transactional(readOnly = true)
    public int streak(Long userId, LocalDate today) {
        return completeDaysUpTo(userId, today).streak(today);
    }

    /** V67 (GW-FR-12): the longest run of complete days in a row, up to today. */
    @Transactional(readOnly = true)
    public int longestStreak(Long userId, LocalDate today) {
        return completeDaysUpTo(userId, today).longest(today);
    }

    /** BR-02: the complete days between two dates, both included. */
    @Transactional(readOnly = true)
    public int completeDays(Long userId, LocalDate from, LocalDate to) {
        return completeDaysUpTo(userId, to).between(from, to);
    }

    /** V130 (FR-130-06): the complete days up to a date, read once for figures that ask about many days. */
    @Transactional(readOnly = true)
    public CompleteDays completeDaysUpTo(Long userId, LocalDate upTo) {
        Set<LocalDate> verseDays = new HashSet<>(verseRepository.findVerseOfDayDates(userId));
        TreeSet<LocalDate> complete = new TreeSet<>();
        List<DailyEntry> entries = dailyEntryRepository.findByUser_IdAndEntryDateLessThanOrderByEntryDateDesc(userId, upTo.plusDays(1));
        for (DailyEntry entry : entries) {
            if (isComplete(entry, verseDays)) {
                complete.add(entry.getEntryDate());
            }
        }
        return new CompleteDays(complete, entries);
    }

    /** The complete days of one person. */
    public record CompleteDays(NavigableSet<LocalDate> days, List<DailyEntry> entries) {

        public CompleteDays {
            entries = Copies.list(entries);
        }

        /** The minutes noted between two dates, both included. */
        public int minutes(LocalDate from, LocalDate to) {
            return entries.stream()
                    .filter(entry -> !entry.getEntryDate().isBefore(from) && !entry.getEntryDate().isAfter(to))
                    .map(DailyEntry::getMinutes).filter(Objects::nonNull).mapToInt(Integer::intValue).sum();
        }

        public int streak(LocalDate today) {
            int streak = days.contains(today) ? 1 : 0;
            for (LocalDate day = today.minusDays(1); days.contains(day); day = day.minusDays(1)) {
                streak++;
            }
            return streak;
        }

        public int longest(LocalDate upTo) {
            int longest = 0;
            int run = 0;
            LocalDate previous = null;
            for (LocalDate day : days.headSet(upTo, true)) {
                run = previous != null && previous.plusDays(1).equals(day) ? run + 1 : 1;
                longest = Math.max(longest, run);
                previous = day;
            }
            return longest;
        }

        public int between(LocalDate from, LocalDate to) {
            return days.subSet(from, true, to, true).size();
        }
    }

    private static boolean isComplete(DailyEntry entry, Set<LocalDate> verseDays) {
        return entry.isReadDone() && verseDays.contains(entry.getEntryDate()) && hasText(entry.getActionText())
                && entry.getApplied() != null;
    }

    /**
     * V69 (DC-FR-05, D-69-9, BR-69-4): today's Next dream step, the one Today and the Daily Log both show. A step
     * chosen today (Choose another) wins while it is open; otherwise the rule of {@link #suggestedStep}.
     */
    @Transactional(readOnly = true)
    public NextDreamStepResponse nextDreamStep() {
        AppUser user = lookup.currentUser();
        LocalDate today = growthClock.today(user);
        Dream current = dreamRepository.findFirstByUser_IdAndCurrentTrueAndArchivedFalse(user.getId()).orElse(null);
        if (current == null) {
            return new NextDreamStepResponse(today, null, null, null, null, false, false, List.of(), false);
        }
        List<VisionStep> inView = inView(visionStepRepository.findActiveForDream(user.getId(), current.getId()));
        Pick pick = pick(user.getId(), inView, today);
        VisionStep step = pick.step();
        return new NextDreamStepResponse(today, current.getId(), current.getTitle(), step == null ? null : stepRef(step),
                step == null ? null : step.getGoal().getTitle(), step != null && plannedFor(step, today), pick.chosen(),
                pick.open().stream().map(DailyLogService::stepRef).toList(),
                !inView.isEmpty());
    }

    /** V69 (Q-69-3): the Next dream step for a user's day, for the morning reminder; null when there is none. */
    @Transactional(readOnly = true)
    @Nullable
    public StepRef nextDreamStepFor(Long userId, LocalDate date) {
        Dream current = dreamRepository.findFirstByUser_IdAndCurrentTrueAndArchivedFalse(userId).orElse(null);
        // V112 (FR-112-30): a paused dream rests, so no reminder names its steps.
        if (current == null || current.isResting()) {
            return null;
        }
        VisionStep step = pick(userId, inView(visionStepRepository.findActiveForDream(userId, current.getId())), date).step();
        return step == null ? null : stepRef(step);
    }

    /** The step picked for a day, whether the user chose it, and the dream's open steps. */
    private record Pick(@Nullable VisionStep step, boolean chosen, List<VisionStep> open) {
        Pick {
            open = Copies.list(open);
        }
    }

    /**
     * BR-69-4, the one rule Today, the Daily Log and the morning reminder share: a step chosen for the day wins
     * while it is open; otherwise {@link #suggestedStep}.
     */
    private Pick pick(Long userId, List<VisionStep> steps, LocalDate date) {
        List<VisionStep> open = openSteps(steps);
        DailyEntry entry = dailyEntryRepository.findByUser_IdAndEntryDate(userId, date).orElse(null);
        VisionStep chosen = entry == null || entry.getTopStep() == null ? null
                : open.stream().filter(step -> step.getId().equals(entry.getTopStep().getId())).findFirst().orElse(null);
        return new Pick(chosen != null ? chosen : suggestedStep(open, date), chosen != null, open);
    }

    /** The open ones of the current dream's steps, by goal order, then step order. */
    private static List<VisionStep> openSteps(List<VisionStep> steps) {
        return steps.stream()
                .filter(step -> step.getStatus() != WorkStatus.COMPLETED)
                .sorted(Comparator.comparing((VisionStep step) -> orderOf(step.getGoal()))
                        .thenComparing(step -> Objects.requireNonNullElse(step.getSequenceNumber(), Integer.MAX_VALUE))
                        .thenComparing(VisionStep::getId))
                .toList();
    }

    /**
     * GS-FR-12, D-69-9: the first open step planned for this week, in goal and step order; if none is planned
     * this week, the first open step ("Not planned for this week").
     */
    @Nullable
    private static VisionStep suggestedStep(List<VisionStep> open, LocalDate date) {
        return open.stream().filter(step -> plannedFor(step, date)).findFirst()
                .orElse(open.isEmpty() ? null : open.get(0));
    }

    private static boolean plannedFor(VisionStep step, LocalDate date) {
        return GrowthClock.weekStart(date).equals(step.getPlannedWeek());
    }

    private static int orderOf(Goal goal) {
        return goal.getSortOrder() == null ? Integer.MAX_VALUE : goal.getSortOrder();
    }

    static StepRef stepRef(VisionStep step) {
        return new StepRef(step.getId(), step.getCode(), step.getTitle(), step.getGoal().getTitle(), step.getStatus().name(),
                step.getPlannedWeek());
    }

    @Nullable
    private static DailyEntryView view(@Nullable DailyEntry entry) {
        if (entry == null) {
            return null;
        }
        return new DailyEntryView(entry.isReadDone(), entry.getActionText(),
                entry.getTopStep() == null ? null : stepRef(entry.getTopStep()), entry.isStepDone(), entry.getMinutes(),
                entry.getApplied(), entry.getLesson(), entry.getRoutineSeconds(), entry.getWhatHappened());
    }

    private List<ProverbLine> chapter(int chapter) {
        return jdbcTemplate.query("select verse, text from proverbs_verses where chapter = ? order by verse",
                (row, index) -> new ProverbLine(row.getInt("verse"), row.getString("text")), chapter);
    }

    private static LocalDate checkedDate(@Nullable LocalDate requested, LocalDate today) {
        LocalDate date = requested == null ? today : requested;
        if (date.isAfter(today)) {
            throw new BusinessRuleException("You can fill in today or an earlier day, not a day still to come.");
        }
        return date;
    }

    private static boolean hasText(@Nullable String text) {
        return text != null && !text.isBlank();
    }

    @Nullable
    private static String blankToNull(String text) {
        return text.isBlank() ? null : text.trim();
    }

}
