package com.visionmapping.service.savedonce;

import com.visionmapping.entity.enums.SavedKind;
import com.visionmapping.service.CommunicationMessageService;
import com.visionmapping.service.DreamService;
import com.visionmapping.service.FearEntryService;
import com.visionmapping.service.GoalService;
import com.visionmapping.service.GratitudeEntryService;
import com.visionmapping.service.HabitService;
import com.visionmapping.service.HelperService;
import com.visionmapping.service.ObstacleService;
import com.visionmapping.service.PartnerService;
import com.visionmapping.service.PlanCommentService;
import com.visionmapping.service.ProgressLogService;
import com.visionmapping.service.ReviewService;
import com.visionmapping.service.TaskItemService;
import com.visionmapping.service.VisionAreaService;
import com.visionmapping.service.VisionStepService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/** V118 (FR-118-02): reads a record that was made before as it is now, in the shape its create answers with. */
@Component
@RequiredArgsConstructor
public class SavedRecords {

    private final VisionAreaService visionAreas;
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
    private final HabitService habits;
    private final GratitudeEntryService gratitude;
    private final FearEntryService fears;
    private final PlanCommentService planComments;

    public Object read(SavedKind kind, Long id) {
        return switch (kind) {
            case VISION_AREA -> visionAreas.getVisionArea(id);
            case DREAM -> dreams.getDream(id);
            case GOAL -> goals.getGoal(id);
            case STEP -> steps.getStep(id);
            case TASK -> tasks.getTask(id);
            case OBSTACLE -> obstacles.getObstacle(id);
            case HELPER -> helpers.getHelper(id);
            case PARTNER -> partners.getPartner(id);
            case MESSAGE -> messages.getCommunicationMessage(id);
            case REVIEW -> reviews.getReview(id);
            case PROGRESS_LOG -> progressLogs.getProgressLog(id);
            case HABIT -> habits.getHabit(id);
            case GRATITUDE_ENTRY -> gratitude.getGratitudeEntry(id);
            case FEAR_ENTRY -> fears.getFearEntry(id);
            case PLAN_COMMENT -> planComments.get(id);
        };
    }
}
