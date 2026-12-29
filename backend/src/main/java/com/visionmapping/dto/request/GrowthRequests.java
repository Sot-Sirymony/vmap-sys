package com.visionmapping.dto.request;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.visionmapping.util.Copies;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.util.List;

/**
 * V66 (BRD 66.0.0): the request bodies of the personal growth tools. A field
 * left out (null) keeps what is saved, unless a record says otherwise.
 */
public final class GrowthRequests {

    private GrowthRequests() {
    }

    /** GS-FR-08 to GS-FR-14: changes to one Daily Log day. topStepId 0 clears the chosen step. */
    public record DailyEntryRequest(
            Boolean readDone,
            @Size(max = 1000) String actionText,
            Long topStepId,
            Boolean stepDone,
            @Min(0) @Max(1440) Integer minutes,
            @Pattern(regexp = "^(YES|PARTLY|NO)$") String applied,
            @Size(max = 2000) String lesson,
            @Min(0) @Max(3600) Integer addRoutineSeconds,
            // V67 (GW-FR-09).
            @Size(max = 2000, message = "Keep it to 2,000 characters.") String whatHappened) {
    }

    /** BR-01: the browser's time zone, saved when the user has none yet. */
    public record TimeZoneRequest(@NotBlank @Size(max = 60) String timeZone) {
    }

    /** GS-FR-09: a saved verse. verseDate defaults to today. */
    public record VerseRequest(
            @NotBlank @Size(max = 60) String reference,
            @NotBlank @Size(max = 1000) String ownWords,
            Long visionAreaId,
            @Size(max = 1000) String whyMatters,
            boolean ofTheDay,
            LocalDate verseDate,
            // V67 (GW-FR-02, BR-67-2): both set to link the verse to its text, both null for a typed reference.
            Integer chapter,
            Integer verseNumber) {
    }

    /** V136 (FR-136-10): Keep. source says which originals the translation was made from. */
    public record VerseTranslationRequest(
            @Size(max = 4000) String verseText,
            @Size(max = 4000) String ownWords,
            @Size(max = 4000) String whyMatters,
            boolean edited,
            @NotBlank @Pattern(regexp = "^[0-9a-f]{64}$") String source) {
    }

    /** GS-FR-15: scores for one of today's top 3. */
    public record FocusScoreRequest(
            @NotNull @Pattern(regexp = "^(STEP|TASK)$") String kind,
            @NotNull Long itemId,
            Boolean rightThing,
            @Min(1) @Max(5) Integer quality,
            Boolean finished) {
    }

    /** GS-FR-18: ten answers, each 1 to 5. */
    public record ProfileAssessmentRequest(@NotNull @Size(min = 10, max = 10) List<@NotNull @Min(1) @Max(5) Integer> answers) {
        public ProfileAssessmentRequest {
            answers = com.visionmapping.util.Copies.list(answers);
        }
    }

    /** GS-FR-24: eighteen answers, each 1 to 10, three per chain in chain order. */
    public record ChainFullCheckRequest(@NotNull @Size(min = 18, max = 18) List<@NotNull @Min(1) @Max(10) Integer> answers) {
        public ChainFullCheckRequest {
            answers = com.visionmapping.util.Copies.list(answers);
        }
    }

    /** GS-FR-25: the plan for one chain. */
    public record ChainPlanRequest(
            @Size(max = 1000) String limitingBelief,
            @Size(max = 1000) String counterStatement,
            @Size(max = 1000) String weekAction,
            @NotNull @Pattern(regexp = "^(NOT_STARTED|IN_PROGRESS|DONE)$") String status) {
    }

    /** GS-FR-20: a gap on a goal. */
    public record GoalGapRequest(
            @NotNull Long goalId,
            @NotNull @Pattern(regexp = "^(SKILL|RESOURCE)$") String gapType,
            @NotBlank @Size(max = 1000) String description,
            @Size(max = 500) String source,
            // V68 (D-68-4, BR-68-4): one source only: a partner, a helper or the text above.
            @Positive Long partnerId,
            @Positive Long helperId,
            // V68 (D-68-5): resource gaps only.
            @Pattern(regexp = "^(|MONEY|TIME|EQUIPMENT|CONTACTS|OTHER)$") String resourceType) {

        /** A gap with a text source only, as before V68. */
        public GoalGapRequest(Long goalId, String gapType, String description, String source) {
            this(goalId, gapType, description, source, null, null, null);
        }
    }

    /** V68 (GM-FR-05): close or reopen a gap. */
    public record GapClosedRequest(@NotNull Boolean closed) {
    }

    /** V68 (GM-FR-01): the optional note on a module's action step. */
    public record ActionStepRequest(@Size(max = 1000, message = "Keep it to 1,000 characters.") String note) {
    }

    /**
     * V68 (GM-FR-02, BR-68-1): plan tasks for a week; blank clears it.
     * V111 (FR-111-18): steps too. At least one task or step.
     */
    public record PlannedWeekRequest(
            @Size(max = 500) java.util.List<@NotNull @Positive Long> taskIds,
            @NotNull @Pattern(regexp = "^(|\\d{4}-\\d{2}-\\d{2})$", message = "Choose a week.") String plannedWeek,
            @Size(max = 500) java.util.List<@NotNull @Positive Long> stepIds) {
        public PlannedWeekRequest {
            taskIds = Copies.list(taskIds);
            stepIds = Copies.list(stepIds);
        }

        /** Tasks only, as before V111. */
        public PlannedWeekRequest(java.util.List<Long> taskIds, String plannedWeek) {
            this(taskIds, plannedWeek, null);
        }

        /** The chosen tasks; empty when left out. */
        public List<Long> tasks() {
            return taskIds == null ? List.of() : taskIds;
        }

        public List<Long> steps() {
            return stepIds == null ? List.of() : stepIds;
        }

        @AssertTrue(message = "Choose at least one task or step.")
        @JsonIgnore
        public boolean isSomethingChosen() {
            return !tasks().isEmpty() || !steps().isEmpty();
        }
    }

    /** GS-FR-23: an attempt or setback. COMPLETE needs a lesson and a next try (BR-14). */
    public record SetbackRequest(
            Long goalId,
            LocalDate entryDate,
            @NotBlank @Size(max = 2000) String whatHappened,
            @Size(max = 1000) String result,
            @Size(max = 2000) String causes,
            @Size(max = 2000) String lesson,
            @Size(max = 1000) String nextTry,
            @NotNull @Pattern(regexp = "^(OPEN|COMPLETE)$") String status) {
    }

    /** GS-FR-26. */
    public record CriticismRequest(
            LocalDate entryDate,
            @NotBlank @Size(max = 200) String source,
            @NotBlank @Size(max = 2000) String whatSaid,
            @Size(max = 2000) String usefulPart,
            @Size(max = 2000) String changePlanned) {
    }

    /** V69 (DC-FR-08): made false clears the date; made true with no date means today. */
    public record ChangeMadeRequest(@NotNull Boolean made, LocalDate madeOn) {
    }

    /** V69 (DC-FR-04): ticks or unticks a week's chain action. */
    public record WeekActionDoneRequest(@NotNull Boolean done) {
    }

    /** V107 (FR-107-14): the task an entry led to; null forgets it. */
    public record EntryTaskRequest(@Positive Long taskId) {
    }

    /** GS-FR-28. */
    public record CharacterRequest(
            LocalDate entryDate,
            @NotBlank @Size(max = 100) String quality,
            @NotBlank @Size(max = 2000) String situation,
            @Size(max = 2000) String whatIDid,
            @Size(max = 2000) String result) {
    }

    /** GS-FR-29. */
    public record RelationshipRequest(
            LocalDate entryDate,
            @NotBlank @Size(max = 200) String person,
            @NotBlank @Size(max = 2000) String whatHappened,
            boolean listenedFirst,
            boolean answeredGently,
            boolean admittedPart,
            boolean didGood,
            @NotNull @Pattern(regexp = "^(OPEN|RESOLVED)$") String status,
            // V67 (GW-FR-08): left out keeps it.
            @Size(max = 2000, message = "Keep it to 2,000 characters.") String outcome) {
    }

    /** GS-FR-27: this week's passion check. */
    public record PassionCheckRequest(@NotNull @Min(1) @Max(5) Integer energy, @Size(max = 2000) String whyMatters) {
    }

    /** GS-FR-06, GS-FR-07: a step's backup path. Blank clears a text; plannedWeek blank clears it. */
    public record StepPathRequest(
            @Size(max = 1000) String backupPath,
            @Size(max = 500) String switchTrigger,
            @Pattern(regexp = "^(|MAIN|BACKUP)$") String activePath,
            @Pattern(regexp = "^(|\\d{4}-\\d{2}-\\d{2})$") String plannedWeek) {
    }

    /** V67 (GW-FR-11, D-67-9): true = It still fits; false = the dream was updated. */
    public record VisionCheckRequest(@NotNull Boolean stillFits) {
    }

    /** V67 (GW-FR-16): Focus next month; blank clears it. */
    public record MonthFocusRequest(@Size(max = 500, message = "Keep it to 500 characters.") String nextMonthFocus) {
    }

    /** V67 (GW-FR-15): left out keeps it. */
    public record GrowthSettingsRequest(Boolean hideWisdom) {
    }
}
