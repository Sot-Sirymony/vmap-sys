package com.visionmapping.dto.response;

import com.visionmapping.util.Copies;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

/**
 * V9 (AI-FR-24): what an admin sees of the AI settings. The key itself is
 * never included. keySource is DATABASE (entered here), ENVIRONMENT (the
 * ANTHROPIC_API_KEY server setting) or NONE; a saved key takes priority.
 * keyReadable is false when a saved key can no longer be decrypted.
 */
public record AiSettingsResponse(
        boolean enabled,
        String model,
        List<ModelOption> models,
        BigDecimal monthlyBudgetUsd,
        String keySource,
        boolean keyReadable,
        String apiKeyLast4,
        Instant apiKeyUpdatedAt,
        String apiKeyUpdatedBy,
        Instant lastTestAt,
        Boolean lastTestOk,
        String lastTestMessage,
        // AI-NFR-15 and AI-NFR-09.
        int dailyMessageLimit,
        String helpLines,
        BigDecimal spendThisMonthUsd,
        long requestsThisMonth,
        boolean aiReminders,
        String coachingGuidelines,
        // V11 (PB-FR-39): null when plan building uses the main model.
        String planModel,
        // V15 (AH-FR-57): pages where the page assistant and helpers are off for everyone.
        List<String> pagesOff,
        // V31 v2 (DC-FR-66).
        String ownerRoles,
        // V32 (D-32-3): null when Streamline uses the plan building or main model.
        String streamlineModel,
        // PB-NFR-03: AI requests one Build my plan session may use.
        int planSessionLimit,
        // V83 (FR-83-25).
        boolean assistantToolsOn,
        List<String> assistantToolGroups,
        // V84 (FR-84-25).
        String assistantToolsAudience,
        List<Long> assistantToolsCohorts) {

    public AiSettingsResponse {
        models = Copies.list(models);
        pagesOff = Copies.list(pagesOff);
        assistantToolGroups = Copies.list(assistantToolGroups);
        assistantToolsCohorts = Copies.list(assistantToolsCohorts);
    }


    public record ModelOption(String id, String label) {
    }
}
