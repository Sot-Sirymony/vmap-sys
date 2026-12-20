package com.visionmapping.service;

import com.visionmapping.dto.request.SidebarPreferencesRequest;
import com.visionmapping.dto.response.NavResponses.NavAttentionResponse;
import com.visionmapping.dto.response.NavResponses.SidebarPreferencesResponse;
import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.DreamReviewRhythm;
import com.visionmapping.entity.enums.ObstacleStatus;
import com.visionmapping.entity.enums.ReviewType;
import com.visionmapping.entity.enums.WorkStatus;
import com.visionmapping.repository.AppUserRepository;
import com.visionmapping.repository.DreamReviewRhythmRepository;
import com.visionmapping.repository.ObstacleRepository;
import com.visionmapping.service.support.EntityLookup;
import java.time.Clock;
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
    private static final List<ObstacleStatus> OPEN = List.of(ObstacleStatus.OPEN, ObstacleStatus.IN_PROGRESS);

    private final EntityLookup lookup;
    private final AppUserRepository appUserRepository;
    private final ObstacleRepository obstacleRepository;
    private final DreamReviewRhythmRepository rhythmRepository;
    private final DailyPlanService dailyPlanService;
    private final FollowUpsDueService followUpsDueService;
    private final ReviewRhythmService reviewRhythmService;
    private final ObjectMapper objectMapper;
    private final Clock clock;

    @Transactional(readOnly = true)
    public SidebarPreferencesResponse preferences() {
        String json = lookup.currentUser().getSidebarPreferences();
        if (json == null || json.isBlank()) {
            return SidebarPreferencesResponse.empty();
        }
        try {
            return objectMapper.readValue(json, SidebarPreferencesResponse.class).withDefaults();
        } catch (JacksonException e) {
            // A stored value the app cannot read means the default sidebar, never an error page.
            log.warn("Unreadable sidebar preferences for user {}; using the default", lookup.userId());
            return SidebarPreferencesResponse.empty();
        }
    }

    public SidebarPreferencesResponse save(SidebarPreferencesRequest request) {
        SidebarPreferencesResponse clean = new SidebarPreferencesResponse(
                distinct(request.hiddenGroups(), WISDOM_GROUP), distinct(request.hiddenLinks(), null),
                distinct(request.pinned(), null), distinct(request.signalsOff(), null));
        AppUser user = lookup.currentUser();
        user.setSidebarPreferences(objectMapper.writeValueAsString(clean));
        appUserRepository.save(user);
        return clean;
    }

    /**
     * FR-77-13. Weekly review: due by the rhythm when the user has a weekly
     * rhythm on any active dream, otherwise by Today's 7-day rule (D-77-5).
     */
    @Transactional(readOnly = true)
    public NavAttentionResponse attention() {
        Long userId = lookup.userId();
        LocalDate today = LocalDate.now(clock);
        List<String> due = reviewRhythmService.dueFor(userId, today).stream().map(review -> review.reviewType()).toList();
        List<DreamReviewRhythm> rhythms = rhythmRepository.findByUser_IdAndDream_ArchivedFalse(userId);
        boolean weeklyRhythm = rhythms.stream().anyMatch(rhythm -> rhythm.getWeeklyDay() != null);
        boolean weeklyDue = weeklyRhythm ? due.contains(ReviewType.WEEKLY.name()) : dailyPlanService.weeklyReviewDueFor(userId, today);
        return new NavAttentionResponse(
                dailyPlanService.itemsFor(userId, today).size(),
                Math.toIntExact(obstacleRepository.countBlocking(userId, OPEN, WorkStatus.BLOCKED)),
                followUpsDueService.due().size(),
                weeklyDue,
                due.contains(ReviewType.MONTHLY.name()));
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
