package com.visionmapping.service.ai;

import com.visionmapping.dto.request.HelperRequest;
import com.visionmapping.dto.request.ObstacleHelperLinkRequest;
import com.visionmapping.dto.request.ObstacleRequest;
import com.visionmapping.dto.request.PartnerRequest;
import com.visionmapping.dto.request.PlanDraftContent.DraftGap;
import com.visionmapping.dto.request.PlanDraftContent.DraftGapHelper;
import com.visionmapping.dto.request.PlanDraftContent.DraftStep;
import com.visionmapping.dto.request.PlanDraftContent.DraftTask;
import com.visionmapping.entity.Helper;
import com.visionmapping.entity.Partner;
import com.visionmapping.entity.enums.HelpStatus;
import com.visionmapping.entity.enums.HelperKind;
import com.visionmapping.entity.enums.ObstacleStatus;
import com.visionmapping.entity.enums.ObstacleType;
import com.visionmapping.entity.enums.PartnerStatus;
import com.visionmapping.entity.enums.PartnerSupportType;
import com.visionmapping.entity.enums.Severity;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.service.GapStepService;
import com.visionmapping.service.HelperService;
import com.visionmapping.service.ObstacleService;
import com.visionmapping.service.PartnerService;
import com.visionmapping.service.support.EntityLookup;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;

/**
 * V76 (FR-76-12, FR-76-13): saves the gaps of a Build my plan draft. Each gap
 * becomes an Open obstacle on its step, with its helpers linked To ask. Called
 * inside the transaction that adds the plan, so a gap that can't be saved
 * leaves nothing behind. Partners and Helpers are looked up as the caller's
 * own; another user's id answers 404 (NFR-76-05).
 */
@Service
@RequiredArgsConstructor
class PlanGapService {

    private static final int NAME_MAX = 180;

    private final EntityLookup lookup;
    private final HelperService helperService;
    private final PartnerService partnerService;
    private final ObstacleService obstacleService;

    /** What one Add plan has created so far, for its answer and for Undo (NFR-76-03). */
    static final class Added {
        private final Long dreamId;
        private final Map<Long, int[]> outcomes;
        private final List<Long> partnerIds = new ArrayList<>();
        private final List<Long> obstacleIds = new ArrayList<>();
        private final List<Long> helperIds = new ArrayList<>();
        private final Map<String, Long> newHelpers = new HashMap<>();

        Added(Long dreamId, Map<Long, int[]> outcomes) {
            this.dreamId = dreamId;
            this.outcomes = outcomes;
        }

        Long dreamId() {
            return dreamId;
        }

        Map<Long, int[]> outcomes() {
            return outcomes;
        }

        List<Long> partnerIds() {
            return partnerIds;
        }

        List<Long> obstacleIds() {
            return obstacleIds;
        }

        List<Long> helperIds() {
            return helperIds;
        }

        Map<String, Long> newHelpers() {
            return newHelpers;
        }
    }

    void add(Added added, DraftStep step, Long goalId, Long stepId) {
        for (DraftGap gap : step.acceptedGaps()) {
            add(added, gap, step.title(), goalId, stepId, null);
        }
    }

    /** FR-76-25: what keeps a task from starting becomes an Open obstacle on the task. */
    void add(Added added, DraftTask task, Long goalId, Long stepId, Long taskId) {
        DraftGap gap = task.blockingGap();
        if (gap != null) {
            add(added, gap, task.title(), goalId, stepId, taskId);
        }
    }

    private void add(Added added, DraftGap gap, @Nullable String title, Long goalId, Long stepId, @Nullable Long taskId) {
        if (blank(gap.note())) {
            throw new BusinessRuleException("Say what exactly is missing on \"" + Optional.ofNullable(title).orElse("a step").trim() + "\".");
        }
        ObstacleType kind = gap.kind() == null ? ObstacleType.OTHER : gap.kind();
        Set<Long> helperIds = new LinkedHashSet<>();
        for (DraftGapHelper helper : Optional.ofNullable(gap.helpers()).orElse(List.of())) {
            helperIds.add(helperId(added, helper, kind, goalId, stepId));
        }
        ObstacleRequest request = new ObstacleRequest(null, null, stepId, taskId, gap.note().trim(), blankToNull(gap.description()),
                kind, gap.couldStop() ? Severity.HIGH : Severity.MEDIUM, null, blankToNull(gap.solution()), null, null, null,
                null, null, null, null, null, null, null, null, null, null, null, null, null, null,
                helperIds.stream().map(PlanGapService::toAsk).toList(), ObstacleStatus.OPEN);
        added.obstacleIds().add(obstacleService.createObstacle(request).id());
        PlanBuilderDraftService.count(added.outcomes(), gap.requestId(), gap.edited());
    }

    /** V38 (D-38-2, D-38-3): a partner as an obstacle's one helper (To ask), or no helpers. */
    List<ObstacleHelperLinkRequest> linksForPartner(Added added, @Nullable Long partnerId, @Nullable ObstacleType type) {
        if (partnerId == null) {
            return List.of();
        }
        ObstacleType kind = type == null ? ObstacleType.OTHER : type;
        return List.of(toAsk(standingFor(added, lookup.partner(partnerId), kind).getId()));
    }

    private Long helperId(Added added, DraftGapHelper helper, ObstacleType kind, Long goalId, Long stepId) {
        if (helper.partnerId() != null) {
            return standingFor(added, lookup.partner(helper.partnerId()), kind).getId();
        }
        if (helper.helperId() != null) {
            return helperService.helper(helper.helperId()).getId();
        }
        String name = Optional.ofNullable(blankToNull(helper.name())).orElseGet(() -> blankToNull(helper.role()));
        if (name == null) {
            throw new BusinessRuleException("A new helper needs a name.");
        }
        HelperKind helperKind = helper.kind() == null ? HelperKind.OTHER : helper.kind();
        // The same new helper on two gaps is made once.
        String key = (helperKind.canBePartner() ? "PERSON" : helperKind.name()) + ":" + name.toLowerCase(Locale.ROOT);
        Long made = added.newHelpers().get(key);
        if (made == null) {
            made = helperKind.canBePartner() ? newPerson(added, helper, helperKind, name, kind, goalId, stepId)
                    : newResource(added, helper, helperKind, name, kind);
            added.newHelpers().put(key, made);
        }
        return made;
    }

    /** D-38-2: a person or organization is a partner To contact, and the Helper that stands for it. */
    private Long newPerson(Added added, DraftGapHelper helper, HelperKind helperKind, String name, ObstacleType kind, Long goalId, Long stepId) {
        Partner partner = helperService.partnerNamed(name);
        if (partner == null) {
            PartnerSupportType support = GapStepService.supportFor(kind);
            Long id = partnerService.createPartner(new PartnerRequest(name.length() > NAME_MAX ? name.substring(0, NAME_MAX) : name,
                    blankToNull(helper.role()), null, null, null, null, support, null, null, added.dreamId(), goalId, stepId, null,
                    PartnerStatus.TO_CONTACT, null, null, null, null, null, null, null, null, null, null, null)).id();
            added.partnerIds().add(id);
            partner = lookup.partner(id);
        }
        boolean isNew = helperService.existingHelperFor(partner) == null;
        Helper standing = standingFor(added, partner, kind);
        if (isNew) {
            standing.setKind(helperKind);
        }
        return standing.getId();
    }

    private Long newResource(Added added, DraftGapHelper helper, HelperKind helperKind, String name, ObstacleType kind) {
        Long id = helperService.createHelper(new HelperRequest(kind, helperKind, name, blankToNull(helper.why()),
                blankToNull(helper.url()), null, false, null)).id();
        added.helperIds().add(id);
        return id;
    }

    /** One Helper per partner (NFR-76-03): the one there is, taken out of the archive when Undo or the user put it there. */
    private Helper standingFor(Added added, Partner partner, ObstacleType kind) {
        Helper existing = helperService.existingHelperFor(partner);
        Helper helper = existing != null ? existing : helperService.helperForPartner(partner, kind);
        if (existing == null || existing.isArchived()) {
            helper.setArchived(false);
            added.helperIds().add(helper.getId());
        }
        return helper;
    }

    private static ObstacleHelperLinkRequest toAsk(Long helperId) {
        return new ObstacleHelperLinkRequest(helperId, HelpStatus.TO_ASK, null);
    }

    private static boolean blank(@Nullable String value) {
        return value == null || value.isBlank();
    }

    @Nullable
    private static String blankToNull(@Nullable String value) {
        return blank(value) ? null : value.trim();
    }
}
