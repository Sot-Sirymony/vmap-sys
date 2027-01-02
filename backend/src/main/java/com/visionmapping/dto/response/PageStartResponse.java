package com.visionmapping.dto.response;

import com.visionmapping.dto.response.GrowthResponses.GrowthSettingsResponse;
import com.visionmapping.dto.response.NavResponses.NavAttentionResponse;
import com.visionmapping.dto.response.NavResponses.SidebarPreferencesResponse;

/** What the menu, top bar and gates of every page ask for when VMS opens. Each part is the answer of its own endpoint. */
public record PageStartResponse(
        AppearancePreferencesResponse appearance,
        SidebarPreferencesResponse sidebar,
        NavAttentionResponse attention,
        GrowthSettingsResponse growthSettings,
        AiStatusResponse ai,
        TwoFactorStatusResponse twoFactor,
        BehaviourStatusResponse behaviourCheck
) {
}
