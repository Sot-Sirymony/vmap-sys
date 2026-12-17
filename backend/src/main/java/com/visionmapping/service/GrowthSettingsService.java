package com.visionmapping.service;

import com.visionmapping.dto.request.GrowthRequests.GrowthSettingsRequest;
import com.visionmapping.dto.response.GrowthResponses.GrowthSettingsResponse;
import com.visionmapping.entity.AppUser;
import com.visionmapping.repository.AppUserRepository;
import com.visionmapping.service.support.EntityLookup;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** V67 (GW-FR-15, D-67-8): Hide the wisdom tools. Hiding keeps every record; the pages still open by address. */
@Service
@Transactional
@RequiredArgsConstructor
public class GrowthSettingsService {

    private final EntityLookup lookup;
    private final AppUserRepository appUserRepository;

    @Transactional(readOnly = true)
    public GrowthSettingsResponse settings() {
        return new GrowthSettingsResponse(lookup.currentUser().isHideWisdom());
    }

    public GrowthSettingsResponse save(GrowthSettingsRequest request) {
        AppUser user = lookup.currentUser();
        if (request.hideWisdom() != null) {
            user.setHideWisdom(request.hideWisdom());
            appUserRepository.save(user);
        }
        return new GrowthSettingsResponse(user.isHideWisdom());
    }
}
