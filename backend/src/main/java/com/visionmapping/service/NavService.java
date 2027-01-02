package com.visionmapping.service;

import com.visionmapping.dto.request.SidebarPreferencesRequest;
import com.visionmapping.dto.response.NavResponses.NavAttentionResponse;
import com.visionmapping.dto.response.NavResponses.SidebarPreferencesResponse;
import com.visionmapping.dto.response.NavResponses.SidebarVisibilityResponse;
import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.enums.ObstacleStatus;
import com.visionmapping.entity.enums.ReviewType;
import com.visionmapping.entity.enums.WorkStatus;
import com.visionmapping.repository.AppUserRepository;
import com.visionmapping.repository.ObstacleRepository;
import com.visionmapping.service.support.EntityLookup;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.ObjectMapper;

/**
 * V77 (BRD V77.0.0): the sidebar's two server parts. Customise sidebar choices
 * saved to the account (FR-77-12, D-77-4), and the attention counts beside
 * Today, Obstacles, Requests and the reviews (FR-77-13). Both are the signed-in
 * user's own (NFR-77-03); the counts carry no titles.
 */
@Slf4j
@Service
@Transactional
@RequiredArgsConstructor
public class NavService {

    /** D-77-4: the Wisdom group's switch is Hide the wisdom tools, kept in its own field. */
    static final String WISDOM_GROUP = "wisdom";
    /** V98 (FR-98-30): when V77 gave the sidebar its new order. An account made later never saw the old one. */
    static final Instant NEW_ORDER_SINCE = Instant.parse("2026-12-20T15:31:03Z");
    private static final List<ObstacleStatus> OPEN = List.of(ObstacleStatus.OPEN, ObstacleStatus.IN_PROGRESS);

    private final EntityLookup lookup;
    private final AppUserRepository appUserRepository;
    private final ObstacleRepository obstacleRepository;
    private final DailyPlanService dailyPlanService;
    private final FollowUpsDueService followUpsDueService;
    private final ReviewRhythmService reviewRhythmService;
    private final ObjectMapper objectMapper;
    private final com.visionmapping.service.ai.AiSafetyAlertService safetyAlerts;
    private final Clock personClock;

    @Transactional(readOnly = true)
    public SidebarPreferencesResponse preferences() {
        AppUser user = lookup.currentUser();
        return saved(user).withKnewOldOrder(knewOldOrder(user));
    }

    private static boolean knewOldOrder(AppUser user) {
        return user.getCreatedAt() != null && user.getCreatedAt().isBefore(NEW_ORDER_SINCE);
    }

    private SidebarPreferencesResponse saved(AppUser user) {
        String json = user.getSidebarPreferences();
        if (json == null || json.isBlank()) {
            return SidebarPreferencesResponse.empty();
        }
        try {
            return objectMapper.readValue(json, SidebarPreferencesResponse.class).withDefaults();
        } catch (JacksonException e) {
            // A stored value the app cannot read means the default sidebar, never an error page.
            log.warn("Unreadable sidebar preferences for user {}; using the default", user.getId());
            return SidebarPreferencesResponse.empty();
        }
    }

    public SidebarPreferencesResponse save(SidebarPreferencesRequest request) {
        SidebarPreferencesResponse clean = new SidebarPreferencesResponse(
                distinct(request.hiddenGroups(), WISDOM_GROUP), distinct(request.hiddenLinks(), null),
                distinct(request.pinned(), null), distinct(request.signalsOff(), null), false);
        AppUser user = lookup.currentUser();
        user.setSidebarPreferences(objectMapper.writeValueAsString(clean));
        appUserRepository.save(user);
        return clean.withKnewOldOrder(knewOldOrder(user));
    }

    /** V126 (FR-126-10): only the caller's own account changes. */
    public SidebarVisibilityResponse saveVisibility(boolean hidden) {
        AppUser user = lookup.currentUser();
        user.setSidebarHidden(hidden);
        appUserRepository.save(user);
        return new SidebarVisibilityResponse(user.getSidebarHidden());
    }

    /**
     * FR-77-13. Weekly review: the same rule as Today's notice (D-77-5; V76 FR-76-41).
     */
    @Transactional(readOnly = true)
    public NavAttentionResponse attention() {
        Long userId = lookup.userId();
        LocalDate today = LocalDate.now(personClock);
        List<String> due = reviewRhythmService.dueFor(userId, today).stream().map(review -> review.reviewType()).toList();
        return new NavAttentionResponse(
                dailyPlanService.itemsFor(userId, today).size(),
                Math.toIntExact(obstacleRepository.countBlocking(userId, OPEN, WorkStatus.BLOCKED)),
                followUpsDueService.due().size(),
                dailyPlanService.weeklyReviewDueFor(userId, today),
                due.contains(ReviewType.MONTHLY.name()),
                Math.toIntExact(safetyAlerts.openCount(lookup.currentUser())));
    }

    /** V130: read live, because other people's records change it. */
    @Transactional(readOnly = true)
    public int openAlerts() {
        return Math.toIntExact(safetyAlerts.openCount(lookup.currentUser()));
    }

    private static List<String> distinct(List<String> values, String leaveOut) {
        if (values == null) {
            return List.of();
        }
        Set<String> kept = new LinkedHashSet<>();
        for (String value : values) {
            if (value != null && !value.isBlank() && !value.trim().equals(leaveOut)) {
                kept.add(value.trim());
            }
        }
        return new ArrayList<>(kept);
    }
}
