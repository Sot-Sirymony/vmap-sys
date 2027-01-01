package com.visionmapping.service;

import com.visionmapping.dto.response.PageStartResponse;
import com.visionmapping.service.ai.AiAccessService;
import com.visionmapping.service.behaviour.BehaviourConsentService;
import com.visionmapping.service.twofactor.TwoFactorService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Seven small reads in one. One transaction, so the person and the security settings are read once and not for each
 * part. When one part fails the whole answer fails, and the page asks each endpoint by itself.
 */
@Service
@RequiredArgsConstructor
public class PageStartService {

    private final AppearancePreferenceService appearance;
    private final NavService nav;
    private final CachedViews views;
    private final GrowthSettingsService growthSettings;
    private final AiAccessService ai;
    private final TwoFactorService twoFactor;
    private final BehaviourConsentService behaviourCheck;

    @Transactional(readOnly = true)
    public PageStartResponse pageStart() {
        return new PageStartResponse(appearance.getMyPreferences(), nav.preferences(),
                views.attention().withOpenAlerts(nav.openAlerts()), growthSettings.settings(), ai.status(),
                twoFactor.status(), behaviourCheck.status());
    }
}
