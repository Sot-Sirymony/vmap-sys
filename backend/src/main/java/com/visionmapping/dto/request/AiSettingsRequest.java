package com.visionmapping.dto.request;

import java.util.List;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

/** V9 (AI-FR-24): the AI settings other than the key. A field left out keeps its value. */
public record AiSettingsRequest(
        boolean enabled,
        @NotBlank @Size(max = 100) String model,
        @NotNull @DecimalMin("0.00") @DecimalMax("1000.00") BigDecimal monthlyBudgetUsd,
        @Min(1) @Max(500) Integer dailyMessageLimit,
        @Size(max = 2000) String helpLines,
        Boolean aiReminders,
        // AI-FR-24: left out keeps the current text; blank removes it.
        @Size(max = 4000) String coachingGuidelines,
        // V11 (PB-FR-39): the model for plan building. Left out keeps it; blank uses the main model.
        @Size(max = 100) String planModel,
        // V15 (AH-FR-57): pages where the page assistant and helpers are off. Left out keeps the current list.
        @Size(max = 8) List<@Pattern(regexp = PageAssistantRequest.SWITCHES) String> pagesOff,
        // V31 v2 (DC-FR-66): extra owner roles, one per line or comma-separated. Left out keeps them; blank removes them.
        @Size(max = 2000) String ownerRoles,
        // V32 (D-32-3): the model for Streamline suggestions and picks. Left out keeps it; blank keeps today's rule.
        @Size(max = 100) String streamlineModel,
        // PB-NFR-03: AI requests one Build my plan session may use. Left out keeps it.
        @Min(1) @Max(100) Integer planSessionLimit,
        // V83 (FR-83-25): the assistant may use tools. Left out keeps it.
        Boolean assistantToolsOn,
        // V83 (FR-83-25): the tool groups it may use. Left out keeps them.
        @Size(max = 6) List<@Pattern(regexp = "PLAN_READ|PLAN_CHANGES|TODAY|RECORDS|INSIGHTS|ARCHIVE") String> assistantToolGroups,
        // V84 (FR-84-25): who gets the tools, EVERYONE or COHORTS. Left out keeps it.
        @Pattern(regexp = "EVERYONE|COHORTS") String assistantToolsAudience,
        // V84 (FR-84-25): the cohorts that get them when the audience is COHORTS. Left out keeps them.
        @Size(max = 50) List<@jakarta.validation.constraints.NotNull @jakarta.validation.constraints.Positive Long> assistantToolsCohorts) {

    public AiSettingsRequest {
        pagesOff = com.visionmapping.util.Copies.list(pagesOff);
        assistantToolGroups = assistantToolGroups == null ? null : com.visionmapping.util.Copies.list(assistantToolGroups);
        assistantToolsCohorts = assistantToolsCohorts == null ? null : com.visionmapping.util.Copies.list(assistantToolsCohorts);
    }
}
