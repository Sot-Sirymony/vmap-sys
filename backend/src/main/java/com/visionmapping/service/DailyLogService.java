package com.visionmapping.service;

import com.visionmapping.dto.request.GrowthRequests.DailyEntryRequest;
import com.visionmapping.dto.response.GrowthResponses.DailyEntryView;
import com.visionmapping.dto.response.GrowthResponses.DailyLogResponse;
import com.visionmapping.dto.response.GrowthResponses.ExtraChapter;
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
import java.util.ArrayList;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.lang.Nullable;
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
        return new DailyLogResponse(date, today, growthClock.zoneOf(user).getId(), user.getTimeZone() != null,
                date.getDayOfMonth(), chapter(date.getDayOfMonth()), view(entry),
                verse == null ? null : VerseService.toResponse(verse, proverbs),
                current == null ? null : suggestedStep(user.getId(), current, date),
                current == null ? null : current.getId(), current == null ? null : current.getTitle(),
                read, captured, planned, reflected, read && captured && planned && reflected,
                streak(user.getId(), today), extraReading(date));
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
            if (entry.getTopStep() == null) {
                throw new BusinessRuleException("Choose today's dream step first, then mark it done.");
            }
            if (entry.getTopStep().getStatus() != WorkStatus.COMPLETED) {
                visionStepService.updateStepStatus(entry.getTopStep().getId(), WorkStatus.COMPLETED, ProgressOverride.of(false));
            }
            entry.setStepDone(true);
        } else if (Boolean.FALSE.equals(request.stepDone())) {
            entry.setStepDone(false);
        }
        dailyEntryRepository.save(entry);
        return day(date);
    }

    /** BR-01: saves the browser's time zone when the user has none yet. */
    public DailyLogResponse saveTimeZone(String timeZone) {
        AppUser user = lookup.currentUser();
        if (!GrowthClock.isKnownZone(timeZone)) {
            throw new BusinessRuleException("That time zone was not recognized.");
        }
        if (user.getTimeZone() == null) {
            user.setTimeZone(timeZone);
        }
        return day(null);
    }

    /** BR-02: complete days in a row up to today; an unfinished today does not break the streak. */
    @Transactional(readOnly = true)
    public int streak(Long userId, LocalDate today) {
        Set<LocalDate> verseDays = new HashSet<>(verseRepository.findVerseOfDayDates(userId));
        Set<LocalDate> complete = new HashSet<>();
        for (DailyEntry entry : dailyEntryRepository.findByUser_IdAndEntryDateLessThanOrderByEntryDateDesc(userId, today.plusDays(1))) {
            if (isComplete(entry, verseDays)) {
                complete.add(entry.getEntryDate());
            }
        }
        int streak = complete.contains(today) ? 1 : 0;
        for (LocalDate day = today.minusDays(1); complete.contains(day); day = day.minusDays(1)) {
            streak++;
        }
        return streak;
    }

    /** V67 (GW-FR-12): the longest run of complete days in a row, up to today. */
    @Transactional(readOnly = true)
    public int longestStreak(Long userId, LocalDate today) {
        Set<LocalDate> verseDays = new HashSet<>(verseRepository.findVerseOfDayDates(userId));
        List<LocalDate> complete = dailyEntryRepository.findByUser_IdAndEntryDateLessThanOrderByEntryDateDesc(userId, today.plusDays(1))
                .stream().filter(entry -> isComplete(entry, verseDays)).map(DailyEntry::getEntryDate).sorted().toList();
        int longest = 0;
        int run = 0;
        LocalDate previous = null;
        for (LocalDate day : complete) {
            run = previous != null && previous.plusDays(1).equals(day) ? run + 1 : 1;
            longest = Math.max(longest, run);
            previous = day;
        }
        return longest;
    }

    /** BR-02: the complete days between two dates, both included. */
    @Transactional(readOnly = true)
    public int completeDays(Long userId, LocalDate from, LocalDate to) {
        Set<LocalDate> verseDays = new HashSet<>(verseRepository.findVerseOfDayDates(userId));
        return (int) dailyEntryRepository.findByUser_IdAndEntryDateBetweenOrderByEntryDateAsc(userId, from, to).stream()
                .filter(entry -> isComplete(entry, verseDays))
                .count();
    }

    private static boolean isComplete(DailyEntry entry, Set<LocalDate> verseDays) {
        return entry.isReadDone() && verseDays.contains(entry.getEntryDate()) && hasText(entry.getActionText())
                && entry.getApplied() != null;
    }

    /**
     * GS-FR-12: the next open step planned for this week in the current dream,
     * by goal order and then step order.
     */
    @Nullable
    private StepRef suggestedStep(Long userId, Dream current, LocalDate date) {
        LocalDate week = GrowthClock.weekStart(date);
        return visionStepRepository.findActiveForDream(userId, current.getId()).stream()
                .filter(step -> step.getStatus() != WorkStatus.COMPLETED && week.equals(step.getPlannedWeek()))
                .min(Comparator.comparing((VisionStep step) -> orderOf(step.getGoal()))
                        .thenComparing(step -> Objects.requireNonNullElse(step.getSequenceNumber(), Integer.MAX_VALUE))
                        .thenComparing(VisionStep::getId))
                .map(DailyLogService::stepRef)
                .orElse(null);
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
