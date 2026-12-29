package com.visionmapping.dto.response;

import com.visionmapping.util.Copies;
import java.util.List;

/**
 * Everything a coach may read about one participant (D-8). The journal lists
 * are null unless the participant shares journals with their coach.
 */
public record CoachParticipantDetailResponse(
        CoachParticipantResponse summary,
        List<DreamResponse> dreams,
        List<GoalResponse> goals,
        List<VisionStepResponse> steps,
        List<TaskItemResponse> tasks,
        boolean journalsShared,
        List<FearEntryResponse> fearEntries,
        List<AttitudeCheckInResponse> attitudeCheckIns,
        List<CoachCommentResponse> comments,
        // V9 (v0.1 FR-11): null until the participant saves a pitch.
        PitchReviewResponse pitch,
        // V31 v2 (DC-FR-67): dreams whose plan was built with the Dream Coach, and when; nothing else about the session.
        List<GuidePlan> guidePlans,
        // V34 (D-34-11): the participant's inner blockers, null unless journals are shared.
        List<InnerBlockerResponse> innerBlockers,
        // V38 (D-38-9): the participant's active helpers with counts, read-only; no obstacle titles.
        List<HelperResponse> helpers,
        // V111 (FR-111-08): which day it is for the participant; late work is counted from it, not from the coach's day.
        java.time.LocalDate today,
        // V134 (FR-134-34): there is a situation to open; what is in it has its own address and its own line in the security log.
        boolean situationShared) {

    /** A dream whose plan was saved from Build my plan, with the latest time. */
    public record GuidePlan(Long dreamId, java.time.Instant finishedAt) {
    }

    public CoachParticipantDetailResponse {
        guidePlans = Copies.list(guidePlans);
        dreams = Copies.list(dreams);
        goals = Copies.list(goals);
        steps = Copies.list(steps);
        tasks = Copies.list(tasks);
        fearEntries = Copies.list(fearEntries);
        attitudeCheckIns = Copies.list(attitudeCheckIns);
        comments = Copies.list(comments);
        innerBlockers = Copies.list(innerBlockers);
        helpers = Copies.list(helpers);
    }
}
