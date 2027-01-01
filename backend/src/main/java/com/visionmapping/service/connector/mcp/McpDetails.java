package com.visionmapping.service.connector.mcp;

import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;

/**
 * V147 (FR-147-03 to FR-147-05): one plan record in full. Only the fields named
 * here are shown, so a field added to the app later stays in the app until
 * someone puts it on a list. Left out on purpose (BR-147-02): an obstacle's
 * conflict and criticism fields, a partner's warning signs and a dream's
 * decision check.
 */
@Component
@RequiredArgsConstructor
public class McpDetails {

    private static final String DESCRIPTION = "description";
    private static final String LETTER_RANK = "letterRank";
    private static final String ARCHIVE_REASON = "archiveReason";
    private static final String PROGRESS_CUSTOM = "progressCustom";

    static final Map<McpKind, List<String>> FIELDS = Map.of(
            McpKind.AREA, List.of(DESCRIPTION, "visionStatement", LETTER_RANK),
            McpKind.DREAM, List.of(DESCRIPTION, "whyImportant", "successDefinition", "dreamType", LETTER_RANK, "moonshot",
                    "moonshotVision", "imageUrl", "scheduleMode", "scheduleOverrunDetail", PROGRESS_CUSTOM, "current", ARCHIVE_REASON),
            McpKind.GOAL, List.of(DESCRIPTION, "successCriteria", LETTER_RANK, "moonshot", "moonshotVision", "scheduleMode",
                    "scheduleOverrunDetail", PROGRESS_CUSTOM, "manualProgressOverride", ARCHIVE_REASON),
            McpKind.STEP, List.of(DESCRIPTION, "sequenceNumber", "complex", "priority", "estimatedHours", "resources", "gapKind",
                    "backupPath", "switchTrigger", "activePath", "plannedWeek", PROGRESS_CUSTOM, "manualProgressOverride",
                    "overdueReschedules", "coversStepCode", ARCHIVE_REASON),
            McpKind.TASK, List.of(DESCRIPTION, LETTER_RANK, "estimatedHours", "actualHours", "plannedWeek", "startedAt", "completedAt",
                    "cycleTimeDays", "blockedCount", "repeatRuleId", ARCHIVE_REASON),
            McpKind.OBSTACLE, List.of(DESCRIPTION, LETTER_RANK, "rootCause", "creativeAlternatives", "placement", "createdAt", "updatedAt"),
            McpKind.HELPER, List.of("category", "details", "linkUrl", "partnerName", "lastAskedOn", "obstacles"),
            McpKind.PARTNER, List.of("role", "organization", "email", "phone", "strength", "offerType", "primaryMotivator",
                    "workStyleType", "brings", "iOffer", "stage", "lastContactOn", "notes"),
            McpKind.MESSAGE, List.of("audience", "purpose", "hook", "problem", "request", "benefitToPartner", "wordPicture",
                    "expectedOutcome", "objectionsAndAnswers", "socialProof", "valueComparison", "callToAction", "theirLoss", "myProof",
                    "nextStep", "messageBody", "sentOn", "noFollowUp", "result", "replyToMessageId", "relatedObstacleId"),
            McpKind.REVIEW, List.of(LETTER_RANK, "weekStart", "draft", "summary", "completedTasks", "delayedTasks", "blockedTasks",
                    "lessonsLearned", "nextActions", "nextWeekFocus", "topItems", "dreamDecisions", "followUps", "topVerseId",
                    "diligenceClearVision", "diligenceWorkedPlan", "diligenceUsedLeverage", "diligencePriorityFirst",
                    "diligenceSmarterRoute", "diligenceRightlyPlanned", "diligenceRightlyPerformed", "diligenceExpeditious",
                    "diligenceEfficient", "diligenceQualityOutcome", "diligenceScorePercent", "diligenceNote"));

    /** A parent or a linked item: the response's id field, and the kind it points at. */
    private record Link(String field, String as, McpKind kind) {
    }

    private static final List<Link> LINKS = List.of(
            new Link("relatedVisionAreaId", "vision_area", McpKind.AREA), new Link("relatedDreamId", "dream", McpKind.DREAM),
            new Link("relatedGoalId", "goal", McpKind.GOAL), new Link("relatedStepId", "step", McpKind.STEP),
            new Link("relatedTaskId", "task", McpKind.TASK), new Link("visionAreaId", "vision_area", McpKind.AREA),
            new Link("dreamId", "dream", McpKind.DREAM), new Link("goalId", "goal", McpKind.GOAL),
            new Link("stepId", "step", McpKind.STEP), new Link("startsAfterStepId", "starts_after", McpKind.STEP),
            new Link("partnerId", "partner", McpKind.PARTNER), new Link("relatedHelperId", "helper", McpKind.HELPER));

    private final McpSupport support;

    /** The short summary, every readable field that is filled in, and its parent and linked items in short. */
    Map<String, Object> of(McpKind kind, Object record) {
        Map<String, Object> answer = support.summary(kind, record);
        JsonNode node = support.merge().tree(record);
        for (String field : FIELDS.getOrDefault(kind, List.of())) {
            JsonNode value = node.path(field);
            if (!value.isMissingNode() && !value.isNull() && !(value.isArray() && value.isEmpty())) {
                answer.put(McpSupport.snake(field), value);
            }
        }
        if (record instanceof com.visionmapping.dto.response.ObstacleResponse obstacle && obstacle.helpers() != null) {
            answer.put("helpers", obstacle.helpers().stream().map(support::helperLinkSummary).toList());
        }
        for (Link link : LINKS) {
            long id = node.path(link.field()).asLong(0);
            if (id != 0) {
                answer.put(link.as(), support.summary(link.kind(), support.records().get(link.kind(), id)));
            }
        }
        return answer;
    }

    /** One record by its code, in full. */
    Map<String, Object> byCode(String code) {
        McpRecords.Found found = support.records().findByCode(code);
        return of(found.kind(), found.record());
    }
}
