package com.visionmapping.service;

import com.visionmapping.config.CacheConfig;
import com.visionmapping.dto.response.DailyPlanResponse;
import com.visionmapping.dto.response.GrowthResponses.GrowthDashboardResponse;
import com.visionmapping.dto.response.NavResponses.NavAttentionResponse;
import java.time.LocalDate;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Component;

/**
 * V130 (FR-130-22 to FR-130-24): the answers the daily pages ask for, kept per person. What must not be kept
 * (FR-130-26: reflections) and what follows other people's records (a coach's alert count) is left out here and
 * added live by the callers below. The paged lists are kept by
 * their own services.
 */
@Component
@RequiredArgsConstructor
public class CachedViews {

    private final DailyPlanService dailyPlanService;
    private final GrowthSummaryService growthSummaryService;
    private final NavService navService;

    /** Without the day's mood note and the week's focus sentence: see {@link DailyPlanService#privatePartOf}. */
    @Cacheable(CacheConfig.DAILY_PLAN_CACHE)
    public DailyPlanResponse dailyPlan(LocalDate date, @Nullable String timeZone) {
        return dailyPlanService.planFor(date, timeZone).withPrivate(null, null);
    }

    /** Without the verses and the named conflicts: see {@link GrowthSummaryService#privatePart}. */
    @Cacheable(CacheConfig.GROWTH_DASHBOARD_CACHE)
    public GrowthDashboardResponse growthDashboard() {
        GrowthDashboardResponse dashboard = growthSummaryService.dashboard();
        return dashboard.withThisWeek(dashboard.thisWeek().withPrivate(java.util.List.of(), java.util.List.of()));
    }

    /** Without the alert count, which other people's records change: see {@link NavService#openAlerts}. */
    @Cacheable(CacheConfig.ATTENTION_CACHE)
    public NavAttentionResponse attention() {
        return navService.attention().withOpenAlerts(0);
    }
}
