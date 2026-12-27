package com.visionmapping.service;

import com.visionmapping.dto.response.AiStatusResponse;
import com.visionmapping.dto.response.GrowthResponses.PrivacyResponse;
import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.Cohort;
import com.visionmapping.entity.OAuthGrant;
import com.visionmapping.repository.OAuthGrantRepository;
import com.visionmapping.service.ai.AiAccessService;
import com.visionmapping.service.ai.assistant.AssistantAudience;
import com.visionmapping.service.ai.assistant.AssistantPermissionService;
import com.visionmapping.service.connector.ConnectorAccessService;
import com.visionmapping.service.connector.ConnectorScopes;
import com.visionmapping.service.support.EntityLookup;
import java.util.List;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * V107 (FR-107-08, FR-107-09, BR-107-2): who can read the caller's private entries now. It asks the same settings the
 * reading itself checks: the cohort's coach and journal sharing (CoachService), AI consent, the assistant's
 * permissions, and the scopes of each connected app (McpCatalog.requireAccess).
 */
@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class EntryPrivacyService {

    private final EntityLookup lookup;
    private final AiAccessService aiAccess;
    private final AssistantAudience assistantAudience;
    private final AssistantPermissionService assistantPermissions;
    private final ConnectorAccessService connectorAccess;
    private final OAuthGrantRepository grants;

    public PrivacyResponse mine() {
        AppUser user = lookup.currentUser();
        String coach = coachName(user);
        AiStatusResponse ai = aiAccess.status();
        boolean aiOn = ai.consentGiven() && !AiAccessService.OFF.equals(ai.reason());
        Set<String> assistant = aiOn && assistantAudience.on(user) ? assistantPermissions.scopes(user.getId()) : Set.of();
        boolean assistantReflections = assistant.contains(ConnectorScopes.REFLECTIONS);
        List<OAuthGrant> apps = connectorAccess.allows(user) ? grants.findActiveByUser(user.getId()) : List.of();
        // A connected app is refused reflections without AI consent, whatever its scopes say.
        List<OAuthGrant> reflections = ai.consentGiven() ? with(apps, ConnectorScopes.REFLECTIONS) : List.of();
        return new PrivacyResponse(coach, coach != null && user.isShareJournalsWithCoach(), aiOn,
                assistant.contains(ConnectorScopes.PLAN_READ), assistantReflections,
                assistantReflections && assistant.contains(ConnectorScopes.CRITICISM),
                names(with(apps, ConnectorScopes.PLAN_READ)), names(reflections), names(with(reflections, ConnectorScopes.CRITICISM)));
    }

    /** The coach who sees this person's plan: of an active cohort, and not the person. */
    @Nullable
    private static String coachName(AppUser user) {
        Cohort cohort = user.getCohort();
        if (cohort == null || cohort.isArchived() || cohort.getCoach() == null
                || cohort.getCoach().getId().equals(user.getId())) {
            return null;
        }
        return cohort.getCoach().getFullName();
    }

    private static List<OAuthGrant> with(List<OAuthGrant> apps, String scope) {
        return apps.stream().filter(grant -> grant.scopeSet().contains(scope)).toList();
    }

    private static List<String> names(List<OAuthGrant> apps) {
        return apps.stream().map(grant -> grant.getClient().getName()).distinct().toList();
    }
}
