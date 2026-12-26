package com.visionmapping.service.ai;

import com.visionmapping.security.Permission;
import com.visionmapping.security.PermissionService;
import com.visionmapping.dto.response.AiSafetyAlertResponse;
import com.visionmapping.entity.AiSafetyAlert;
import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.Cohort;
import com.visionmapping.entity.enums.UserStatus;
import com.visionmapping.exception.ResourceNotFoundException;
import com.visionmapping.repository.AiSafetyAlertRepository;
import com.visionmapping.repository.AppUserRepository;
import com.visionmapping.service.support.EntityLookup;
import java.time.Clock;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * AI-NFR-09 (D-5): crisis alerts. The participant's coach sees theirs; an
 * administrator sees those for participants with no coach, and the open ones
 * of a blocked coach, who cannot sign in. An alert says who and when, never
 * what was written.
 */
@Slf4j
@Service
@Transactional
@RequiredArgsConstructor
public class AiSafetyAlertService {

    private final EntityLookup lookup;
    private final AiSafetyAlertRepository repository;
    private final AppUserRepository appUserRepository;
    private final Clock clock;
    private final PermissionService permissions;

    /** Returns true when a coach was alerted, false when it went to the administrators. */
    public boolean raise(Long participantId) {
        AppUser participant = appUserRepository.findById(participantId).orElseThrow();
        AppUser coach = coachOf(participant).orElse(null);
        repository.save(AiSafetyAlert.builder().user(participant).coach(coach).alertType("CRISIS").build());
        // A blocked coach cannot sign in, so the participant is not told that the coach was alerted.
        boolean reachesCoach = coach != null && !blocked(coach);
        log.warn("AI safety alert raised for user {} ({})", participant.getId(), reachesCoach ? "coach notified" : "no coach");
        return reachesCoach;
    }

    /** The coach of the participant's active cohort; empty when there is none (Item 55). */
    public static Optional<AppUser> coachOf(AppUser participant) {
        Cohort cohort = participant.getCohort();
        return cohort == null || cohort.isArchived() ? Optional.empty() : Optional.ofNullable(cohort.getCoach());
    }

    @Transactional(readOnly = true)
    public List<AiSafetyAlertResponse> mine() {
        AppUser user = requireCoach();
        List<AiSafetyAlert> alerts = new ArrayList<>(repository.findByCoach_IdOrderByCreatedAtDesc(user.getId()));
        if (permissions.has(user, Permission.MANAGE_COHORTS)) {
            alerts.addAll(repository.findByCoachIsNullOrderByCreatedAtDesc());
            alerts.addAll(repository.findByCoach_StatusAndAcknowledgedAtIsNull(UserStatus.DISABLED));
        }
        return alerts.stream()
                .sorted(Comparator.comparing(AiSafetyAlert::getCreatedAt).reversed())
                .map(AiSafetyAlertService::toResponse)
                .toList();
    }

    /** V104 (FR-104-10): how many open alerts this person is the one to see; 0 for anyone who cannot coach. */
    @Transactional(readOnly = true)
    public long openCount(AppUser user) {
        if (!permissions.has(user, Permission.COACH_COHORTS)) {
            return 0;
        }
        long unassigned = permissions.has(user, Permission.MANAGE_COHORTS)
                ? repository.countByCoachIsNullAndAcknowledgedAtIsNull()
                        + repository.countByCoach_StatusAndAcknowledgedAtIsNull(UserStatus.DISABLED)
                : 0;
        return repository.countByCoach_IdAndAcknowledgedAtIsNull(user.getId()) + unassigned;
    }

    /**
     * V104 (FR-104-11): a cohort got another coach, or none. The open alerts of its
     * members follow, so that none stays with somebody who no longer reads them;
     * without a coach the administrators see them, as for a new alert.
     */
    public void handOver(Cohort cohort) {
        if (cohort.getId() == null || cohort.isArchived()) {
            return;
        }
        repository.findByUser_Cohort_IdAndAcknowledgedAtIsNull(cohort.getId())
                .forEach(alert -> alert.setCoach(cohort.getCoach()));
    }

    public AiSafetyAlertResponse acknowledge(Long id) {
        AppUser user = requireCoach();
        AiSafetyAlert alert = repository.findById(id)
                .filter(found -> found.getCoach() != null && found.getCoach().getId().equals(user.getId())
                        || (found.getCoach() == null || blocked(found.getCoach()))
                                && permissions.has(user, Permission.MANAGE_COHORTS))
                .orElseThrow(() -> new ResourceNotFoundException("Alert not found: " + id));
        if (alert.getAcknowledgedAt() == null) {
            alert.setAcknowledgedAt(Instant.now(clock));
            alert.setAcknowledgedBy(user);
        }
        return toResponse(alert);
    }

    private static boolean blocked(AppUser coach) {
        return coach.getStatus() == UserStatus.DISABLED;
    }

    private static AiSafetyAlertResponse toResponse(AiSafetyAlert alert) {
        AppUser participant = alert.getUser();
        Cohort cohort = participant.getCohort();
        return new AiSafetyAlertResponse(alert.getId(), participant.getId(), participant.getFullName(),
                cohort == null ? null : cohort.getName(), alert.getCreatedAt(), alert.getAcknowledgedAt());
    }

    private AppUser requireCoach() {
        return permissions.require(lookup.currentUser(), Permission.COACH_COHORTS, "Only a coach can see safety alerts.");
    }
}
