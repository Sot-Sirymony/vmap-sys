package com.visionmapping.service;

import static com.visionmapping.entity.HideableEntity.inView;

import com.visionmapping.dto.response.CoachSituationResponse;
import com.visionmapping.dto.response.CoachSituationResponse.DreamItems;
import com.visionmapping.dto.response.CurrentSituationResponse;
import com.visionmapping.dto.response.SelfAssessmentItemResponse;
import com.visionmapping.dto.response.SituationShareResponse;
import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.SelfAssessmentItem;
import com.visionmapping.entity.SituationCoachShare;
import com.visionmapping.entity.enums.SelfAssessmentSource;
import com.visionmapping.entity.enums.SituationFieldType;
import com.visionmapping.entity.enums.SituationPart;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.exception.ResourceNotFoundException;
import com.visionmapping.mapper.VisionMappingMapper;
import com.visionmapping.repository.DreamRepository;
import com.visionmapping.repository.SelfAssessmentItemRepository;
import com.visionmapping.repository.SituationCoachShareRepository;
import com.visionmapping.security.audit.SecurityAudit;
import com.visionmapping.security.audit.SecurityEventType;
import com.visionmapping.service.support.EntityLookup;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * V134 (FR-134-34, FR-134-35): a person shares My situation and their assessed strengths and gaps with the coach of their active
 * cohort, read-only. It is off until they turn it on, and only for that coach: stopping, leaving the cohort or getting another
 * coach ends it at once. What a coach may never see is left out here, in the one place that makes what they read.
 */
@Service
@Transactional
@RequiredArgsConstructor
public class SituationShareService {

    private final EntityLookup lookup;
    private final CurrentSituationService situations;
    private final CoachService coaches;
    private final SituationCoachShareRepository shares;
    private final DreamRepository dreams;
    private final SelfAssessmentItemRepository items;
    private final VisionMappingMapper mapper;
    private final Clock clock;

    /** With what the coach would read, so that the person sees it before turning it on. */
    @Transactional(readOnly = true)
    public SituationShareResponse status() {
        return statusOf(lookup.currentUser());
    }

    @SecurityAudit(value = SecurityEventType.SHARE_LINK_CREATED, target = "situation_coach_share")
    public SituationShareResponse share() {
        AppUser me = lookup.currentUser();
        AppUser coach = ReportCoachShareService.coachOf(me);
        if (coach == null) {
            throw new BusinessRuleException("Join a cohort with a coach to share your situation with them.");
        }
        if (shares.findByUser_IdAndCoach_Id(me.getId(), coach.getId()).isEmpty()) {
            shares.deleteByUserId(me.getId());
            shares.save(SituationCoachShare.builder().user(lookup.currentUser()).coach(coach).createdAt(Instant.now(clock)).build());
        }
        return statusOf(lookup.currentUser());
    }

    @SecurityAudit(value = SecurityEventType.SHARE_LINK_REVOKED, target = "situation_coach_share")
    public SituationShareResponse stop() {
        shares.deleteByUserId(lookup.userId());
        return statusOf(lookup.currentUser());
    }

    /** For the coach; 404 while it is not shared with them, the same as for somebody else's participant. */
    @SecurityAudit(value = SecurityEventType.COACH_VIEWED_PARTICIPANT, target = "user")
    @Transactional(readOnly = true)
    public CoachSituationResponse forCoach(Long participantId) {
        AppUser participant = coaches.requireVisibleParticipant(participantId);
        shares.findByUser_IdAndCoach_Id(participant.getId(), lookup.userId())
                .orElseThrow(() -> new ResourceNotFoundException("Situation not found."));
        return viewOf(participant.getId());
    }

    private SituationShareResponse statusOf(AppUser me) {
        AppUser coach = ReportCoachShareService.coachOf(me);
        Optional<SituationCoachShare> share = coach == null ? Optional.empty() : shares.findByUser_IdAndCoach_Id(me.getId(), coach.getId());
        return new SituationShareResponse(coach != null, coach == null ? null : coach.getFullName(), share.isPresent(),
                share.map(SituationCoachShare::getCreatedAt).orElse(null), viewOf(me.getId()));
    }

    private CoachSituationResponse viewOf(Long userId) {
        CurrentSituationResponse all = situations.forUser(userId);
        boolean work = open(all, SituationPart.WORK);
        boolean resources = open(all, SituationPart.RESOURCES);
        // Words of a private part can stand in an example that a comparison copied.
        boolean anythingPrivate = !all.privateParts().isEmpty() || all.fields().stream().anyMatch(field -> !inCoachView(field));
        return new CoachSituationResponse(work ? all.roleTitle() : null, work ? all.organisation() : null, work ? all.roleSince() : null,
                work ? all.duties() : null, open(all, SituationPart.BACKGROUND) ? all.background() : null,
                resources ? all.tools() : null, resources ? all.limits() : null, resources ? all.hoursPerWeek() : null,
                all.entries().stream().filter(entry -> open(all, entry.kind().part()))
                        .map(entry -> new CoachSituationResponse.Entry(entry.id(), entry.kind(), entry.title(), entry.details(),
                                entry.startDate(), entry.endDate())).toList(),
                all.fields().stream().filter(SituationShareService::inCoachView)
                        .map(field -> new CoachSituationResponse.Field(field.id(), field.name(), field.type(), field.value())).toList(),
                assessed(userId, anythingPrivate), all.checkedAt());
    }

    private List<DreamItems> assessed(Long userId, boolean anythingPrivate) {
        Map<Long, List<SelfAssessmentItem>> byDream = items.findByUser_IdAndArchivedFalse(userId).stream()
                .collect(Collectors.groupingBy(item -> item.getDream().getId()));
        return inView(dreams.findByUser_IdAndArchivedFalse(userId)).stream().filter(dream -> byDream.containsKey(dream.getId()))
                .map(dream -> new DreamItems(dream.getId(), dream.getTitle(), SelfAssessmentService.sorted(byDream.get(dream.getId())).stream()
                        .map(mapper::toResponse).map(item -> toItem(item, anythingPrivate)).toList()))
                .toList();
    }

    private static CoachSituationResponse.Item toItem(SelfAssessmentItemResponse item, boolean anythingPrivate) {
        SelfAssessmentItemResponse.NextAction action = item.nextAction();
        boolean copied = item.source() == SelfAssessmentSource.CURRENT_SITUATION;
        return new CoachSituationResponse.Item(item.id(), item.kind(), item.description(), copied && anythingPrivate ? null : item.evidence(),
                item.relevance(), item.level(), item.topGap(), item.coverMethod() != null, title(action), action == null ? null : action.dueOn());
    }

    private static @Nullable String title(SelfAssessmentItemResponse.@Nullable NextAction action) {
        return action == null ? null : action.title();
    }

    private static boolean open(CurrentSituationResponse situation, SituationPart part) {
        return !situation.privateParts().contains(part);
    }

    /** FR-134-35: an amount is never shown, whatever its mark. */
    private static boolean inCoachView(CurrentSituationResponse.Field field) {
        return !field.keepPrivate() && field.type() != SituationFieldType.MONEY;
    }
}
