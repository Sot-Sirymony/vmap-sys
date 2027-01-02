package com.visionmapping.dto.response;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.visionmapping.entity.enums.WorkStatus;
import com.visionmapping.util.Copies;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import org.jspecify.annotations.Nullable;

/** V66 (BRD 66.0.0): the response bodies of the personal growth tools. */
public final class GrowthResponses {

    private GrowthResponses() {
    }

    /**
     * One verse of Proverbs: the World English Bible text (D-66-2). V137 (BRD 137): the web app's Daily Log also carries the Khmer words. {@code kmFrom} and
     * {@code kmTo} are the verses those words cover: the same number, unless the Khmer version joins verses.
     */
    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record ProverbLine(int verse, String text, String textKm, Integer kmFrom, Integer kmTo) {
        public ProverbLine(int verse, String text) {
            this(verse, text, null, null, null);
        }
    }

    /**
     * V137 (FR-137-01, FR-137-08): the Khmer version on this server, with the notice its rights holder asks for,
     * and the Khmer words of the day's saved verse.
     */
    public record KhmerProverbs(String version, String notice, ProverbLine verseOfDay) {
    }

    /** A step with where it sits, for the Daily Log's top dream step. */
    public record StepRef(Long id, String code, String title, String goalTitle, String status, LocalDate plannedWeek) {
    }

    public record DailyEntryView(
            boolean readDone,
            String actionText,
            StepRef topStep,
            boolean stepDone,
            Integer minutes,
            String applied,
            String lesson,
            int routineSeconds,
            // V67 (GW-FR-09).
            String whatHappened) {
    }

    /** V67 (GW-FR-01): a chapter skipped by a short month, offered as extra reading on its last day. */
    public record ExtraChapter(int chapter, List<ProverbLine> lines) {
        public ExtraChapter {
            lines = Copies.list(lines);
        }
    }

    /** GS-FR-08 to GS-FR-14: one Daily Log day. */
    public record DailyLogResponse(
            LocalDate date,
            LocalDate today,
            String timeZone,
            boolean timeZoneSaved,
            int chapter,
            List<ProverbLine> chapterText,
            DailyEntryView entry,
            VerseResponse verseOfDay,
            StepRef suggestedStep,
            // V69 (D-69-9): false when the suggested step is the fallback, not planned for this week.
            boolean suggestedPlanned,
            Long currentDreamId,
            String currentDreamTitle,
            boolean read,
            boolean captured,
            boolean planned,
            boolean reflected,
            boolean complete,
            int streak,
            // V67 (GW-FR-01): only on the last day of a month shorter than 31 days.
            List<ExtraChapter> extraReading,
            // V137: only on the web app's endpoints, and only once a Khmer text is loaded.
            @JsonInclude(JsonInclude.Include.NON_NULL) KhmerProverbs khmer) {
        public DailyLogResponse {
            chapterText = Copies.list(chapterText);
            extraReading = Copies.list(extraReading);
        }
    }

    /**
     * V69 (DC-FR-05, D-69-9, BR-69-4): today's Next dream step, the same on Today and in the Daily Log. step is null
     * when there is no current dream (dreamId null) or no step is open; hasSteps tells an empty dream from a finished one.
     */
    public record NextDreamStepResponse(
            LocalDate date,
            Long dreamId,
            String dreamTitle,
            StepRef step,
            String goalTitle,
            boolean plannedThisWeek,
            boolean chosen,
            List<StepRef> openSteps,
            boolean hasSteps) {
        public NextDreamStepResponse {
            openSteps = Copies.list(openSteps);
        }
    }

    /** V136 (FR-136-10 to FR-136-13): a kept Khmer translation. */
    public record VerseTranslation(String verseText, String ownWords, String whyMatters, boolean edited, boolean outOfDate,
            String source) {
    }

    public record VerseResponse(
            Long id,
            String reference,
            String ownWords,
            Long visionAreaId,
            String visionAreaName,
            String whyMatters,
            boolean ofTheDay,
            LocalDate verseDate,
            Instant createdAt,
            // V67 (D-67-2, GW-FR-03): where it is in Proverbs and its WEB text; all null for a typed reference.
            Integer chapter,
            Integer verseNumber,
            String verseText,
            // V107 (FR-107-02).
            boolean archived,
            // V136: the fingerprint of the originals now, and the kept Khmer translation, if any.
            String source,
            VerseTranslation translation) {
    }

    /** GS-FR-15, GS-FR-17: one of today's top 3 with its scores. */
    public record TopItem(String kind, Long id, String code, String title, String status, int position,
            Boolean rightThing, Integer quality, Boolean finished) {
    }

    public record TopThreeResponse(LocalDate date, List<TopItem> items, LocalDate weekStart, Integer taskDiligencePercent,
            int rightThingCount, int rightThingFinished) {
        public TopThreeResponse {
            items = Copies.list(items);
        }
    }

    public record ProfileTake(Long id, LocalDate takenOn, List<Integer> answers, int total, String band) {
        public ProfileTake {
            answers = Copies.list(answers);
        }
    }

    /** GS-FR-18: history, newest first, and when the next take opens. */
    public record ProfileAssessmentResponse(List<ProfileTake> takes, LocalDate nextRetakeOn, boolean canTake) {
        public ProfileAssessmentResponse {
            takes = Copies.list(takes);
        }
    }

    public record ChainScore(String chainKey, int number, int score) {
    }

    public record ChainFullTake(Long id, LocalDate takenOn, List<Integer> answers, List<ChainScore> scores, String focusChain) {
        public ChainFullTake {
            answers = Copies.list(answers);
            scores = Copies.list(scores);
        }
    }

    /**
     * GS-FR-24: history, newest first, and when the next take opens. V69 (D-69-2, BR-69-2): the help lines the
     * admin set for crisis replies, for the support box; null when none are set. Nothing about the box is stored.
     */
    public record ChainFullCheckResponse(List<ChainFullTake> takes, LocalDate nextRetakeOn, boolean canTake, String helpLines) {
        public ChainFullCheckResponse {
            takes = Copies.list(takes);
        }

        public ChainFullCheckResponse(List<ChainFullTake> takes, LocalDate nextRetakeOn, boolean canTake) {
            this(takes, nextRetakeOn, canTake, null);
        }
    }

    /** V69 (DC-FR-04): one week's action for a chain. */
    public record WeekActionView(Long id, LocalDate weekStart, String actionText, boolean done) {
    }

    public record LinkedBlocker(Long id, String blocker, String status) {
    }

    /** GS-FR-25: one chain's plan; id is null until saved. */
    public record ChainPlanResponse(
            Long id,
            String chainKey,
            int number,
            boolean focus,
            Integer score,
            String limitingBelief,
            String counterStatement,
            String weekAction,
            String status,
            List<LinkedBlocker> innerBlockers,
            // V69 (DC-FR-01): every Full check score of this chain, oldest first.
            List<Integer> scoreHistory,
            // V69 (DC-FR-04, D-69-4): this week's action row, last week's text for Use again, and earlier weeks.
            LocalDate weekStart,
            Long weekActionId,
            boolean weekActionDone,
            String lastWeekAction,
            List<WeekActionView> earlierWeeks) {
        public ChainPlanResponse {
            innerBlockers = Copies.list(innerBlockers);
            scoreHistory = Copies.list(scoreHistory);
            earlierWeeks = Copies.list(earlierWeeks);
        }

        public ChainPlanResponse(Long id, String chainKey, int number, boolean focus, Integer score, String limitingBelief,
                String counterStatement, String weekAction, String status, List<LinkedBlocker> innerBlockers) {
            this(id, chainKey, number, focus, score, limitingBelief, counterStatement, weekAction, status, innerBlockers,
                    List.of(), null, null, false, null, List.of());
        }
    }

    public record GoalGapResponse(Long id, Long goalId, String gapType, String description, String source,
            boolean sourceNeeded, Instant createdAt,
            // V68 (GM-FR-04 to GM-FR-06): the partner or helper source, the resource type and when it was closed.
            Long partnerId, String partnerName, Long helperId, String helperName, String resourceType, Instant closedAt) {

        /** The gap as before V68. */
        public GoalGapResponse(Long id, Long goalId, String gapType, String description, String source, boolean sourceNeeded,
                Instant createdAt) {
            this(id, goalId, gapType, description, source, sourceNeeded, createdAt, null, null, null, null, null, null);
        }
    }

    public record SetbackResponse(Long id, Long goalId, String goalTitle, LocalDate entryDate, String whatHappened,
            String result, String causes, String lesson, String nextTry, String status, boolean archived) {
    }

    /** V69 (DC-FR-08): changeMadeOn is the day the change was made, or null. */
    public record CriticismResponse(Long id, LocalDate entryDate, String source, String whatSaid, String usefulPart,
            String changePlanned, LocalDate changeMadeOn, boolean archived) {
    }

    public record CharacterResponse(Long id, LocalDate entryDate, String quality, String situation, String whatIDid,
            String result, boolean archived) {
    }

    public record RelationshipResponse(Long id, LocalDate entryDate, String person, String whatHappened,
            boolean listenedFirst, boolean answeredGently, boolean admittedPart, boolean didGood, String status,
            // V67 (GW-FR-08).
            String outcome, boolean archived) {
    }

    /** V67 (GW-FR-10, BR-08): an open relationship entry, listed in every weekly summary until resolved. */
    public record OpenConflict(Long id, String person, LocalDate entryDate, int daysOpen) {
    }

    public record PassionCheckView(Long id, LocalDate weekStart, Long dreamId, int energy, String whyMatters) {
    }

    /** GS-FR-27, BR-15. */
    public record PassionCheckResponse(LocalDate weekStart, PassionCheckView thisWeek, List<PassionCheckView> history,
            boolean revisitPrompt, Long currentDreamId, String currentDreamTitle, String currentDreamWhy) {
        public PassionCheckResponse {
            history = Copies.list(history);
        }
    }

    public record NamedItem(Long id, String title) {
    }

    /** BR-16: the five engines counted. */
    /** V69 (D-69-8): total is the number of engines counted, so screens never assume five. */
    public record Engines(boolean productivity, boolean partnering, boolean persuasion, boolean persistence, boolean time,
            int used, int total) {
        public static final int COUNTED = 5;

        public Engines(boolean productivity, boolean partnering, boolean persuasion, boolean persistence, boolean time, int used) {
            this(productivity, partnering, persuasion, persistence, time, used, COUNTED);
        }
    }

    /** V69 (DC-FR-07): one chain's first and latest Full check scores. */
    public record ChainLine(String chainKey, int number, int first, int latest, boolean focus) {
    }

    /** GS-FR-30, D-66-12: Monday to Sunday. */
    public record WeeklySummaryResponse(
            LocalDate weekStart,
            LocalDate weekEnd,
            boolean sundayOpen,
            int daysComplete,
            int versesSaved,
            Integer taskDiligencePercent,
            int stepsPlanned,
            int stepsDone,
            Integer stepsDonePercent,
            int minutesOnDream,
            int sessionsDone,
            int partnerUpdates,
            int requests,
            int attempts,
            int criticismEntries,
            int characterEntries,
            int openConflicts,
            int openSetbacks,
            Engines engines,
            Integer passionEnergy,
            List<NamedItem> stepsWithoutBackup,
            List<NamedItem> gapsWithoutSource,
            List<VerseResponse> verses,
            // V67 (GW-FR-10): the streak on the week's Sunday, or today for the current week (currentWeek true).
            int streak,
            boolean currentWeek,
            List<OpenConflict> openConflictList,
            // V68 (GM-FR-08, D-68-2, BR-68-2): Tasks done % (null when nothing is planned) and the week's stage changes.
            int tasksPlanned,
            int tasksDone,
            Integer tasksDonePercent,
            List<com.visionmapping.dto.response.WeekPlanResponses.StageChange> stageChanges,
            // V69 (DC-FR-07, DC-FR-08): chain scores (empty before the first Full check), the number of Full checks,
            // the week's chain actions and the criticism entries with their change made.
            List<ChainLine> chains,
            int chainTakes,
            int chainActionsDone,
            int chainActionsCount,
            int criticismChangesMade) {
        public WeeklySummaryResponse {
            stageChanges = Copies.list(stageChanges);
            chains = Copies.list(chains);
            stepsWithoutBackup = Copies.list(stepsWithoutBackup);
            gapsWithoutSource = Copies.list(gapsWithoutSource);
            verses = Copies.list(verses);
            openConflictList = Copies.list(openConflictList);
        }

        /** V130 (FR-130-26): the same week with these verses and named conflicts, or with none for the cache. */
        public WeeklySummaryResponse withPrivate(List<VerseResponse> saved, List<OpenConflict> conflicts) {
            return new WeeklySummaryResponse(weekStart, weekEnd, sundayOpen, daysComplete, versesSaved, taskDiligencePercent, stepsPlanned, stepsDone, stepsDonePercent, minutesOnDream, sessionsDone, partnerUpdates, requests, attempts, criticismEntries, characterEntries, openConflicts, openSetbacks, engines, passionEnergy, stepsWithoutBackup, gapsWithoutSource, saved, streak, currentWeek, conflicts, tasksPlanned, tasksDone, tasksDonePercent, stageChanges, chains, chainTakes, chainActionsDone, chainActionsCount, criticismChangesMade);
        }
    }

    public record AreaCount(Long visionAreaId, String name, int count) {
    }

    public record GoalUpdate(Long id, String title, String status, java.math.BigDecimal progressPercent) {
    }

    /** GS-FR-31. */
    public record MonthlySummaryResponse(
            String month,
            List<AreaCount> versesByLifeArea,
            Integer taskDiligencePercent,
            int stepsDone,
            int completeDays,
            LocalDate profileRetakeOn,
            boolean profileRetakeDue,
            LocalDate chainRetakeOn,
            boolean chainRetakeDue,
            List<GoalUpdate> goalUpdates,
            // V67 (GW-FR-11, GW-FR-16): the vision check card and Focus next month.
            VisionCheck visionCheck,
            // V69 (DC-FR-09, D-69-8): the engines used in the month.
            Engines enginesThisMonth) {
        public MonthlySummaryResponse {
            versesByLifeArea = Copies.list(versesByLifeArea);
            goalUpdates = Copies.list(goalUpdates);
        }
    }

    /**
     * V67 (GW-FR-11, GW-FR-16, BR-07): the current dream to review, this month's choice and focus, and when they
     * open (the month's last day; a past month is open).
     */
    public record VisionCheck(
            Long dreamId,
            String dreamTitle,
            String description,
            String successDefinition,
            LocalDate targetDate,
            Boolean stillFits,
            LocalDate checkedOn,
            String nextMonthFocus,
            boolean open,
            LocalDate opensOn) {
    }

    /** BR-09 over the current dream's goals. */
    public record LaunchStage(String stage, int goalsDone, int goalsTotal, int percent) {
    }

    public record Measure(String key, Integer value, Integer target) {
    }

    /** V67 (GW-FR-12): completeDays is 0 to 7; a percent with nothing to measure is null (a gap, not 0). */
    public record WeekPoint(LocalDate weekStart, Integer taskDiligencePercent, Integer stepsDonePercent, int completeDays,
            // V68 (GM-FR-09): the week's Tasks done %, or null with nothing planned.
            Integer tasksDonePercent) {
    }

    /** GS-FR-32: launch stage, this week and the three framework panels against targets. */
    public record GrowthDashboardResponse(
            Long currentDreamId,
            String currentDreamTitle,
            LaunchStage launchStage,
            WeeklySummaryResponse thisWeek,
            int streak,
            List<Measure> wisdom,
            List<Measure> mentoring,
            List<Measure> dreamConversion,
            String profileBand,
            String focusChain,
            List<WeekPoint> weeks,
            // V67 (GW-FR-12).
            int longestStreak) {
        public GrowthDashboardResponse {
            wisdom = Copies.list(wisdom);
            mentoring = Copies.list(mentoring);
            dreamConversion = Copies.list(dreamConversion);
            weeks = Copies.list(weeks);
        }

        public GrowthDashboardResponse withThisWeek(WeeklySummaryResponse week) {
            return new GrowthDashboardResponse(currentDreamId, currentDreamTitle, launchStage, week, streak, wisdom, mentoring, dreamConversion, profileBand, focusChain, weeks, longestStreak);
        }
    }

    public record SetupItem(String key, boolean done, String link) {
    }

    /** GS-FR-02: the guided setup, in order. */
    public record SetupChecklistResponse(List<SetupItem> items, int done) {
        public SetupChecklistResponse {
            items = Copies.list(items);
        }
    }

    /** GS-NFR-07: one Daily Log day as exported. */
    public record DailyEntryExport(LocalDate entryDate, int chapter, boolean readDone, String actionText, Long topStepId,
            boolean stepDone, Integer minutes, String applied, String lesson, int routineSeconds, String whatHappened) {
    }

    /** V67 (GW-NFR-06): one month's vision check as exported. */
    public record MonthlyCheckExport(LocalDate monthStart, Boolean visionStillFits, LocalDate visionCheckedOn,
            String nextMonthFocus) {
    }

    /** GS-NFR-07: every V66 record of the user, archived ones included. */
    public record GrowthExport(
            List<VerseResponse> verses,
            List<DailyEntryExport> dailyEntries,
            List<ProfileTake> profileAssessments,
            List<ChainFullTake> chainFullChecks,
            List<ChainPlanResponse> chainPlans,
            List<GoalGapResponse> goalGaps,
            List<SetbackResponse> setbacks,
            List<CriticismResponse> criticismEntries,
            List<CharacterResponse> characterEntries,
            List<RelationshipResponse> relationshipEntries,
            List<PassionCheckView> passionChecks,
            List<MonthlyCheckExport> monthlyChecks,
            // V68 (GM-NFR-04): every partner status change (inside a stage too) and the first module opens.
            List<PartnerStatusChangeExport> partnerStatusChanges,
            List<ModuleOpenExport> moduleOpens,
            // V69 (DC-NFR-05): every week's chain action.
            List<WeekActionExport> chainWeekActions) {
        public GrowthExport {
            chainWeekActions = Copies.list(chainWeekActions);
            partnerStatusChanges = Copies.list(partnerStatusChanges);
            moduleOpens = Copies.list(moduleOpens);
            verses = Copies.list(verses);
            dailyEntries = Copies.list(dailyEntries);
            profileAssessments = Copies.list(profileAssessments);
            chainFullChecks = Copies.list(chainFullChecks);
            chainPlans = Copies.list(chainPlans);
            goalGaps = Copies.list(goalGaps);
            setbacks = Copies.list(setbacks);
            criticismEntries = Copies.list(criticismEntries);
            characterEntries = Copies.list(characterEntries);
            relationshipEntries = Copies.list(relationshipEntries);
            passionChecks = Copies.list(passionChecks);
            monthlyChecks = Copies.list(monthlyChecks);
        }
    }

    public record PartnerStatusChangeExport(Long partnerId, String fromStatus, String toStatus, Instant changedAt) {
    }

    public record ModuleOpenExport(int moduleNumber, Instant firstOpenedAt) {
    }

    public record WeekActionExport(String chainKey, LocalDate weekStart, String actionText, Instant doneAt) {
    }

    /**
     * V107 (FR-107-28): where the user is on the path. Each part is null, or 0, when there is nothing to say. It holds
     * the user's own words, for the user only.
     */
    public record WhereIAmResponse(@Nullable NextLesson nextLesson, @Nullable WeekAction weekAction, long setbacksWithoutNextTry,
            long changesNotMade, @Nullable ReadyAgain readyAgain) {

        public record NextLesson(Integer number, String title) {
        }

        /** This week's action of the focus chain. */
        public record WeekAction(String text, boolean done) {
        }

        /** The check that has been open for a new take the longest: FULL or PROFILE. */
        public record ReadyAgain(String check, LocalDate since) {
        }
    }

    /** V107 (FR-107-14): the task an entry led to, as it is now. */
    public record EntryTaskResponse(Long entryId, Long taskId, String title, WorkStatus status, LocalDate dueDate, boolean archived) {
    }

    /**
     * V107 (FR-107-08, FR-107-09, BR-107-2): who can read the caller's private entries at this moment.
     *
     * @param coachName          the coach of the caller's active cohort, or null
     * @param coachReadsJournals whether that coach can read fears, attitude and inner blockers
     * @param dreamCoachReadsJournals whether the Dream Coach uses fears and attitude in its answers
     * @param planApps           connected apps that can read the plan, with it verses, checks, chain plans and passion checks
     * @param reflectionApps     connected apps that can read the journals and logs, by name
     * @param criticismApps      connected apps that can also read the Criticism Log
     */
    public record PrivacyResponse(String coachName, boolean coachReadsJournals, boolean dreamCoachReadsJournals,
            boolean assistantReadsPlan, boolean assistantReadsReflections, boolean assistantReadsCriticism, List<String> planApps,
            List<String> reflectionApps, List<String> criticismApps) {
        public PrivacyResponse {
            planApps = Copies.list(planApps);
            reflectionApps = Copies.list(reflectionApps);
            criticismApps = Copies.list(criticismApps);
        }
    }

    /** V67 (GW-FR-15, D-67-8): the user's growth settings. */
    public record GrowthSettingsResponse(boolean hideWisdom) {
    }
}
