package com.visionmapping.service;

import com.visionmapping.dto.response.GapHelperMatchResponse;
import com.visionmapping.entity.Helper;
import com.visionmapping.entity.Partner;
import com.visionmapping.entity.enums.HelperKind;
import com.visionmapping.entity.enums.ObstacleType;
import com.visionmapping.repository.HelperRepository;
import com.visionmapping.repository.PartnerRepository;
import com.visionmapping.service.support.EntityLookup;
import com.visionmapping.service.support.HelperFit;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

/**
 * V134 (FR-134-23): which of the person's own partners and helpers fit a gap. The rule is the one of Get help (V133), so
 * a match always has a reason; somebody without one is not listed.
 */
@Service
@RequiredArgsConstructor
public class GapHelpers {

    private static final int MAX_MATCHES = 5;

    private final EntityLookup lookup;
    private final HelperRepository helperRepository;
    private final PartnerRepository partnerRepository;

    public List<GapHelperMatchResponse> matches(String gap) {
        Long userId = lookup.userId();
        List<Helper> helpers = helperRepository.findByUser_IdAndArchivedFalse(userId);
        Set<Long> listedPartners = helpers.stream().map(Helper::getPartner).filter(Objects::nonNull).map(Partner::getId).collect(Collectors.toSet());
        List<Helper> all = new ArrayList<>(helpers);
        partnerRepository.findByUser_IdAndArchivedFalse(userId).stream()
                .filter(partner -> !listedPartners.contains(partner.getId())).map(GapHelpers::asHelper).forEach(all::add);
        return HelperFit.index(all).fits(ObstacleType.SKILL, gap, Set.of(), Map.of()).stream()
                .filter(fit -> fit.named() || !fit.matchedOn().isEmpty()).limit(MAX_MATCHES).map(GapHelpers::toResponse).toList();
    }

    /** Never saved: only so that a partner is matched by the same rule. A negative id cannot meet a real helper's. */
    private static Helper asHelper(Partner partner) {
        String details = Stream.of(partner.getRole(), partner.getStrength(), partner.getBrings()).filter(Objects::nonNull)
                .collect(Collectors.joining(". "));
        return Helper.builder().id(-partner.getId()).name(partner.getName()).details(details).kind(HelperKind.PERSON)
                .category(ObstacleType.SKILL).partner(partner).build();
    }

    private static GapHelperMatchResponse toResponse(HelperFit.Fit fit) {
        Helper helper = fit.helper();
        boolean isPartner = helper.getId() < 0;
        return new GapHelperMatchResponse(isPartner ? -helper.getId() : null, isPartner ? null : helper.getId(), helper.getName(),
                helper.getKind(), fit.matchedOn());
    }
}
