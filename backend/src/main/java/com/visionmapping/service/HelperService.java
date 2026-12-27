package com.visionmapping.service;

import static com.visionmapping.service.support.ServiceSupport.likeTerm;
import static com.visionmapping.service.support.ServiceSupport.nextCode;
import static com.visionmapping.service.support.ServiceSupport.requireArchived;

import com.visionmapping.dto.request.HelperRequest;
import com.visionmapping.dto.response.HelperResponse;
import com.visionmapping.dto.response.PagedResponse;
import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.Helper;
import com.visionmapping.entity.Obstacle;
import com.visionmapping.entity.ObstacleHelper;
import com.visionmapping.entity.Partner;
import com.visionmapping.entity.enums.HelpStatus;
import com.visionmapping.entity.enums.HelperKind;
import com.visionmapping.entity.enums.ObstacleStatus;
import com.visionmapping.entity.enums.ObstacleType;
import com.visionmapping.entity.enums.PartnerStatus;
import com.visionmapping.entity.enums.PartnerSupportType;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.repository.HelperRepository;
import com.visionmapping.repository.ObstacleHelperRepository;
import com.visionmapping.repository.PartnerRepository;
import com.visionmapping.service.support.ArchiveFilter;
import com.visionmapping.service.support.EntityLookup;
import com.visionmapping.util.Pageables;
import java.util.EnumMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * V38 (BRD 38): obstacle helpers. A helper is a person or a resource in one
 * of the nine obstacle type categories (D-38-1). People and organizations may
 * stand for a partner, so messages still go through partners (D-38-2).
 * Helpers are archived, never deleted unless archived first (CLAUDE.md rule 12).
 */
@Service
@Transactional
@RequiredArgsConstructor
public class HelperService {

    static final String PARTNER_ONLY_FOR_PEOPLE = "Only a person or an organization can be linked to a partner.";
    static final String NOT_FOUND_LABEL = "Helper";
    static final String PARTNER_NAME_TOO_LONG = "A partner's name can be at most 180 characters.";
    private static final int PARTNER_NAME_MAX = 180;

    /** D-38-8: the helper list's sortable columns. */
    static final Set<String> HELPER_SORTS = Set.of("code", "referenceCode", "name", "kind", "category", "createdAt", "updatedAt");

    private static final Set<ObstacleStatus> OPEN = Set.of(ObstacleStatus.OPEN, ObstacleStatus.IN_PROGRESS);

    private final EntityLookup lookup;
    private final HelperRepository helperRepository;
    private final ObstacleHelperRepository linkRepository;
    private final PartnerRepository partnerRepository;

    /**
     * D-38-8: one page of the user's helpers, with their obstacle counts.
     * V38.3: with {@code obstacleId}, only the helpers on that obstacle (one of
     * the user's own, else 404), archived helpers included so the list matches
     * the count the obstacle table shows.
     */
    @Transactional(readOnly = true)
    public PagedResponse<HelperResponse> pageHelpers(Pageable pageable, ArchiveFilter archiveFilter,
                                                     @Nullable ObstacleType category, @Nullable Long obstacleId,
                                                     @Nullable String search, boolean resourcesOnly) {
        Long ownObstacleId = obstacleId == null ? null : lookup.obstacle(obstacleId).getId();
        boolean includeArchived = ownObstacleId != null || archiveFilter.includesArchived();
        Page<Helper> page = helperRepository.findFiltered(lookup.userId(), includeArchived, category, ownObstacleId,
                likeTerm(search).orElse(null), resourcesOnly, Pageables.whitelist(pageable, HELPER_SORTS));
        Map<Long, List<ObstacleHelper>> links = linksByHelper(page.getContent());
        return PagedResponse.from(page, helper -> toResponse(helper, links.getOrDefault(helper.getId(), List.of()), false));
    }

    /** D-38-8: one helper with the obstacles it is on. */
    @Transactional(readOnly = true)
    public HelperResponse getHelper(Long id) {
        Helper helper = helper(id);
        return toResponse(helper, linkRepository.findActiveByHelperId(helper.getId()), true);
    }

    /**
     * D-38-8: how many helpers the user has in each of the nine categories, zeros included; active ones unless
     * {@code archiveFilter} includes archived. V109 (FR-109-03): {@code resourcesOnly} counts no people or organizations.
     */
    @Transactional(readOnly = true)
    public Map<ObstacleType, Long> summary(ArchiveFilter archiveFilter, boolean resourcesOnly) {
        Map<ObstacleType, Long> counts = new LinkedHashMap<>();
        for (ObstacleType type : ObstacleType.values()) {
            counts.put(type, 0L);
        }
        for (Object[] row : helperRepository.countByCategory(lookup.userId(), archiveFilter.includesArchived(), resourcesOnly)) {
            counts.put((ObstacleType) row[0], ((Number) row[1]).longValue());
        }
        return counts;
    }

    public HelperResponse createHelper(HelperRequest request) {
        AppUser user = lookup.currentUser();
        Helper helper = Helper.builder()
                .code(nextCode("H", lookup.codesForNewRecord(user.getId(), helperRepository::findCodesByUserId)))
                .user(user)
                .build();
        boolean matched = apply(helper, request);
        Helper saved = helperRepository.save(helper);
        return toResponse(saved, List.of(), true).toBuilder().partnerMatched(matched).build();
    }

    public HelperResponse updateHelper(Long id, HelperRequest request) {
        Helper helper = helper(id);
        boolean matched = apply(helper, request);
        return toResponse(helper, linkRepository.findActiveByHelperId(helper.getId()), true).toBuilder().partnerMatched(matched).build();
    }

    public void archiveHelper(Long id) {
        helper(id).setArchived(true);
    }

    public void restoreHelper(Long id) {
        helper(id).setArchived(false);
    }

    /** Only an archived helper; its obstacle links go with it, the obstacles stay. */
    public void permanentlyDeleteHelper(Long id) {
        Helper helper = helper(id);
        requireArchived(helper.isArchived(), NOT_FOUND_LABEL);
        Long helperId = helper.getId();
        linkRepository.deleteByHelperId(helperId);
        helperRepository.deleteById(helperId);
    }

    /**
     * D-38-2: the helper that stands for this partner, made when there is none
     * yet. Used where a partner is put on an obstacle (the AI Plan Builder).
     */
    public Helper helperForPartner(Partner partner, ObstacleType category) {
        AppUser user = lookup.currentUser();
        return helperRepository.findFirstByUser_IdAndPartner_IdOrderByIdAsc(user.getId(), partner.getId())
                .orElseGet(() -> helperRepository.save(Helper.builder()
                        .code(nextCode("H", lookup.codesForNewRecord(user.getId(), helperRepository::findCodesByUserId)))
                        .user(user)
                        .category(category)
                        .kind(HelperKind.PERSON)
                        .name(partner.getName())
                        .partner(partner)
                        .build()));
    }

    /** V76 (NFR-76-03): the helper that already stands for this partner, archived or not; null when there is none. */
    @Nullable
    public Helper existingHelperFor(Partner partner) {
        return helperRepository.findFirstByUser_IdAndPartner_IdOrderByIdAsc(lookup.userId(), partner.getId()).orElse(null);
    }

    /**
     * V80 (FR-80-15, D-80-2): the helper for a person named in "Ask for help": the user's partner of that name, or a
     * new one, and the helper that stands for it.
     */
    public Helper helperForPerson(String name, ObstacleType category) {
        String trimmed = name.trim();
        Partner partner = partnerNamed(trimmed);
        return helperForPartner(partner != null ? partner : newPartnerFor(trimmed, category, null), category);
    }

    /**
     * V80 (FR-80-15): the partner a person or organization helper stands for, linking one (by name, else new) when it
     * has none yet. Null for a book, tool or other resource, which can't be asked.
     */
    @Nullable
    public Partner partnerToAsk(Helper helper) {
        if (helper.getPartner() != null && !helper.getPartner().isArchived()) {
            return helper.getPartner();
        }
        if (!helper.getKind().canBePartner()) {
            return null;
        }
        Partner partner = partnerNamed(helper.getName());
        helper.setPartner(partner != null ? partner : newPartnerFor(helper.getName(), helper.getCategory(), helper.getDetails()));
        return helper.getPartner();
    }

    /**
     * D-38-9: a participant's active helpers for their coach, counts only.
     * The caller has already checked the coach may read this participant.
     */
    @Transactional(readOnly = true)
    public List<HelperResponse> forParticipant(Long participantId) {
        List<Helper> helpers = helperRepository.findByUser_IdAndArchivedFalse(participantId);
        Map<Long, List<ObstacleHelper>> links = linksByHelper(helpers);
        return helpers.stream()
                .map(helper -> toResponse(helper, links.getOrDefault(helper.getId(), List.of()), false))
                .toList();
    }

    /** OH-FR-12: the user's active helpers for the Excel export. */
    @Transactional(readOnly = true)
    public List<HelperResponse> listActiveHelpers() {
        List<Helper> helpers = helperRepository.findByUser_IdAndArchivedFalse(lookup.userId());
        Map<Long, List<ObstacleHelper>> links = linksByHelper(helpers);
        return helpers.stream()
                .map(helper -> toResponse(helper, links.getOrDefault(helper.getId(), List.of()), false))
                .toList();
    }

    /** The account export: every helper of the user, archived ones included. */
    @Transactional(readOnly = true)
    public List<HelperResponse> forExport(Long userId) {
        List<Helper> helpers = helperRepository.findByUser_Id(userId);
        Map<Long, List<ObstacleHelper>> links = linksByHelper(helpers);
        return helpers.stream()
                .map(helper -> toResponse(helper, links.getOrDefault(helper.getId(), List.of()), false))
                .toList();
    }

    /**
     * V38.2: a reference code to offer in the helper form. The letter is the
     * first letter (A to Z) of the provider, the part of the details before the
     * first "|" (Udemy | ... gives U); with no such letter it is the kind's first
     * letter (Course gives C). The number is one more than the highest the user
     * already has after that letter, archived helpers included: U01, U02 and so on.
     */
    @Transactional(readOnly = true)
    public String suggestReferenceCode(@Nullable String details, HelperKind kind) {
        String letter = HelperReferenceCodes.letter(details, kind);
        return HelperReferenceCodes.next(letter, helperRepository.findReferenceCodesByUserId(lookup.userId()));
    }

    /** The current user's helper, or the same 404 as a helper that does not exist. */
    public Helper helper(Long id) {
        return lookup.ownedBy(helperRepository::findById, helper -> helper.getUser().getId(), NOT_FOUND_LABEL, id);
    }

    /** Applies the request; true when the helper was linked to an existing partner by its name (FR-80-02). */
    private boolean apply(Helper helper, HelperRequest request) {
        Partner before = helper.getPartner();
        helper.setReferenceCode(blankToNull(request.referenceCode()));
        helper.setCategory(request.category());
        helper.setKind(request.kind());
        helper.setName(request.name().trim());
        helper.setDetails(blankToNull(request.details()));
        helper.setLinkUrl(blankToNull(request.linkUrl()));
        // V80 (FR-80-02, D-80-2): a person or organization always stands for one partner.
        boolean person = request.partnerId() == null && request.kind().canBePartner();
        Partner matched = person && (before == null || before.isArchived()) ? partnerNamed(request.name()) : null;
        Partner partner;
        if (matched != null) {
            partner = matched;
        } else if (person && before != null && !before.isArchived()) {
            partner = before;
        } else if (person) {
            partner = newPartnerFor(request.name().trim(), request.category(), request.details());
        } else {
            partner = partnerFor(request);
        }
        helper.setPartner(partner);
        if (partner == null) {
            return false;
        }
        // V48 (FR-48-08, Q-48-4): one person, one name. Renaming a helper that already stood for this partner
        // renames the partner; a helper newly linked to a partner takes the partner's name.
        if (before != null && before.getId().equals(partner.getId())) {
            renamePartner(partner, helper.getName());
        } else {
            helper.setName(partner.getName());
        }
        return matched != null;
    }

    /**
     * V80 (FR-80-02, D-80-2): the user's partner with this name, case and spaces ignored, so a person is entered
     * once; null when there is none.
     */
    @Nullable
    public Partner partnerNamed(String name) {
        String key = nameKey(name);
        return partnerRepository.findByUser_IdAndArchivedFalse(lookup.userId()).stream()
                .filter(partner -> nameKey(partner.getName()).equals(key))
                .min(java.util.Comparator.comparing(Partner::getId))
                .orElse(null);
    }

    private static String nameKey(String name) {
        return name.trim().replaceAll("\\s+", " ").toLowerCase(java.util.Locale.ROOT);
    }

    /**
     * V48 (FR-48-08, AC-48-14): links a person or organization helper to a partner, or to a new partner made
     * from it when {@code partnerId} is null, so Write a message is offered. The helper takes the partner's name.
     */
    public HelperResponse linkPartner(Long id, @Nullable Long partnerId) {
        Helper helper = helper(id);
        if (!helper.getKind().canBePartner()) {
            throw new BusinessRuleException(PARTNER_ONLY_FOR_PEOPLE);
        }
        Partner partner = partnerId == null ? newPartnerFor(helper.getName(), helper.getCategory(), helper.getDetails())
                : lookup.partner(partnerId);
        helper.setPartner(partner);
        helper.setName(partner.getName());
        return toResponse(helper, linkRepository.findActiveByHelperId(helper.getId()), true);
    }

    private static void renamePartner(Partner partner, String name) {
        if (name.equals(partner.getName())) {
            return;
        }
        if (name.length() > PARTNER_NAME_MAX) {
            throw new BusinessRuleException(PARTNER_NAME_TOO_LONG);
        }
        partner.setName(name);
    }

    /** D-38-2: a chosen partner, a new one ("Also add as a partner"), or none. */
    @Nullable
    private Partner partnerFor(HelperRequest request) {
        boolean wantsNew = Boolean.TRUE.equals(request.alsoAddAsPartner()) && request.partnerId() == null;
        if (request.partnerId() == null && !wantsNew) {
            return null;
        }
        if (!request.kind().canBePartner()) {
            throw new BusinessRuleException(PARTNER_ONLY_FOR_PEOPLE);
        }
        if (!wantsNew) {
            return lookup.partner(request.partnerId());
        }
        return newPartnerFor(request.name().trim(), request.category(), request.details());
    }

    private Partner newPartnerFor(String name, ObstacleType category, @Nullable String details) {
        if (name.length() > PARTNER_NAME_MAX) {
            throw new BusinessRuleException(PARTNER_NAME_TOO_LONG);
        }
        AppUser user = lookup.currentUser();
        return partnerRepository.save(Partner.builder()
                .code(nextCode("P", lookup.codesForNewRecord(user.getId(), partnerRepository::findCodesByUserId)))
                .user(user)
                .name(name)
                .supportType(GapStepService.supportFor(category))
                .status(PartnerStatus.TO_CONTACT)
                .notes(blankToNull(details))
                .build());
    }

    private Map<Long, List<ObstacleHelper>> linksByHelper(List<Helper> helpers) {
        if (helpers.isEmpty()) {
            return Map.of();
        }
        return linkRepository.findActiveByHelperIds(helpers.stream().map(Helper::getId).toList()).stream()
                .collect(Collectors.groupingBy(link -> link.getHelper().getId()));
    }

    private static HelperResponse toResponse(Helper helper, List<ObstacleHelper> links, boolean withObstacles) {
        Map<HelpStatus, Long> counts = links.stream()
                .collect(Collectors.groupingBy(ObstacleHelper::getHelpStatus, () -> new EnumMap<>(HelpStatus.class),
                        Collectors.counting()));
        Function<HelpStatus, Integer> count = status -> counts.getOrDefault(status, 0L).intValue();
        Partner partner = helper.getPartner();
        return HelperResponse.builder()
                .id(helper.getId())
                .code(helper.getCode())
                .referenceCode(helper.getReferenceCode())
                .category(helper.getCategory())
                .kind(helper.getKind())
                // V48 (FR-48-08): a helper that stands for a partner reads the partner's current name and contact.
                .name(partner == null ? helper.getName() : partner.getName())
                .details(helper.getDetails())
                .linkUrl(helper.getLinkUrl())
                .partnerId(partner == null ? null : partner.getId())
                .partnerName(partner == null ? null : partner.getName())
                .partnerEmail(partner == null ? null : partner.getEmail())
                .partnerStatus(partner == null ? null : partner.getStatus())
                .partnerArchived(partner != null && partner.isArchived())
                .archived(helper.isArchived())
                .openObstacles((int) links.stream().filter(link -> OPEN.contains(link.getObstacle().getStatus())).count())
                .toAsk(count.apply(HelpStatus.TO_ASK))
                .asked(count.apply(HelpStatus.ASKED))
                .helping(count.apply(HelpStatus.HELPING))
                .done(count.apply(HelpStatus.DONE))
                .cannotHelp(count.apply(HelpStatus.CANNOT_HELP))
                .obstacles(withObstacles ? links.stream().map(HelperService::toLinked).toList() : null)
                .createdAt(helper.getCreatedAt())
                .updatedAt(helper.getUpdatedAt())
                .partnerMatched(false)
                .lastAskedOn(links.stream().filter(link -> link.getHelpStatus() == HelpStatus.ASKED)
                        .map(ObstacleHelper::getAskedOn).filter(java.util.Objects::nonNull)
                        .max(java.util.Comparator.naturalOrder()).orElse(null))
                .build();
    }

    private static HelperResponse.LinkedObstacle toLinked(ObstacleHelper link) {
        Obstacle obstacle = link.getObstacle();
        return new HelperResponse.LinkedObstacle(obstacle.getId(), obstacle.getTitle(), obstacle.getObstacleType(),
                obstacle.getStatus(), link.getHelpStatus(), link.getNote(),
                com.visionmapping.mapper.VisionMappingMapper.actionOf(link));
    }

    @Nullable
    private static String blankToNull(@Nullable String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
