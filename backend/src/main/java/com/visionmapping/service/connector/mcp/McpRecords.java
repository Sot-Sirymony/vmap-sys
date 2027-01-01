package com.visionmapping.service.connector.mcp;

import java.util.Map;
import com.visionmapping.dto.response.TaskItemResponse;
import com.visionmapping.dto.response.VisionStepResponse;
import com.visionmapping.entity.enums.WorkStatus;
import com.visionmapping.dto.request.GrowthRequests;
import com.visionmapping.dto.request.CommunicationMessageRequest;
import com.visionmapping.dto.request.DreamRequest;
import com.visionmapping.dto.request.GoalRequest;
import com.visionmapping.dto.request.HelperRequest;
import com.visionmapping.dto.request.ObstacleRequest;
import com.visionmapping.dto.request.PartnerRequest;
import com.visionmapping.dto.request.ReviewRequest;
import com.visionmapping.dto.request.TaskItemRequest;
import com.visionmapping.dto.request.VisionAreaRequest;
import com.visionmapping.dto.request.VisionStepRequest;
import com.visionmapping.dto.response.ArchiveImpactResponse;
import com.visionmapping.entity.enums.ArchivedKind;
import com.visionmapping.service.ArchiveService;
import com.visionmapping.service.CommunicationMessageService;
import com.visionmapping.service.DreamService;
import com.visionmapping.service.GoalService;
import com.visionmapping.service.HelperService;
import com.visionmapping.service.ObstacleService;
import com.visionmapping.service.PartnerService;
import com.visionmapping.service.ProgressLogService;
import com.visionmapping.service.ReviewService;
import com.visionmapping.service.TaskItemService;
import com.visionmapping.service.VisionAreaService;
import com.visionmapping.service.VisionStepService;
import com.visionmapping.service.support.ArchiveFilter;
import com.visionmapping.service.support.EntityLookup;
import java.util.List;
import java.util.Locale;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;

/**
 * V72.1: one place that knows how to read, change, archive and restore each
 * kind of record, always through the owner-scoped services (NFR-72.1-01).
 * Records are handled as their API responses; id, code and archived are read
 * from their JSON.
 */
@Component
@RequiredArgsConstructor
public class McpRecords {

    static final int MAX_LOOKUP = 1000;
    private static final String ESTIMATE = "estimatedHours";

    private final VisionAreaService areas;
    private final DreamService dreams;
    private final GoalService goals;
    private final VisionStepService steps;
    private final TaskItemService tasks;
    private final ObstacleService obstacles;
    private final HelperService helpers;
    private final PartnerService partners;
    private final CommunicationMessageService messages;
    private final ReviewService reviews;
    private final ProgressLogService progressLogs;
    private final ArchiveService archives;
    private final McpRecordMerge merge;
    private final EntityLookup lookup;

    /** One record of the signed-in user; another person's record is not found. */
    public Object get(McpKind kind, Long id) {
        return switch (kind) {
            case AREA -> areas.getVisionArea(id);
            case DREAM -> dreams.getDream(id);
            case GOAL -> goals.getGoal(id);
            case STEP -> steps.getStep(id);
            case TASK -> tasks.getTask(id);
            case OBSTACLE -> obstacles.getObstacle(id);
            case HELPER -> helpers.getHelper(id);
            case PARTNER -> partners.getPartner(id);
            case MESSAGE -> messages.getCommunicationMessage(id);
            case REVIEW -> reviews.getReview(id);
            case PROGRESS -> progressLogs.getProgressLog(id);
        };
    }

    /** The request type an edit of this kind sends, or null for a kind that is not edited. */
    @Nullable
    public Class<?> requestType(McpKind kind) {
        return switch (kind) {
            case AREA -> VisionAreaRequest.class;
            case DREAM -> DreamRequest.class;
            case GOAL -> GoalRequest.class;
            case STEP -> VisionStepRequest.class;
            case TASK -> TaskItemRequest.class;
            case OBSTACLE -> ObstacleRequest.class;
            case HELPER -> HelperRequest.class;
            case PARTNER -> PartnerRequest.class;
            case MESSAGE -> CommunicationMessageRequest.class;
            case REVIEW -> ReviewRequest.class;
            case PROGRESS -> null;
        };
    }

    /** Saves a full request built by {@link McpRecordMerge#merge}. */
    public Object update(McpKind kind, Long id, Object request) {
        return switch (kind) {
            case AREA -> areas.updateVisionArea(id, (VisionAreaRequest) request);
            case DREAM -> dreams.updateDream(id, (DreamRequest) request);
            case GOAL -> goals.updateGoal(id, (GoalRequest) request);
            case STEP -> steps.updateStep(id, (VisionStepRequest) request);
            case TASK -> tasks.updateTask(id, (TaskItemRequest) request);
            case OBSTACLE -> obstacles.updateObstacle(id, (ObstacleRequest) request);
            case HELPER -> helpers.updateHelper(id, (HelperRequest) request);
            case PARTNER -> partners.updatePartner(id, (PartnerRequest) request);
            case MESSAGE -> messages.updateCommunicationMessage(id, (CommunicationMessageRequest) request);
            case REVIEW -> reviews.updateReview(id, (ReviewRequest) request);
            case PROGRESS -> throw new McpToolException("A progress note cannot be changed; add a new one.");
        };
    }

    /** V147 (FR-147-14): the same, for a request made from {@code changes}; a step's estimate set to nothing is taken off. */
    Object update(McpKind kind, Long id, Object request, Map<String, ?> changes) {
        Object after = update(kind, id, request);
        if (kind == McpKind.STEP && changes.containsKey(ESTIMATE)) {
            Object estimate = changes.get(ESTIMATE);
            if (estimate == null || estimate instanceof JsonNode node && node.isNull()) {
                return steps.clearStepEstimate(id);
            }
        }
        return after;
    }

    /** V149 (FR-149-13): a task that solving an obstacle set free is Blocked again, unless the person went on with it. */
    void blockAgain(Long taskId, String reason) {
        TaskItemResponse task = tasks.getTask(taskId);
        if (!task.archived() && task.status() == WorkStatus.IN_PROGRESS) {
            tasks.blockTask(taskId, reason);
        }
    }

    /** The backup path and planned week of a step, which the app saves apart from its other fields. */
    VisionStepResponse updatePath(Long stepId, GrowthRequests.StepPathRequest request) {
        return steps.updateStepPath(stepId, request);
    }

    /** Archives with the app's own archive service (children go with a parent, as in the app). */
    public void archive(McpKind kind, Long id, @Nullable String reason) {
        switch (kind) {
            case AREA -> areas.archiveVisionArea(id);
            case DREAM -> dreams.archiveDream(id, reason);
            case GOAL -> goals.archiveGoal(id, reason);
            case STEP -> steps.archiveStep(id, false, reason);
            case TASK -> tasks.archiveTask(id, reason);
            case OBSTACLE -> obstacles.archiveObstacle(id);
            case HELPER -> helpers.archiveHelper(id);
            case PARTNER -> partners.archivePartner(id);
            case MESSAGE -> messages.archiveCommunicationMessage(id);
            case REVIEW -> reviews.archiveReview(id);
            case PROGRESS -> progressLogs.archiveProgressLog(id);
        }
    }

    /** V102 (FR-102-11): the plan kinds that are archived with others, or null. */
    @Nullable
    static ArchivedKind groupKind(McpKind kind) {
        return switch (kind) {
            case AREA -> ArchivedKind.VISION_AREA;
            case DREAM -> ArchivedKind.DREAM;
            case GOAL -> ArchivedKind.GOAL;
            case STEP -> ArchivedKind.STEP;
            case TASK -> ArchivedKind.TASK;
            default -> null;
        };
    }

    /** V102: archived records and groups, by the same rules as the app. */
    ArchiveService archives() {
        return archives;
    }

    /** Brings back a record; a plan record with everything that was archived with it (V102). */
    public void restore(McpKind kind, Long id) {
        switch (kind) {
            case AREA -> areas.restoreVisionArea(id);
            case DREAM -> dreams.restoreDream(id);
            case GOAL -> goals.restoreGoal(id);
            case STEP -> steps.restoreStep(id);
            case TASK -> tasks.restoreTask(id);
            case OBSTACLE -> obstacles.restoreObstacle(id);
            case HELPER -> helpers.restoreHelper(id);
            case PARTNER -> partners.restorePartner(id);
            case MESSAGE -> messages.restoreCommunicationMessage(id);
            case REVIEW -> reviews.restoreReview(id);
            case PROGRESS -> throw new McpToolException("A progress note cannot be restored.");
        }
    }

    /** How many children an archive takes with it; null for a kind without children. */
    @Nullable
    public ArchiveImpactResponse impact(McpKind kind, Long id) {
        return switch (kind) {
            case AREA -> areas.visionAreaArchiveImpact(id);
            case DREAM -> dreams.dreamArchiveImpact(id);
            case GOAL -> goals.goalArchiveImpact(id);
            case STEP -> steps.stepArchiveImpact(id);
            default -> null;
        };
    }

    /**
     * Finds a record by its id, or by its code for kinds that have one
     * (FR-72.1-10). Archived records are found too, so they can be restored.
     */
    public Object find(McpKind kind, String ref) {
        Long id = McpArgs.parseId(ref);
        if (id != null) {
            return get(kind, id);
        }
        if (kind.prefix() == null) {
            throw new McpToolException("Give the " + kind.label() + "'s id.");
        }
        String wanted = ref.strip().toUpperCase(Locale.ROOT);
        return withCodes(kind).stream()
                .filter(item -> wanted.equals(merge.value(item, "code").asString(null))
                        || (kind == McpKind.HELPER && wanted.equalsIgnoreCase(merge.value(item, "referenceCode").asString("-"))))
                .findFirst()
                .orElseThrow(() -> McpToolException.notFound("No " + kind.label() + " has the code " + wanted
                        + ". Use find_items or get_plan to look it up."));
    }

    /** Finds a record from a code alone, working out its kind from the prefix. */
    public Found findByCode(String code) {
        McpKind kind = McpKind.ofCode(code);
        if (kind == null) {
            throw new McpToolException("\"" + code + "\" is not a code. Codes start with VA-, D-, G-, S-, T-, H- or P-.");
        }
        return new Found(kind, find(kind, code));
    }

    /** V73: the open records of a plan kind, for the catalogue's read views (FR-73-07). */
    public List<?> list(McpKind kind) {
        PageRequest page = PageRequest.of(0, MAX_LOOKUP);
        return switch (kind) {
            case OBSTACLE -> obstacles.listObstacles(ArchiveFilter.ACTIVE_ONLY);
            case MESSAGE -> messages.listCommunicationMessages(page, ArchiveFilter.ACTIVE_ONLY, null).getContent();
            case REVIEW -> reviews.listReviews(ArchiveFilter.ACTIVE_ONLY);
            default -> withCodes(kind).stream().filter(item -> !archived(item)).toList();
        };
    }

    private List<?> withCodes(McpKind kind) {
        PageRequest page = PageRequest.of(0, MAX_LOOKUP);
        return switch (kind) {
            case AREA -> areas.listVisionAreas(ArchiveFilter.INCLUDE_ARCHIVED);
            case DREAM -> dreams.listDreams(ArchiveFilter.INCLUDE_ARCHIVED);
            case GOAL -> goals.listGoals(ArchiveFilter.INCLUDE_ARCHIVED);
            case STEP -> steps.listSteps(ArchiveFilter.INCLUDE_ARCHIVED);
            case TASK -> tasks.listTasks(ArchiveFilter.INCLUDE_ARCHIVED);
            case HELPER -> helpers.forExport(lookup.userId());
            case PARTNER -> partners.listPartners(page, ArchiveFilter.INCLUDE_ARCHIVED, null).getContent();
            default -> List.of();
        };
    }

    public Long id(Object response) {
        return merge.value(response, "id").asLong(0);
    }

    @Nullable
    public String code(Object response) {
        JsonNode code = merge.value(response, "code");
        return code.isNull() ? null : code.asString("");
    }

    public boolean archived(Object response) {
        return merge.value(response, "archived").asBoolean(false);
    }

    /** A record with its kind. */
    public record Found(McpKind kind, Object record) {
    }
}
