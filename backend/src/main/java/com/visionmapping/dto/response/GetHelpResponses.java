package com.visionmapping.dto.response;

import com.visionmapping.util.Copies;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

/** V40 (BRD 40 section 3): what the Get help assistant answers. Nothing here is saved by the assistant (D-40-2). */
public final class GetHelpResponses {

    private GetHelpResponses() {
    }

    /**
     * One answer. Exactly one suggestion is set for the mode, or questions
     * (D-40-7), or note for a crisis reply (D-40-10). rules holds every rule
     * that ran, passed or not. requestId is the usage-log row, when Claude was asked.
     */
    public record GetHelpAnswer(Long requestId, String mode, List<String> questions, DescribeSuggestion describe,
                                MatchSuggestion match, MessageSuggestion message, TaskSuggestion task, FollowUpSuggestion followUp,
                                List<RuleResult> rules, String note) {

        public GetHelpAnswer {
            questions = Copies.list(questions);
            rules = Copies.list(rules);
        }
    }

    /** One rule's result (section 4). message is an English key the browser translates with params. */
    public record RuleResult(String rule, String level, boolean passed, String message, Map<String, String> params, String field) {

        public RuleResult {
            params = Copies.map(params);
        }
    }

    /** DESCRIBE: the four step 1 fields, each with its reason. stepId and taskId are the participant's own (GA-R-01). */
    public record DescribeSuggestion(String title, String obstacleType, String typeReason, String severity, String severityReason,
                                     Long stepId, Long taskId, String placementReason) {
    }

    /** MATCH: the step 2 list ranked, and ideas for a new helper when fewer than two fit well. */
    public record MatchSuggestion(List<RankedHelper> ranked, List<HelperIdea> ideas) {

        public MatchSuggestion {
            ranked = Copies.list(ranked);
            ideas = Copies.list(ideas);
        }
    }

    /** A helper or a partner from the list sent; fit is GOOD, POSSIBLE or POOR. */
    public record RankedHelper(Long helperId, Long partnerId, String fit, String reason) {
    }

    /** A kind of helper to add; never a real person's or organization's name. */
    public record HelperIdea(String kind, String description, String reason) {
    }

    /** REQUEST_MESSAGE: subject, body and the parts used (CLAUDE.md page 9). flagged lists facts not found in the records. */
    public record MessageSuggestion(String subject, String purpose, String request, String benefitToPartner, String expectedOutcome,
                                    String body, List<String> flagged) {

        public MessageSuggestion {
            flagged = Copies.list(flagged);
        }
    }

    /** REQUEST_TASK: a task to use a resource helper. latestDate is the step's (or goal's) target date. */
    public record TaskSuggestion(String title, LocalDate dueDate, Double estimatedHours, String dateReason, Long stepId,
                                 LocalDate latestDate, List<String> flagged) {

        public TaskSuggestion {
            flagged = Copies.list(flagged);
        }
    }

    /** FOLLOW_UP: a follow-up date with its reason, and a short reminder note. */
    public record FollowUpSuggestion(LocalDate followUpDate, String dateReason, String followUpNote, List<String> flagged) {

        public FollowUpSuggestion {
            flagged = Copies.list(flagged);
        }
    }

    /** Section 6: the admin counts, per mode and per rule. Rates are 0 to 1, or null when nothing was counted. */
    public record GetHelpAccuracyMetrics(int days, List<ModeAccuracy> modes, List<RuleAccuracy> rules) {

        public GetHelpAccuracyMetrics {
            modes = Copies.list(modes);
            rules = Copies.list(rules);
        }
    }

    public record ModeAccuracy(String mode, long calls, long questions, long shown, long used, long edited, long dismissed,
                               Double useRate) {
    }

    public record RuleAccuracy(String rule, long answerFails, long checks, long checkFails) {
    }
}
