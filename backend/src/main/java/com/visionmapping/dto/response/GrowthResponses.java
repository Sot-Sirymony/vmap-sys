package com.visionmapping.dto.response;

import com.visionmapping.util.Copies;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

/** V66 (BRD 66.0.0): the response bodies of the personal growth tools. */
public final class GrowthResponses {

    private GrowthResponses() {
    }

    /** One verse of the day's Proverbs chapter (World English Bible, D-66-2). */
    public record ProverbLine(int verse, String text) {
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
            int routineSeconds) {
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
            Long currentDreamId,
            String currentDreamTitle,
            boolean read,
            boolean captured,
            boolean planned,
            boolean reflected,
            boolean complete,
            int streak) {
        public DailyLogResponse {
            chapterText = Copies.list(chapterText);
        }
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
            Instant createdAt) {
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

    /** GS-FR-24: history, newest first, and when the next take opens. */
    public record ChainFullCheckResponse(List<ChainFullTake> takes, LocalDate nextRetakeOn, boolean canTake) {
        public ChainFullCheckResponse {
            takes = Copies.list(takes);
        }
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
            List<LinkedBlocker> innerBlockers) {
        public ChainPlanResponse {
            innerBlockers = Copies.list(innerBlockers);
        }
    }

    public record GoalGapResponse(Long id, Long goalId, String gapType, String description, String source,
            boolean sourceNeeded, Instant createdAt) {
    }

    public record SetbackResponse(Long id, Long goalId, String goalTitle, LocalDate entryDate, String whatHappened,
            String result, String causes, String lesson, String nextTry, String status) {
    }

    public record CriticismResponse(Long id, LocalDate entryDate, String source, String whatSaid, String usefulPart,
            String changePlanned) {
    }

    public record CharacterResponse(Long id, LocalDate entryDate, String quality, String situation, String whatIDid,
            String result) {
    }

    public record RelationshipResponse(Long id, LocalDate entryDate, String person, String whatHappened,
            boolean listenedFirst, boolean answeredGently, boolean admittedPart, boolean didGood, String status) {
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
    public record Engines(boolean productivity, boolean partnering, boolean persuasion, boolean persistence, boolean time,
            int used) {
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
            List<VerseResponse> verses) {
        public WeeklySummaryResponse {
            stepsWithoutBackup = Copies.list(stepsWithoutBackup);
            gapsWithoutSource = Copies.list(gapsWithoutSource);
            verses = Copies.list(verses);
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
            List<GoalUpdate> goalUpdates) {
        public MonthlySummaryResponse {
            versesByLifeArea = Copies.list(versesByLifeArea);
            goalUpdates = Copies.list(goalUpdates);
        }
    }

    /** BR-09 over the current dream's goals. */
    public record LaunchStage(String stage, int goalsDone, int goalsTotal, int percent) {
    }

    public record Measure(String key, Integer value, Integer target) {
    }

    public record WeekPoint(LocalDate weekStart, Integer taskDiligencePercent, Integer stepsDonePercent) {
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
            List<WeekPoint> weeks) {
        public GrowthDashboardResponse {
            wisdom = Copies.list(wisdom);
            mentoring = Copies.list(mentoring);
            dreamConversion = Copies.list(dreamConversion);
            weeks = Copies.list(weeks);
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
            boolean stepDone, Integer minutes, String applied, String lesson, int routineSeconds) {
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
            List<PassionCheckView> passionChecks) {
        public GrowthExport {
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
        }
    }
}
