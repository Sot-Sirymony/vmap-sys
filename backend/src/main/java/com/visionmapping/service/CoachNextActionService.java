package com.visionmapping.service;

import com.visionmapping.dto.response.CoachNextActionsResponse;
import com.visionmapping.entity.AppUser;
import com.visionmapping.repository.ObstacleRepository;
import com.visionmapping.repository.PartnerRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * V44 (FR-34) — what a coach sees of a participant's next actions: the
 * follow-ups with their sources and status, and the "No next action" counts.
 * Read-only, and only for a participant of an active cohort the coach coaches
 * (the same check as every coach request, D-6).
 */
@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class CoachNextActionService {

    private final CoachService coachService;
    private final FollowUpService followUpService;
    private final ObstacleRepository obstacleRepository;
    private final PartnerRepository partnerRepository;

    public CoachNextActionsResponse forParticipant(Long participantId) {
        AppUser participant = coachService.requireVisibleParticipant(participantId);
        int obstacles = (int) obstacleRepository.findByUser_IdAndArchivedFalse(participant.getId()).stream()
                .filter(DashboardAttention::obstacleWithoutNextAction).count();
        int partners = (int) partnerRepository.findByUser_IdAndArchivedFalse(participant.getId()).stream()
                .filter(DashboardAttention::partnerWithoutNextAction).count();
        return new CoachNextActionsResponse(followUpService.allFor(participant.getId()), obstacles, partners);
    }
}
