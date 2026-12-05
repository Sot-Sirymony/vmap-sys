package com.visionmapping.service.ai;

import com.fasterxml.jackson.annotation.JsonPropertyDescription;
import com.visionmapping.util.Copies;
import java.util.List;

/**
 * V40 (BRD 40 section 3, D-40-9): the fixed JSON shapes Claude answers the Get
 * help assistant in. The server checks every value before anything is shown.
 */
public final class GetHelpDrafts {

    private GetHelpDrafts() {
    }

    public record DescribeDraft(
            @JsonPropertyDescription("Up to three short questions to ask when the description is too unclear to suggest anything; "
                    + "empty when you can suggest") List<String> questions,
            @JsonPropertyDescription("A short title for the obstacle, at most 80 characters, in the participant's words") String title,
            @JsonPropertyDescription("KNOWLEDGE, SKILL, TIME, MONEY, MOTIVATION, PARTNER, SYSTEM, DECISION or OTHER") String obstacleType,
            @JsonPropertyDescription("One line on why this type fits") String typeReason,
            @JsonPropertyDescription("LOW, MEDIUM, HIGH or CRITICAL") String severity,
            @JsonPropertyDescription("One line on why this severity fits") String severityReason,
            @JsonPropertyDescription("The id of the step it blocks, only from the list given; 0 when none fits") Long stepId,
            @JsonPropertyDescription("The id of the task it blocks, only from the list given and under that step; 0 when none fits")
            Long taskId,
            @JsonPropertyDescription("One line on why it sits there") String placementReason) {
        public DescribeDraft {
            questions = Copies.list(questions);
        }
    }

    public record RankDraft(
            @JsonPropertyDescription("H followed by the helper id, or P followed by the partner id, exactly as listed") String ref,
            @JsonPropertyDescription("GOOD, POSSIBLE or POOR") String fit,
            @JsonPropertyDescription("One line on why, using only what is listed about them") String reason) {
    }

    public record IdeaDraft(
            @JsonPropertyDescription("PERSON, ORGANIZATION, BOOK, COURSE, TOOL, PROCESS, RULE, ACCESS, FUNDING or OTHER") String kind,
            @JsonPropertyDescription("A kind of helper described in general words, never a real person's or organization's name, "
                    + "e.g. 'a statistician at your university'") String description,
            @JsonPropertyDescription("One line on why it fits this obstacle") String reason) {
    }

    public record MatchDraft(
            @JsonPropertyDescription("Every listed helper and partner, best fit first") List<RankDraft> ranked,
            @JsonPropertyDescription("Up to three kinds of new helper, only when fewer than two listed ones fit well; else empty")
            List<IdeaDraft> ideas) {
        public MatchDraft {
            ranked = Copies.list(ranked);
            ideas = Copies.list(ideas);
        }
    }

    public record MessageDraft(
            @JsonPropertyDescription("Up to two short questions when it is unclear what help to ask for; empty when you can write")
            List<String> questions,
            @JsonPropertyDescription("A short subject line") String subject,
            @JsonPropertyDescription("The main purpose, in one sentence") String purpose,
            @JsonPropertyDescription("The one specific request with its size, e.g. '30 minutes to review my survey questions'")
            String request,
            @JsonPropertyDescription("What the partner may gain, honestly, in one sentence") String benefitToPartner,
            @JsonPropertyDescription("What their help will make possible, in one sentence") String expectedOutcome,
            @JsonPropertyDescription("The full message: greeting by name, purpose, request, benefit, outcome, a polite question, "
                    + "sign-off with the participant's first name; 60 to 180 words") String body) {
        public MessageDraft {
            questions = Copies.list(questions);
        }
    }

    public record TaskDraft(
            @JsonPropertyDescription("A short task title starting with a verb, naming the resource") String title,
            @JsonPropertyDescription("Due date as YYYY-MM-DD, between the dates given") String dueDate,
            @JsonPropertyDescription("Hours it will take, between 0.25 and 40") Double estimatedHours,
            @JsonPropertyDescription("One line on why this date") String dateReason) {
    }

    public record FollowUpDraft(
            @JsonPropertyDescription("Follow-up date as YYYY-MM-DD, between the dates given") String followUpDate,
            @JsonPropertyDescription("One line on why this date") String dateReason,
            @JsonPropertyDescription("A polite reminder of two or three lines to send if there is no reply; greet by name") String followUpNote) {
    }
}
