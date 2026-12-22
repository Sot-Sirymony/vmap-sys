package com.visionmapping.service.ai.assistant;

import com.visionmapping.entity.AiSettings;
import com.visionmapping.entity.AppUser;
import com.visionmapping.service.AiSettingsService;
import com.visionmapping.service.ai.AiAccessService;
import java.util.Arrays;
import java.util.Set;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/**
 * V84 (FR-84-25, D-84-5): who gets the assistant's tools. The admin switch is
 * on, the person is not a coach (D-83-8), and, when the admin chose "These
 * cohorts", the person is an admin or their cohort is one of them. Someone outside the audience
 * keeps the Dream Coach as it was.
 */
@Component
@RequiredArgsConstructor
public class AssistantAudience {

    public static final String EVERYONE = "EVERYONE";
    public static final String COHORTS = "COHORTS";

    private final AiSettingsService aiSettingsService;

    public boolean on(AppUser user) {
        return on(user, aiSettingsService.current());
    }

    public static boolean on(AppUser user, AiSettings settings) {
        if (!settings.isAssistantToolsOn() || !AiAccessService.assistantRole(user)) {
            return false;
        }
        if (AiAccessService.admin(user) || !COHORTS.equals(settings.getAssistantToolsAudience())) {
            return true;
        }
        return user.getCohort() != null && cohorts(settings.getAssistantToolsCohorts()).contains(user.getCohort().getId());
    }

    /** The stored list of cohort ids, such as "3,7". */
    public static Set<Long> cohorts(String stored) {
        if (stored == null || stored.isBlank()) {
            return Set.of();
        }
        return Arrays.stream(stored.split(",")).map(String::trim).filter(part -> part.matches("\\d{1,18}"))
                .map(Long::valueOf).collect(Collectors.toUnmodifiableSet());
    }
}
