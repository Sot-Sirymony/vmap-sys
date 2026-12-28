package com.visionmapping.service;

import static com.visionmapping.service.support.ServiceSupport.isBlank;
import static com.visionmapping.service.support.ServiceSupport.likeTerm;
import static com.visionmapping.service.support.ServiceSupport.nextCode;
import static com.visionmapping.service.support.ServiceSupport.requireArchived;

import com.visionmapping.config.CacheConfig;
import com.visionmapping.dto.request.PartnerRequest;
import com.visionmapping.dto.response.PagedResponse;
import com.visionmapping.dto.response.PartnerResponse;
import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.ObstacleHelper;
import com.visionmapping.entity.enums.HelpFilter;
import com.visionmapping.entity.Partner;
import com.visionmapping.entity.enums.ObstacleType;
import com.visionmapping.entity.enums.PartnerStage;
import com.visionmapping.entity.enums.PartnerStatus;
import com.visionmapping.entity.enums.PartnerSupportType;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.mapper.VisionMappingMapper;
import com.visionmapping.repository.CommunicationMessageRepository;
import com.visionmapping.repository.HelperRepository;
import com.visionmapping.repository.ObstacleHelperRepository;
import com.visionmapping.repository.ObstacleRepository;
import com.visionmapping.repository.PartnerRepository;
import com.visionmapping.service.support.ArchiveFilter;
import com.visionmapping.service.support.EntityLookup;
import com.visionmapping.util.Pageables;
import java.time.Clock;
import java.time.Instant;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import java.util.Set;
import java.util.function.Function;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * People and resources that can help, linked to any level of the hierarchy.
 * Permanently deleting a partner unlinks it from obstacles and messages that
 * point at it (those records survive) before removing it.
 */
@Service
@Transactional
@RequiredArgsConstructor
public class PartnerService {

    private final EntityLookup lookup;
    private final VisionMappingMapper mapper;
    private final PartnerRepository partnerRepository;
    private final ObstacleRepository obstacleRepository;
    private final CommunicationMessageRepository communicationMessageRepository;
    private final HelperRepository helperRepository;
    private final Clock clock;
    private final ObstacleHelperRepository obstacleHelperRepository;

    @Transactional(readOnly = true)
    public Page<PartnerResponse> listPartners(Pageable pageable, ArchiveFilter archiveFilter, String search) {
        return listPartners(pageable, archiveFilter, search, null, null, null);
    }

    /** V33 (D-33-10): the partner table's sortable columns, and dates. */
    static final Set<String> PARTNER_SORTS = Set.of("code", "name", "role", "organization", "supportType", "status", "createdAt", "updatedAt");

    /** V33 (D-33-9): one page of partners, in the shared page shape, with the sort checked first. */
    // V130 (FR-130-24): kept per person, page, filter and sort; a search with typed words is not kept.
    @Cacheable(cacheNames = CacheConfig.PARTNER_PAGE_CACHE, condition = "#search == null || #search.isBlank()")
    @Transactional(readOnly = true)
    public PagedResponse<PartnerResponse> pagePartners(
            Pageable pageable,
            ArchiveFilter archiveFilter,
            @Nullable String search,
            @Nullable PartnerSupportType supportType,
            @Nullable PartnerStatus status,
            @Nullable Long dreamId,
            @Nullable ObstacleType helpsWith,
            @Nullable HelpFilter help,
            @Nullable PartnerStage stage) {
        Page<PartnerResponse> found = findPartners(Pageables.whitelist(pageable, PARTNER_SORTS), archiveFilter, search, supportType, status,
                dreamId, helpsWith, help, stage);
        Map<Long, List<PartnerResponse.OpenObstacle>> open = openObstaclesOf(found.getContent());
        return PagedResponse.from(found, partner -> partner.toBuilder().openObstacles(open.getOrDefault(partner.id(), List.of())).build());
    }

    @Transactional(readOnly = true)
    public Page<PartnerResponse> listPartners(
            Pageable pageable,
            ArchiveFilter archiveFilter,
            String search,
            @Nullable PartnerSupportType supportType,
            @Nullable PartnerStatus status,
            @Nullable Long dreamId) {
        return findPartners(pageable, archiveFilter, search, supportType, status, dreamId, null, null, null);
    }

    private Page<PartnerResponse> findPartners(
            Pageable pageable,
            ArchiveFilter archiveFilter,
            @Nullable String search,
            @Nullable PartnerSupportType supportType,
            @Nullable PartnerStatus status,
            @Nullable Long dreamId,
            @Nullable ObstacleType helpsWith,
            @Nullable HelpFilter help,
            @Nullable PartnerStage stage) {
        return partnerRepository
                .findFiltered(lookup.userId(), archiveFilter.includesArchived(), supportType, status, dreamId,
                        likeTerm(search).orElse(null), helpsWith,
                        help == null ? null : help.status().orElse(null), help == HelpFilter.NOT_LINKED,
                        stage == null, stage == null ? List.of(PartnerStatus.values()) : stage.statuses(), pageable)
                .map(mapper::toResponse);
    }

    /**
     * V109 (FR-109-18): the open obstacles of these people, one line each, what needs the user's move first
     * (To ask, Asked, Helping, Done).
     */
    private Map<Long, List<PartnerResponse.OpenObstacle>> openObstaclesOf(List<PartnerResponse> partners) {
        if (partners.isEmpty()) {
            return Map.of();
        }
        Map<Long, Map<Long, PartnerResponse.OpenObstacle>> byPartner = new HashMap<>();
        obstacleHelperRepository.findOpenOfPartners(partners.stream().map(PartnerResponse::id).toList()).stream()
                .sorted(Comparator.comparing(ObstacleHelper::getHelpStatus)
                        .thenComparing(link -> link.getObstacle().getId()))
                .forEach(link -> byPartner
                        .computeIfAbsent(link.getHelper().getPartner().getId(), id -> new LinkedHashMap<>())
                        .putIfAbsent(link.getObstacle().getId(), new PartnerResponse.OpenObstacle(link.getObstacle().getId(),
                                link.getObstacle().getTitle(), link.getHelpStatus(), link.getAskedOn())));
        return byPartner.entrySet().stream()
                .collect(Collectors.toMap(Map.Entry::getKey, entry -> List.copyOf(entry.getValue().values())));
    }

    public PartnerResponse createPartner(PartnerRequest request) {
        AppUser user = lookup.currentUser();
        Partner entity = Partner.builder()
                .code(nextCode("P", lookup.codesForNewRecord(user.getId(), partnerRepository::findCodesByUserId)))
                .user(user)
                .name(request.name())
                .role(request.role())
                .organization(request.organization())
                .email(request.email())
                .phone(request.phone())
                .strength(request.strength())
                .supportType(request.supportType())
                .offerType(request.offerType())
                .relatedVisionArea(lookup.optionalVisionArea(request.relatedVisionAreaId()))
                .relatedDream(lookup.optionalDream(request.relatedDreamId()))
                .relatedGoal(lookup.optionalGoal(request.relatedGoalId()))
                .relatedStep(lookup.optionalStep(request.relatedStepId()))
                .relatedTask(lookup.optionalTask(request.relatedTaskId()))
                .status(request.status())
                .notes(request.notes())
                .flagDishonesty(request.flagDishonesty())
                .flagAnger(request.flagAnger())
                .flagPoorJudgment(request.flagPoorJudgment())
                .flagOutsizedReward(request.flagOutsizedReward())
                .flagFlatteryPressure(request.flagFlatteryPressure())
                .flagGossip(request.flagGossip())
                .flagDisregardBoundaries(request.flagDisregardBoundaries())
                .riskOverrideNote(request.riskOverrideNote())
                .primaryMotivator(request.primaryMotivator())
                .workStyleType(request.workStyleType())
                .brings(blankToNullText(request.brings()))
                .iOffer(blankToNullText(request.iOffer()))
                .build();
        prepareForActive(entity);
        return mapper.toResponse(partnerRepository.save(entity));
    }

    @Cacheable(CacheConfig.PARTNER_CACHE)
    @Transactional(readOnly = true)
    public PartnerResponse getPartner(Long id) {
        return mapper.toResponse(lookup.partner(id));
    }

    public PartnerResponse updatePartner(Long id, PartnerRequest request) {
        Partner entity = lookup.partner(id);
        entity.setName(request.name());
        // V48 (FR-48-08, AC-48-13): one person, one name: the helpers standing for this partner follow a rename.
        helperRepository.findByUser_IdAndPartner_Id(entity.getUser().getId(), entity.getId())
                .forEach(helper -> helper.setName(entity.getName()));
        entity.setRole(request.role());
        entity.setOrganization(request.organization());
        entity.setEmail(request.email());
        entity.setPhone(request.phone());
        entity.setStrength(request.strength());
        entity.setSupportType(request.supportType());
        entity.setOfferType(request.offerType());
        entity.setRelatedVisionArea(lookup.optionalVisionArea(request.relatedVisionAreaId()));
        entity.setRelatedDream(lookup.optionalDream(request.relatedDreamId()));
        entity.setRelatedGoal(lookup.optionalGoal(request.relatedGoalId()));
        entity.setRelatedStep(lookup.optionalStep(request.relatedStepId()));
        entity.setRelatedTask(lookup.optionalTask(request.relatedTaskId()));
        entity.setStatus(request.status());
        entity.setNotes(request.notes());
        entity.setFlagDishonesty(request.flagDishonesty());
        entity.setFlagAnger(request.flagAnger());
        entity.setFlagPoorJudgment(request.flagPoorJudgment());
        entity.setFlagOutsizedReward(request.flagOutsizedReward());
        entity.setFlagFlatteryPressure(request.flagFlatteryPressure());
        entity.setFlagGossip(request.flagGossip());
        entity.setFlagDisregardBoundaries(request.flagDisregardBoundaries());
        entity.setRiskOverrideNote(request.riskOverrideNote());
        entity.setPrimaryMotivator(request.primaryMotivator());
        entity.setWorkStyleType(request.workStyleType());
        // V66 (GS-FR-21): left out keeps what is saved.
        if (request.brings() != null) {
            entity.setBrings(blankToNullText(request.brings()));
        }
        if (request.iOffer() != null) {
            entity.setIOffer(blankToNullText(request.iOffer()));
        }
        prepareForActive(entity);
        return mapper.toResponse(entity);
    }

    public PartnerResponse updatePartnerStatus(Long id, PartnerStatus status) {
        Partner entity = lookup.partner(id);
        entity.setStatus(status);
        prepareForActive(entity);
        return mapper.toResponse(entity);
    }

    /**
     * V11 (PB-FR-23): link one of the caller's partners to a new step (or goal)
     * from Build my plan, only where the partner has no link at that level yet,
     * so an existing link is never overwritten. Returns whether anything changed.
     */
    public boolean linkToPlanIfFree(Long partnerId, @Nullable Long goalId, @Nullable Long stepId) {
        Partner partner = lookup.partner(partnerId);
        boolean changed = false;
        if (stepId != null && partner.getRelatedStep() == null) {
            partner.setRelatedStep(lookup.step(stepId));
            changed = true;
        }
        if (goalId != null && partner.getRelatedGoal() == null) {
            partner.setRelatedGoal(lookup.goal(goalId));
            changed = true;
        }
        return changed;
    }

    public void archivePartner(Long id) {
        lookup.partner(id).archive(null);
    }

    public void restorePartner(Long id) {
        lookup.partner(id).restore();
    }

    public void permanentlyDeletePartner(Long id) {
        Partner partner = lookup.partner(id);
        requireArchived(partner.isArchived(), "Partner");
        unlinkPartnerReferences(partner.getId());
        partnerRepository.delete(partner);
    }

    /**
     * BR-39 / FR-50.2-3: the first time a FINANCIAL or TECHNICAL partner
     * moves to ACTIVE, any flagged integrity concern requires a non-blank
     * riskOverrideNote before the transition is allowed. Once cleared,
     * {@code vettedAt} is stamped and the gate never re-fires for this
     * partner — matching {@code ObstacleService.prepareObstacle}'s pattern
     * of checking the entity's already-set fields on every path that can
     * change status, including the quick-status PATCH.
     */
    private void prepareForActive(Partner entity) {
        boolean needsVetting = entity.getStatus() == PartnerStatus.ACTIVE
                && (entity.getSupportType() == PartnerSupportType.FINANCIAL
                        || entity.getSupportType() == PartnerSupportType.TECHNICAL)
                && entity.getVettedAt() == null;
        if (!needsVetting) {
            return;
        }
        if (hasIntegrityFlag(entity) && isBlank(entity.getRiskOverrideNote())) {
            throw new BusinessRuleException(
                    "This person has one or more integrity concerns flagged. Record why you are proceeding anyway before moving them to Active.");
        }
        entity.setVettedAt(Instant.now(clock));
    }

    private boolean hasIntegrityFlag(Partner entity) {
        return Boolean.TRUE.equals(entity.getFlagDishonesty())
                || Boolean.TRUE.equals(entity.getFlagAnger())
                || Boolean.TRUE.equals(entity.getFlagPoorJudgment())
                || Boolean.TRUE.equals(entity.getFlagOutsizedReward())
                || Boolean.TRUE.equals(entity.getFlagFlatteryPressure())
                || Boolean.TRUE.equals(entity.getFlagGossip())
                || Boolean.TRUE.equals(entity.getFlagDisregardBoundaries());
    }

    /** Obstacles, helpers and messages that point at the partner survive the delete; only their link is cleared. */
    private void unlinkPartnerReferences(Long partnerId) {
        obstacleRepository.findByUser_Id(lookup.userId()).stream()
                .filter(obstacle -> obstacle.getRequiredPartner() != null
                        && partnerId.equals(obstacle.getRequiredPartner().getId()))
                .forEach(obstacle -> obstacle.setRequiredPartner(null));
        // V38 (D-38-2): a helper that stood for the partner stays, without the link.
        helperRepository.findByUser_IdAndPartner_Id(lookup.userId(), partnerId).forEach(helper -> helper.setPartner(null));
        communicationMessageRepository.findByUser_Id(lookup.userId()).stream()
                .filter(message -> message.getPartner() != null
                        && partnerId.equals(message.getPartner().getId()))
                .forEach(message -> message.setPartner(null));
    }

    private static String blankToNullText(String text) {
        return text == null || text.isBlank() ? null : text.trim();
    }
}
