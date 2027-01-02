package com.visionmapping.service;

import com.visionmapping.dto.request.GrowthRequests.ChainFullCheckRequest;
import com.visionmapping.dto.request.GrowthRequests.ChainPlanRequest;
import com.visionmapping.dto.request.GrowthRequests.ProfileAssessmentRequest;
import com.visionmapping.dto.response.GrowthResponses.ChainFullCheckResponse;
import com.visionmapping.dto.response.GrowthResponses.ChainFullTake;
import com.visionmapping.dto.response.GrowthResponses.ChainPlanResponse;
import com.visionmapping.dto.response.GrowthResponses.ChainScore;
import com.visionmapping.dto.response.GrowthResponses.LinkedBlocker;
import com.visionmapping.dto.response.GrowthResponses.ProfileAssessmentResponse;
import com.visionmapping.dto.response.GrowthResponses.ProfileTake;
import com.visionmapping.dto.response.GrowthResponses.WeekActionView;
import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.ChainFullCheck;
import com.visionmapping.entity.ChainPlan;
import com.visionmapping.entity.ChainWeekAction;
import com.visionmapping.entity.ProfileAssessment;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.exception.ResourceNotFoundException;
import com.visionmapping.repository.ChainFullCheckRepository;
import com.visionmapping.repository.ChainPlanRepository;
import com.visionmapping.repository.ChainWeekActionRepository;
import com.visionmapping.repository.InnerBlockerRepository;
import com.visionmapping.repository.ProfileAssessmentRepository;
import com.visionmapping.service.support.ChainWeekActionSeeder;
import com.visionmapping.service.support.EntityLookup;
import com.visionmapping.service.support.GrowthClock;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * V66 (GS-FR-18, GS-FR-24, GS-FR-25, BR-10, BR-11, D-66-4, D-66-14): the
 * profile assessment (every 90 days), the full chain check (every 30 days,
 * beside the quick check) and one plan per chain, focus chain first.
 */
@Service
@Transactional
@RequiredArgsConstructor
public class GrowthAssessmentService {

    /** The six chains in the method's order; chain number = index + 1 (frontend utils/chains.ts). */
    public static final List<String> CHAINS = List.of("settlingScore", "fearScore", "criticismScore", "prioritiesScore",
            "persistenceScore", "visionScore");

    static final int PROFILE_RETAKE_DAYS = 90;
    static final int CHAIN_RETAKE_DAYS = 30;

    private final EntityLookup lookup;
    private final GrowthClock growthClock;
    private final ProfileAssessmentRepository profileAssessmentRepository;
    private final ChainFullCheckRepository chainFullCheckRepository;
    private final ChainPlanRepository chainPlanRepository;
    private final InnerBlockerRepository innerBlockerRepository;
    private final ChainWeekActionRepository weekActionRepository;
    private final ChainWeekActionSeeder weekActionSeeder;
    private final AiSettingsService aiSettingsService;
    private final Clock clock;

    // ---- Profile assessment (GS-FR-18, BR-10) ----

    @Transactional(readOnly = true)
    public ProfileAssessmentResponse profile() {
        AppUser user = lookup.currentUser();
        List<ProfileAssessment> takes = profileAssessmentRepository.findByUser_IdOrderByTakenOnDescIdDesc(user.getId());
        LocalDate next = takes.isEmpty() ? null : takes.get(0).getTakenOn().plusDays(PROFILE_RETAKE_DAYS);
        LocalDate today = growthClock.today(user);
        return new ProfileAssessmentResponse(takes.stream().map(GrowthAssessmentService::profileTake).toList(), next,
                next == null || !today.isBefore(next));
    }

    public ProfileAssessmentResponse takeProfile(ProfileAssessmentRequest request) {
        AppUser user = lookup.currentUser();
        ProfileAssessmentResponse current = profile();
        if (!current.canTake()) {
            throw new BusinessRuleException("Your next profile assessment opens on " + current.nextRetakeOn() + ".");
        }
        int total = request.answers().stream().mapToInt(Integer::intValue).sum();
        profileAssessmentRepository.save(ProfileAssessment.builder()
                .user(user)
                .takenOn(growthClock.today(user))
                .answers(join(request.answers()))
                .total(total)
                .band(band(total))
                .build());
        return profile();
    }

    /** BR-10: 40-50 Achiever, 25-39 Pursuer, 10-24 Drifter. */
    static String band(int total) {
        if (total >= 40) {
            return "ACHIEVER";
        }
        return total >= 25 ? "PURSUER" : "DRIFTER";
    }

    // ---- Full chain check (GS-FR-24, BR-11) ----

    @Transactional(readOnly = true)
    public ChainFullCheckResponse fullCheck() {
        AppUser user = lookup.currentUser();
        List<ChainFullCheck> takes = chainFullCheckRepository.findByUser_IdOrderByTakenOnDescIdDesc(user.getId());
        LocalDate next = takes.isEmpty() ? null : takes.get(0).getTakenOn().plusDays(CHAIN_RETAKE_DAYS);
        LocalDate today = growthClock.today(user);
        return new ChainFullCheckResponse(takes.stream().map(GrowthAssessmentService::chainTake).toList(), next,
                next == null || !today.isBefore(next), helpLines());
    }

    /** V69 (D-69-2): the admin's help lines for the support box, or null so the screen shows its default line. */
    @Nullable
    private String helpLines() {
        String lines = aiSettingsService.current().getHelpLines();
        return lines == null || lines.isBlank() ? null : lines.trim();
    }

    public ChainFullCheckResponse takeFullCheck(ChainFullCheckRequest request) {
        AppUser user = lookup.currentUser();
        ChainFullCheckResponse current = fullCheck();
        if (!current.canTake()) {
            throw new BusinessRuleException("Your next full chain check opens on " + current.nextRetakeOn() + ".");
        }
        List<Integer> scores = chainScores(request.answers());
        chainFullCheckRepository.save(ChainFullCheck.builder()
                .user(user)
                .takenOn(growthClock.today(user))
                .answers(join(request.answers()))
                .scores(join(scores))
                .focusChain(CHAINS.get(focusIndex(scores)))
                .build());
        return fullCheck();
    }

    /** BR-11: a chain's score is the rounded average of its three statements (halves round up). */
    static List<Integer> chainScores(List<Integer> answers) {
        List<Integer> scores = new ArrayList<>();
        for (int chain = 0; chain < CHAINS.size(); chain++) {
            int sum = answers.get(chain * 3) + answers.get(chain * 3 + 1) + answers.get(chain * 3 + 2);
            scores.add(Math.round(sum / 3f));
        }
        return scores;
    }

    /** BR-11: the highest score; a tie goes to the lower chain number. */
    static int focusIndex(List<Integer> scores) {
        int best = 0;
        for (int index = 1; index < scores.size(); index++) {
            if (scores.get(index) > scores.get(best)) {
                best = index;
            }
        }
        return best;
    }

    /** The latest full check's focus chain, or null before the first take. */
    @Transactional(readOnly = true)
    @Nullable
    public String focusChain(Long userId) {
        return chainFullCheckRepository.findByUser_IdOrderByTakenOnDescIdDesc(userId).stream()
                .findFirst().map(ChainFullCheck::getFocusChain).orElse(null);
    }

    // ---- Chain plans (GS-FR-25, D-66-14) ----

    /**
     * All six plans, the focus chain first, then in chain order; a plan not yet saved has a null id. V69: each
     * plan carries its Full check score history, this week's action and earlier weeks (DC-FR-01, DC-FR-04).
     */
    @Transactional(readOnly = true)
    public List<ChainPlanResponse> plans() {
        AppUser user = lookup.currentUser();
        weekActionSeeder.seed(user.getId(), GrowthClock.weekStart(growthClock.today(user)));
        return plansOf(user);
    }

    /** The plans without the one-time copy, for the write paths (their own rows are not committed yet). */
    private List<ChainPlanResponse> plansOf(AppUser user) {
        Long userId = user.getId();
        LocalDate week = GrowthClock.weekStart(growthClock.today(user));
        List<ChainFullCheck> takes = chainFullCheckRepository.findByUser_IdOrderByTakenOnDescIdDesc(userId);
        List<Integer> scores = takes.isEmpty() ? null : split(takes.get(0).getScores());
        String focus = takes.isEmpty() ? null : takes.get(0).getFocusChain();
        List<List<Integer>> oldestFirst = new ArrayList<>(takes.stream().map(take -> split(take.getScores())).toList());
        java.util.Collections.reverse(oldestFirst);
        var saved = chainPlanRepository.findByUser_Id(userId).stream()
                .collect(Collectors.toMap(ChainPlan::getChainKey, plan -> plan));
        Map<String, List<ChainWeekAction>> actions = weekActionRepository.findByUser_IdOrderByWeekStartDescIdDesc(userId).stream()
                .collect(Collectors.groupingBy(ChainWeekAction::getChainKey));
        var blockersByChain = innerBlockerRepository.findByUser_IdAndArchivedFalseAndChainKeyNotNullOrderById(userId).stream()
                .collect(Collectors.groupingBy(com.visionmapping.entity.InnerBlocker::getChainKey));
        List<ChainPlanResponse> plans = new ArrayList<>();
        for (int index = 0; index < CHAINS.size(); index++) {
            String key = CHAINS.get(index);
            int chain = index;
            ChainPlan plan = saved.get(key);
            List<LinkedBlocker> blockers = blockersByChain.getOrDefault(key, List.of()).stream()
                    .map(blocker -> new LinkedBlocker(blocker.getId(), blocker.getBlocker(), blocker.getStatus().name()))
                    .toList();
            List<ChainWeekAction> rows = actions.getOrDefault(key, List.of());
            ChainWeekAction current = rows.stream().filter(row -> week.equals(row.getWeekStart())).findFirst().orElse(null);
            String lastWeek = rows.stream().filter(row -> week.minusWeeks(1).equals(row.getWeekStart()))
                    .map(ChainWeekAction::getActionText).filter(GrowthAssessmentService::hasText).findFirst().orElse(null);
            List<WeekActionView> earlier = rows.stream().filter(row -> row.getWeekStart().isBefore(week))
                    .filter(row -> hasText(row.getActionText()))
                    .map(row -> new WeekActionView(row.getId(), row.getWeekStart(), row.getActionText(), row.getDoneAt() != null))
                    .toList();
            plans.add(new ChainPlanResponse(plan == null ? null : plan.getId(), key, index + 1, key.equals(focus),
                    scores == null ? null : scores.get(index),
                    plan == null ? null : plan.getLimitingBelief(), plan == null ? null : plan.getCounterStatement(),
                    current == null ? null : current.getActionText(), plan == null ? "NOT_STARTED" : plan.getStatus(), blockers,
                    oldestFirst.stream().map(take -> take.get(chain)).toList(), week,
                    current == null ? null : current.getId(), current != null && current.getDoneAt() != null,
                    current == null || !hasText(current.getActionText()) ? lastWeek : null, earlier));
        }
        plans.sort(Comparator.comparing((ChainPlanResponse plan) -> !plan.focus()).thenComparingInt(ChainPlanResponse::number));
        return plans;
    }

    /** V69 (DC-FR-04, BR-69-7): ticks or unticks one week's action; another user's action is not found. */
    public List<ChainPlanResponse> setWeekActionDone(Long id, boolean done) {
        ChainWeekAction action = weekActionRepository.findByIdAndUser_Id(id, lookup.userId())
                .orElseThrow(() -> new ResourceNotFoundException("We could not find this item."));
        if (done && !hasText(action.getActionText())) {
            throw new BusinessRuleException("Write this week's action first, then tick it.");
        }
        action.setDoneAt(done ? Instant.now(clock) : null);
        return plansOf(action.getUser());
    }

    public List<ChainPlanResponse> savePlan(String chainKey, ChainPlanRequest request) {
        if (!CHAINS.contains(chainKey)) {
            throw new ResourceNotFoundException("Chain not found: " + chainKey);
        }
        AppUser user = lookup.currentUser();
        ChainPlan plan = chainPlanRepository.findByUser_IdAndChainKey(user.getId(), chainKey)
                .orElseGet(() -> ChainPlan.builder().user(user).chainKey(chainKey).build());
        plan.setLimitingBelief(request.limitingBelief());
        plan.setCounterStatement(request.counterStatement());
        plan.setStatus(request.status());
        // V69 (D-69-4): the action field edits this week's row; week_action is kept equal to it for older readers.
        LocalDate week = GrowthClock.weekStart(growthClock.today(user));
        String text = request.weekAction() == null || request.weekAction().isBlank() ? null : request.weekAction().trim();
        ChainWeekAction current = weekActionRepository.findByUser_IdAndChainKeyAndWeekStart(user.getId(), chainKey, week)
                .orElse(null);
        if (current == null && text != null) {
            current = ChainWeekAction.builder().user(user).chainKey(chainKey).weekStart(week).build();
        }
        if (current != null) {
            if (!java.util.Objects.equals(current.getActionText(), text)) {
                current.setDoneAt(null);
            }
            current.setActionText(text);
            weekActionRepository.save(current);
        }
        plan.setWeekAction(text);
        chainPlanRepository.save(plan);
        return plansOf(user);
    }

    static ProfileTake profileTake(ProfileAssessment take) {
        return new ProfileTake(take.getId(), take.getTakenOn(), split(take.getAnswers()), take.getTotal(), take.getBand());
    }

    static ChainFullTake chainTake(ChainFullCheck take) {
        List<Integer> scores = split(take.getScores());
        List<ChainScore> named = new ArrayList<>();
        for (int index = 0; index < CHAINS.size(); index++) {
            named.add(new ChainScore(CHAINS.get(index), index + 1, scores.get(index)));
        }
        return new ChainFullTake(take.getId(), take.getTakenOn(), split(take.getAnswers()), named, take.getFocusChain());
    }

    private static boolean hasText(@Nullable String text) {
        return text != null && !text.isBlank();
    }

    private static String join(List<Integer> values) {
        return values.stream().map(String::valueOf).collect(Collectors.joining(","));
    }

    private static List<Integer> split(String values) {
        return Arrays.stream(values.split(",")).map(Integer::valueOf).toList();
    }
}
