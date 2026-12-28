package com.visionmapping.service;

import static com.visionmapping.entity.HideableEntity.inView;
import com.visionmapping.util.Copies;
import com.visionmapping.dto.response.GrowthResponses.AreaCount;
import com.visionmapping.dto.response.GrowthResponses.Engines;
import com.visionmapping.dto.response.GrowthResponses.GoalUpdate;
import com.visionmapping.dto.response.GrowthResponses.GrowthDashboardResponse;
import com.visionmapping.dto.response.GrowthResponses.LaunchStage;
import com.visionmapping.dto.response.GrowthResponses.Measure;
import com.visionmapping.dto.response.GrowthResponses.MonthlySummaryResponse;
import com.visionmapping.dto.response.GrowthResponses.NamedItem;
import com.visionmapping.dto.response.GrowthResponses.OpenConflict;
import com.visionmapping.dto.response.GrowthResponses.SetupChecklistResponse;
import com.visionmapping.dto.response.GrowthResponses.SetupItem;
import com.visionmapping.dto.response.GrowthResponses.VisionCheck;
import com.visionmapping.dto.response.GrowthResponses.WeekPoint;
import com.visionmapping.dto.response.GrowthResponses.WeeklySummaryResponse;
import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.ChainFullCheck;
import com.visionmapping.entity.ChainPlan;
import com.visionmapping.entity.DailyEntry;
import com.visionmapping.entity.Dream;
import com.visionmapping.entity.Goal;
import com.visionmapping.entity.GoalGap;
import com.visionmapping.entity.MonthlyCheck;
import com.visionmapping.entity.PassionCheck;
import com.visionmapping.entity.ProfileAssessment;
import com.visionmapping.entity.RelationshipEntry;
import com.visionmapping.entity.Verse;
import com.visionmapping.entity.VisionStep;
import com.visionmapping.entity.enums.PartnerStatus;
import com.visionmapping.entity.enums.WorkStatus;
import com.visionmapping.repository.ChainFullCheckRepository;
import com.visionmapping.repository.ChainPlanRepository;
import com.visionmapping.repository.CharacterEntryRepository;
import com.visionmapping.repository.CommunicationMessageRepository;
import com.visionmapping.repository.CriticismEntryRepository;
import com.visionmapping.repository.DailyEntryRepository;
import com.visionmapping.repository.DreamRepository;
import com.visionmapping.repository.GoalGapRepository;
import com.visionmapping.repository.GoalRepository;
import com.visionmapping.repository.ModuleCompletionRepository;
import com.visionmapping.repository.MonthlyCheckRepository;
import com.visionmapping.repository.PartnerRepository;
import com.visionmapping.repository.PassionCheckRepository;
import com.visionmapping.repository.ProfileAssessmentRepository;
import com.visionmapping.repository.RelationshipEntryRepository;
import com.visionmapping.repository.SetbackAttemptRepository;
import com.visionmapping.repository.VerseRepository;
import com.visionmapping.repository.VisionStepRepository;
import com.visionmapping.service.support.EntityLookup;
import com.visionmapping.service.support.GrowthClock;
import com.visionmapping.service.support.ProverbsText;
import java.time.Instant;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.ZoneId;
import java.time.format.DateTimeParseException;
import java.time.temporal.ChronoUnit;
import java.time.Period;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * V66 (GS-FR-02, GS-FR-30 to GS-FR-32, BR-08, BR-09, BR-16, D-66-12): the
 * generated weekly and monthly summaries, the launch stage of the current
 * dream, the dashboard's three framework panels and the guided setup order.
 * Reads only.
 */
@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class GrowthSummaryService {

    static final int TARGET_DAYS_COMPLETE = 5;
    static final int TARGET_DILIGENCE = 80;
    static final int TARGET_STEPS_DONE = 70;
    static final int TOTAL_SESSIONS = 15;
    /** V67 (GW-FR-12, Q-67-1): twelve weeks, replacing V66's eight. */
    static final int CHART_WEEKS = 12;

    private final EntityLookup lookup;
    private final GrowthClock growthClock;
    private final DailyLogService dailyLogService;
    private final TopThreeService topThreeService;
    private final GrowthAssessmentService assessmentService;
    private final DailyEntryRepository dailyEntryRepository;
    private final VerseRepository verseRepository;
    private final DreamRepository dreamRepository;
    private final GoalRepository goalRepository;
    private final VisionStepRepository visionStepRepository;
    private final GoalGapRepository goalGapRepository;
    private final ModuleCompletionRepository moduleCompletionRepository;
    private final PartnerRepository partnerRepository;
    private final CommunicationMessageRepository communicationMessageRepository;
    private final SetbackAttemptRepository setbackRepository;
    private final CriticismEntryRepository criticismRepository;
    private final CharacterEntryRepository characterRepository;
    private final RelationshipEntryRepository relationshipRepository;
    private final PassionCheckRepository passionCheckRepository;
    private final ProfileAssessmentRepository profileAssessmentRepository;
    private final ChainFullCheckRepository chainFullCheckRepository;
    private final ChainPlanRepository chainPlanRepository;
    private final MonthlyCheckRepository monthlyCheckRepository;
    private final ProverbsText proverbs;
    private final com.visionmapping.repository.TaskItemRepository taskItemRepository;
    private final PartnerStageHistoryService stageHistoryService;
    private final com.visionmapping.repository.ChainWeekActionRepository chainWeekActionRepository;

    /** GS-FR-30: the week starting on the Monday on or before weekStart; this week when left out. */
    public WeeklySummaryResponse weekly(@Nullable LocalDate requested) {
        AppUser user = lookup.currentUser();
        LocalDate today = growthClock.today(user);
        LocalDate week = GrowthClock.weekStart(requested == null ? today : requested);
        return weekly(user, week, today);
    }

    private WeeklySummaryResponse weekly(AppUser user, LocalDate week, LocalDate today) {
        return weekly(user, week, today, weeksData(user.getId(), week, week, today));
    }

    /** V130 (FR-130-06): what several weeks' figures share, each read with one query. */
    private WeeksData weeksData(Long userId, LocalDate firstWeek, LocalDate lastWeek, LocalDate today) {
        LocalDate end = lastWeek.plusDays(6);
        List<LocalDate> starts = firstWeek.datesUntil(lastWeek.plusDays(1), Period.ofWeeks(1)).toList();
        Dream current = dreamRepository.findFirstByUser_IdAndCurrentTrueAndArchivedFalse(userId).orElse(null);
        return new WeeksData(dailyLogService.completeDaysUpTo(userId, end.isAfter(today) ? end : today),
                topThreeService.diligenceByWeek(userId, firstWeek, lastWeek),
                visionStepRepository.findByUser_IdAndArchivedFalseAndPlannedWeekIn(userId, starts).stream()
                        .collect(Collectors.groupingBy(VisionStep::getPlannedWeek)),
                taskItemRepository.findByUser_IdAndArchivedFalse(userId),
                current,
                current == null ? List.of() : visionStepRepository.findActiveForDream(userId, current.getId()),
                chainFullCheckRepository.findByUser_IdOrderByTakenOnDescIdDesc(userId),
                partnerRepository.findByUser_IdAndArchivedFalse(userId),
                moduleCompletionRepository.findByUser_Id(userId));
    }

    private static boolean within(Instant moment, Instant from, Instant to) {
        return !moment.isBefore(from) && !moment.isAfter(to);
    }

    private record WeeksData(DailyLogService.CompleteDays completeDays, Map<LocalDate, TopThreeService.Diligence> diligence,
                             Map<LocalDate, List<VisionStep>> planned, List<com.visionmapping.entity.TaskItem> tasks,
                             @Nullable Dream current, List<VisionStep> currentSteps, List<ChainFullCheck> chainTakes,
                             List<com.visionmapping.entity.Partner> partners,
                             List<com.visionmapping.entity.ModuleCompletion> sessions) {

        private WeeksData {
            diligence = Copies.map(diligence);
            planned = Copies.map(planned);
            tasks = Copies.list(tasks);
            currentSteps = Copies.list(currentSteps);
            chainTakes = Copies.list(chainTakes);
            partners = Copies.list(partners);
            sessions = Copies.list(sessions);
        }
    }

    private WeeklySummaryResponse weekly(AppUser user, LocalDate week, LocalDate today, WeeksData data) {
        Long userId = user.getId();
        LocalDate end = week.plusDays(6);
        ZoneId zone = growthClock.zoneOf(user);
        Instant from = week.atStartOfDay(zone).toInstant();
        Instant to = end.plusDays(1).atStartOfDay(zone).toInstant();
        List<Verse> verses = verseRepository.findByUser_IdAndArchivedFalseAndVerseDateBetween(userId, week, end);
        TopThreeService.Diligence diligence = data.diligence().get(week);
        List<VisionStep> planned = data.planned().getOrDefault(week, List.of());
        int stepsDone = (int) planned.stream().filter(step -> step.getStatus() == WorkStatus.COMPLETED).count();
        int minutes = data.completeDays().minutes(week, end);
        int partnerUpdates = (int) data.partners().stream().filter(partner -> within(partner.getUpdatedAt(), from, to)).count();
        int requests = (int) communicationMessageRepository.countByUser_IdAndArchivedFalseAndCreatedAtBetween(userId, from, to);
        var setbacks = setbackRepository.findByUser_IdAndArchivedFalse(userId);
        int attempts = (int) setbacks.stream()
                .filter(entry -> !entry.getEntryDate().isBefore(week) && !entry.getEntryDate().isAfter(end)).count();
        Engines engines = engines(diligence.finished() > 0, partnerUpdates > 0, requests > 0, attempts > 0, minutes > 0);
        Dream current = data.current();
        // V67 (GW-FR-10): the current week's streak is today's; a past week's is its Sunday's.
        boolean currentWeek = !today.isBefore(week) && !today.isAfter(end);
        LocalDate streakDay = currentWeek || today.isBefore(week) ? today : end;
        List<RelationshipEntry> open = openConflicts(userId);
        List<com.visionmapping.entity.CriticismEntry> criticism =
                criticismRepository.findByUser_IdAndArchivedFalseAndEntryDateBetween(userId, week, end);
        List<ChainFullCheck> chainTakes = data.chainTakes();
        List<com.visionmapping.entity.ChainWeekAction> chainActions = chainWeekActionRepository.findByUser_IdAndWeekStart(userId, week)
                .stream().filter(action -> action.getActionText() != null && !action.getActionText().isBlank()).toList();
        com.visionmapping.dto.response.WeekPlanResponses.TasksDone tasksDone = TaskWeekPlanService.tasksDone(
                TaskWeekPlanService.plannedFor(data.tasks(), week));
        return new WeeklySummaryResponse(week, end, !today.isBefore(end),
                data.completeDays().between(week, end), verses.size(), diligence.percent(), planned.size(), stepsDone,
                planned.isEmpty() ? null : Math.round(stepsDone * 100f / planned.size()), minutes,
                (int) data.sessions().stream().filter(session -> within(session.getCompletedAt(), from, to)).count(), partnerUpdates, requests,
                attempts, criticism.size(),
                characterRepository.findByUser_IdAndArchivedFalseAndEntryDateBetween(userId, week, end).size(),
                open.size(),
                (int) setbacks.stream()
                        .filter(entry -> "OPEN".equals(entry.getStatus())).count(),
                engines,
                passionCheckRepository.findByUser_IdAndWeekStart(userId, week).map(PassionCheck::getEnergy).orElse(null),
                stepsWithoutBackup(data.currentSteps()),
                gapsWithoutSource(userId),
                verseViews(verses),
                data.completeDays().streak(streakDay), currentWeek,
                conflictViews(open, today),
                tasksDone.planned(), tasksDone.done(), tasksDone.percent(), stageHistoryService.between(userId, from, to),
                chainLines(chainTakes), chainTakes.size(),
                (int) chainActions.stream().filter(action -> action.getDoneAt() != null).count(), chainActions.size(),
                (int) criticism.stream().filter(entry -> entry.getChangeMadeOn() != null).count());
    }

    /** V69 (DC-FR-07, BR-69-1): each chain's first and latest Full check score; empty before the first take. */
    static List<com.visionmapping.dto.response.GrowthResponses.ChainLine> chainLines(List<ChainFullCheck> newestFirst) {
        if (newestFirst.isEmpty()) {
            return List.of();
        }
        ChainFullCheck latest = newestFirst.get(0);
        ChainFullCheck first = newestFirst.get(newestFirst.size() - 1);
        List<Integer> latestScores = scores(latest);
        List<Integer> firstScores = scores(first);
        List<com.visionmapping.dto.response.GrowthResponses.ChainLine> lines = new ArrayList<>();
        for (int index = 0; index < GrowthAssessmentService.CHAINS.size(); index++) {
            String key = GrowthAssessmentService.CHAINS.get(index);
            lines.add(new com.visionmapping.dto.response.GrowthResponses.ChainLine(key, index + 1, firstScores.get(index),
                    latestScores.get(index), key.equals(latest.getFocusChain())));
        }
        return lines;
    }

    private static List<Integer> scores(ChainFullCheck take) {
        return java.util.Arrays.stream(take.getScores().split(",")).map(Integer::valueOf).toList();
    }

    static Engines engines(boolean productivity, boolean partnering, boolean persuasion, boolean persistence, boolean time) {
        int used = (productivity ? 1 : 0) + (partnering ? 1 : 0) + (persuasion ? 1 : 0) + (persistence ? 1 : 0) + (time ? 1 : 0);
        return new Engines(productivity, partnering, persuasion, persistence, time, used);
    }

    /** GS-FR-07, BR-07: the current dream's open steps with no backup path. */
    private List<NamedItem> stepsWithoutBackup(List<VisionStep> steps) {
        return inView(steps).stream()
                .filter(step -> step.getStatus() != WorkStatus.COMPLETED)
                .filter(step -> step.getBackupPath() == null || step.getBackupPath().isBlank())
                .sorted(Comparator.comparing(VisionStep::getId))
                .map(step -> new NamedItem(step.getId(), step.getTitle()))
                .toList();
    }

    /** GS-FR-20, BR-13: gaps with no source, "Source needed". */
    private List<RelationshipEntry> openConflicts(Long userId) {
        return relationshipRepository.findByUser_IdAndArchivedFalse(userId).stream()
                .filter(entry -> "OPEN".equals(entry.getStatus()))
                .sorted(Comparator.comparing(RelationshipEntry::getEntryDate).thenComparing(RelationshipEntry::getId))
                .toList();
    }

    private List<com.visionmapping.dto.response.GrowthResponses.VerseResponse> verseViews(List<Verse> verses) {
        return verses.stream().sorted(Comparator.comparing(Verse::getVerseDate))
                .map(verse -> VerseService.toResponse(verse, proverbs)).toList();
    }

    private static List<OpenConflict> conflictViews(List<RelationshipEntry> open, LocalDate today) {
        return open.stream().map(entry -> new OpenConflict(entry.getId(), entry.getPerson(), entry.getEntryDate(),
                (int) Math.max(0, ChronoUnit.DAYS.between(entry.getEntryDate(), today)))).toList();
    }

    /** V130 (FR-130-26): the private parts of this week's figures, read live for a cached dashboard. */
    @Transactional(readOnly = true)
    public GrowthDashboardResponse privatePart(GrowthDashboardResponse dashboard) {
        WeeklySummaryResponse week = dashboard.thisWeek();
        if (week.versesSaved() == 0 && week.openConflicts() == 0) {
            return dashboard;
        }
        Long userId = lookup.userId();
        LocalDate start = week.weekStart();
        return dashboard.withThisWeek(week.withPrivate(
                week.versesSaved() == 0 ? List.of() : verseViews(
                        verseRepository.findByUser_IdAndArchivedFalseAndVerseDateBetween(userId, start, start.plusDays(6))),
                week.openConflicts() == 0 ? List.of()
                        : conflictViews(openConflicts(userId), growthClock.today(lookup.currentUser()))));
    }

    private List<NamedItem> gapsWithoutSource(Long userId) {
        return goalGapRepository.findByUser_IdAndArchivedFalse(userId).stream()
                .filter(GoalGap::sourceNeeded)
                .filter(gap -> gap.getGoal() == null || gap.getGoal().isInView())
                .sorted(Comparator.comparing(GoalGap::getId))
                .map(gap -> new NamedItem(gap.getId(), gap.getDescription()))
                .toList();
    }

    /** GS-FR-31: month is YYYY-MM; this month when left out. */
    public MonthlySummaryResponse monthly(@Nullable String requested) {
        AppUser user = lookup.currentUser();
        Long userId = user.getId();
        LocalDate today = growthClock.today(user);
        YearMonth month = parseMonth(requested, today);
        LocalDate first = month.atDay(1);
        LocalDate last = month.atEndOfMonth();
        ZoneId zone = growthClock.zoneOf(user);
        Instant from = first.atStartOfDay(zone).toInstant();
        Instant to = last.plusDays(1).atStartOfDay(zone).toInstant();
        Map<String, AreaCount> byArea = new LinkedHashMap<>();
        for (Verse verse : verseRepository.findByUser_IdAndArchivedFalseAndVerseDateBetween(userId, first, last)) {
            Long areaId = verse.getVisionArea() == null ? null : verse.getVisionArea().getId();
            String name = verse.getVisionArea() == null ? null : verse.getVisionArea().getName();
            byArea.merge(String.valueOf(areaId), new AreaCount(areaId, name, 1),
                    (a, b) -> new AreaCount(a.visionAreaId(), a.name(), a.count() + 1));
        }
        int rightThing = 0;
        int finished = 0;
        for (LocalDate week = GrowthClock.weekStart(first); !week.isAfter(last); week = week.plusWeeks(1)) {
            TopThreeService.Diligence diligence = topThreeService.diligence(userId, week);
            rightThing += diligence.rightThing();
            finished += diligence.finished();
        }
        LocalDate profileNext = profileAssessmentRepository.findByUser_IdOrderByTakenOnDescIdDesc(userId).stream().findFirst()
                .map(ProfileAssessment::getTakenOn).map(date -> date.plusDays(GrowthAssessmentService.PROFILE_RETAKE_DAYS))
                .orElse(null);
        LocalDate chainNext = chainFullCheckRepository.findByUser_IdOrderByTakenOnDescIdDesc(userId).stream().findFirst()
                .map(ChainFullCheck::getTakenOn).map(date -> date.plusDays(GrowthAssessmentService.CHAIN_RETAKE_DAYS))
                .orElse(null);
        // V69 (DC-FR-09, D-69-8): the engines used in the month, by the same signals as the week's.
        int minutesInMonth = dailyEntryRepository.findByUser_IdAndEntryDateBetweenOrderByEntryDateAsc(userId, first, last).stream()
                .map(DailyEntry::getMinutes).filter(Objects::nonNull).mapToInt(Integer::intValue).sum();
        Engines monthEngines = engines(finished > 0,
                partnerRepository.countByUser_IdAndArchivedFalseAndUpdatedAtBetween(userId, from, to) > 0,
                communicationMessageRepository.countByUser_IdAndArchivedFalseAndCreatedAtBetween(userId, from, to) > 0,
                !setbackRepository.findByUser_IdAndArchivedFalseAndEntryDateBetween(userId, first, last).isEmpty(),
                minutesInMonth > 0);
        List<GoalUpdate> goals = goalRepository.findByUser_IdAndArchivedFalseAndUpdatedAtBetween(userId, from, to).stream()
                .sorted(Comparator.comparing(Goal::getId))
                .map(goal -> new GoalUpdate(goal.getId(), goal.getTitle(), goal.getStatus().name(), goal.getProgressPercent()))
                .toList();
        return new MonthlySummaryResponse(month.toString(), new ArrayList<>(byArea.values()),
                rightThing == 0 ? null : Math.round(finished * 100f / rightThing),
                visionStepRepository.findCompletedBetween(userId, from, to).size(),
                dailyLogService.completeDays(userId, first, last),
                profileNext, profileNext == null || !today.isBefore(profileNext),
                chainNext, chainNext == null || !today.isBefore(chainNext), goals, visionCheck(userId, month, today),
                monthEngines);
    }

    /**
     * V67 (GW-FR-11, GW-FR-16, BR-07): the current dream to review, this month's choice and focus. They open on
     * the month's last day; a past month is open, a month still to come is not.
     */
    private VisionCheck visionCheck(Long userId, YearMonth month, LocalDate today) {
        Dream current = dreamRepository.findFirstByUser_IdAndCurrentTrueAndArchivedFalse(userId).orElse(null);
        MonthlyCheck check = monthlyCheckRepository.findByUser_IdAndMonthStart(userId, month.atDay(1)).orElse(null);
        LocalDate opensOn = month.atEndOfMonth();
        return new VisionCheck(current == null ? null : current.getId(), current == null ? null : current.getTitle(),
                current == null ? null : current.getDescription(), current == null ? null : current.getSuccessDefinition(),
                current == null ? null : current.getTargetDate(),
                check == null ? null : check.getVisionStillFits(), check == null ? null : check.getVisionCheckedOn(),
                check == null ? null : check.getNextMonthFocus(), !today.isBefore(opensOn), opensOn);
    }

    /** V67 (GW-FR-11, BR-67-8): records the month's vision check; the last choice wins. */
    @Transactional
    public MonthlySummaryResponse checkVision(String requested, boolean stillFits) {
        AppUser user = lookup.currentUser();
        LocalDate today = growthClock.today(user);
        YearMonth month = openMonth(requested, today);
        if (dreamRepository.findFirstByUser_IdAndCurrentTrueAndArchivedFalse(user.getId()).isEmpty()) {
            throw new com.visionmapping.exception.BusinessRuleException("Choose a current dream to review your vision.");
        }
        MonthlyCheck check = monthlyCheck(user, month);
        check.setVisionStillFits(stillFits);
        check.setVisionCheckedOn(today);
        monthlyCheckRepository.save(check);
        return monthly(month.toString());
    }

    /** V67 (GW-FR-16): Focus next month; blank clears it. */
    @Transactional
    public MonthlySummaryResponse saveFocus(String requested, @Nullable String focus) {
        AppUser user = lookup.currentUser();
        YearMonth month = openMonth(requested, growthClock.today(user));
        MonthlyCheck check = monthlyCheck(user, month);
        check.setNextMonthFocus(focus == null || focus.isBlank() ? null : focus.trim());
        monthlyCheckRepository.save(check);
        return monthly(month.toString());
    }

    private YearMonth openMonth(String requested, LocalDate today) {
        YearMonth month = parseMonth(requested, today);
        LocalDate opensOn = month.atEndOfMonth();
        if (today.isBefore(opensOn)) {
            throw new com.visionmapping.exception.BusinessRuleException(
                    "This opens on the month's last day, " + opensOn + ".");
        }
        return month;
    }

    private MonthlyCheck monthlyCheck(AppUser user, YearMonth month) {
        return monthlyCheckRepository.findByUser_IdAndMonthStart(user.getId(), month.atDay(1))
                .orElseGet(() -> MonthlyCheck.builder().user(user).monthStart(month.atDay(1)).build());
    }

    private static YearMonth parseMonth(@Nullable String requested, LocalDate today) {
        if (requested == null || requested.isBlank()) {
            return YearMonth.from(today);
        }
        try {
            return YearMonth.parse(requested);
        } catch (DateTimeParseException invalid) {
            throw new com.visionmapping.exception.BusinessRuleException("Give the month as YYYY-MM.");
        }
    }

    /** BR-09: goals done over all goals of the current dream; a goal is done when all its steps are, and it has some. */
    public LaunchStage launchStage(Long userId, @Nullable Dream current) {
        return launchStage(userId, current,
                current == null ? List.of() : visionStepRepository.findActiveForDream(userId, current.getId()));
    }

    private LaunchStage launchStage(Long userId, @Nullable Dream current, List<VisionStep> currentSteps) {
        if (current == null) {
            return new LaunchStage("LAUNCH_PAD", 0, 0, 0);
        }
        List<Goal> goals = goalRepository.findByDream_IdAndUser_IdAndArchivedFalse(current.getId(), userId);
        Map<Long, List<VisionStep>> stepsByGoal = currentSteps.stream()
                .collect(Collectors.groupingBy(step -> step.getGoal().getId()));
        int done = (int) goals.stream().filter(goal -> {
            List<VisionStep> steps = stepsByGoal.getOrDefault(goal.getId(), List.of());
            return !steps.isEmpty() && steps.stream().allMatch(step -> step.getStatus() == WorkStatus.COMPLETED);
        }).count();
        int percent = goals.isEmpty() ? 0 : done * 100 / goals.size();
        return new LaunchStage(stageFor(percent), done, goals.size(), percent);
    }

    static String stageFor(int percent) {
        if (percent >= 100) {
            return "ORBIT";
        }
        if (percent >= 75) {
            return "NEAR_ORBIT";
        }
        if (percent >= 50) {
            return "CLIMB";
        }
        return percent >= 25 ? "LIFT_OFF" : "LAUNCH_PAD";
    }

    /** GS-FR-32: launch stage, this week, the three panels against targets, and eight weeks for the charts. */
    public GrowthDashboardResponse dashboard() {
        AppUser user = lookup.currentUser();
        Long userId = user.getId();
        LocalDate today = growthClock.today(user);
        LocalDate week = GrowthClock.weekStart(today);
        LocalDate firstWeek = week.minusWeeks(CHART_WEEKS - 1L);
        WeeksData data = weeksData(userId, firstWeek, week, today);
        Dream current = data.current();
        WeeklySummaryResponse thisWeek = weekly(user, week, today, data);
        int streak = data.completeDays().streak(today);
        int sessions = data.sessions().size();
        int agreed = (int) data.partners().stream()
                .filter(partner -> partner.getStatus() == PartnerStatus.AGREED || partner.getStatus() == PartnerStatus.ACTIVE
                        || partner.getStatus() == PartnerStatus.COMPLETED)
                .count();
        String band = profileAssessmentRepository.findByUser_IdOrderByTakenOnDescIdDesc(userId).stream().findFirst()
                .map(ProfileAssessment::getBand).orElse(null);
        List<Measure> wisdom = List.of(new Measure("daysComplete", thisWeek.daysComplete(), TARGET_DAYS_COMPLETE),
                new Measure("streak", streak, null), new Measure("versesSaved", thisWeek.versesSaved(), null));
        List<Measure> mentoring = List.of(new Measure("sessionsDone", sessions, TOTAL_SESSIONS),
                new Measure("partnersAgreed", agreed, 1), new Measure("requests", thisWeek.requests(), null));
        List<Measure> conversion = List.of(new Measure("taskDiligencePercent", thisWeek.taskDiligencePercent(), TARGET_DILIGENCE),
                new Measure("stepsDonePercent", thisWeek.stepsDonePercent(), TARGET_STEPS_DONE),
                new Measure("stepsWithoutBackup", thisWeek.stepsWithoutBackup().size(), 0));
        List<WeekPoint> weeks = new ArrayList<>();
        for (int back = CHART_WEEKS - 1; back >= 0; back--) {
            LocalDate start = week.minusWeeks(back);
            List<VisionStep> planned = data.planned().getOrDefault(start, List.of());
            long done = planned.stream().filter(step -> step.getStatus() == WorkStatus.COMPLETED).count();
            weeks.add(new WeekPoint(start, data.diligence().get(start).percent(),
                    planned.isEmpty() ? null : Math.round(done * 100f / planned.size()),
                    data.completeDays().between(start, start.plusDays(6)),
                    TaskWeekPlanService.tasksDone(TaskWeekPlanService.plannedFor(data.tasks(), start)).percent()));
        }
        return new GrowthDashboardResponse(current == null ? null : current.getId(), current == null ? null : current.getTitle(),
                launchStage(userId, current, data.currentSteps()), thisWeek, streak, wisdom, mentoring, conversion, band,
                data.chainTakes().stream().findFirst().map(ChainFullCheck::getFocusChain).orElse(null), weeks,
                data.completeDays().longest(today));
    }

    /** GS-FR-02: profile assessment, full chain check, dream, goals, steps, focus-chain plan, in that order. */
    public SetupChecklistResponse setup() {
        Long userId = lookup.userId();
        Dream current = dreamRepository.findFirstByUser_IdAndCurrentTrueAndArchivedFalse(userId).orElse(null);
        List<Goal> goals = current == null ? List.of() : goalRepository.findByDream_IdAndUser_IdAndArchivedFalse(current.getId(), userId);
        boolean steps = current != null && !visionStepRepository.findActiveForDream(userId, current.getId()).isEmpty();
        String focus = assessmentService.focusChain(userId);
        boolean focusPlan = focus != null && chainPlanRepository.findByUser_IdAndChainKey(userId, focus)
                .map(ChainPlan::getLimitingBelief).filter(text -> !text.isBlank()).isPresent();
        List<SetupItem> items = List.of(
                new SetupItem("profileAssessment", !profileAssessmentRepository.findByUser_Id(userId).isEmpty(), "/profile-assessment"),
                new SetupItem("chainFullCheck", !chainFullCheckRepository.findByUser_Id(userId).isEmpty(), "/assessment"),
                new SetupItem("dream", current != null && current.getWhyImportant() != null && !current.getWhyImportant().isBlank(),
                        "/dreams"),
                new SetupItem("goals", !goals.isEmpty(), stageLink(current, "GOALS", "/dreams")),
                new SetupItem("steps", steps, stageLink(current, "STEPS", "/steps")),
                new SetupItem("focusChainPlan", focusPlan, "/chain-plans"));
        return new SetupChecklistResponse(items, (int) items.stream().filter(SetupItem::done).count());
    }

    /** V113 (FR-113-06): goals and steps are added at their stage of Build my plan; without a current dream, the page as before. */
    private static String stageLink(@org.jspecify.annotations.Nullable Dream current, String stage, String without) {
        return current == null ? without : "/dreams/" + current.getId() + "/build?stage=" + stage;
    }
}
