package com.visionmapping.service.ai;

import com.visionmapping.dto.request.GoalRequest;
import com.visionmapping.dto.request.ObstacleRequest;
import com.visionmapping.dto.request.PartnerRequest;
import com.visionmapping.dto.request.PlanDraftContent.DraftGap;
import com.visionmapping.dto.request.PlanDraftContent.DraftGoal;
import com.visionmapping.dto.request.PlanDraftContent.DraftHelper;
import com.visionmapping.dto.request.PlanDraftContent.DraftRisk;
import com.visionmapping.dto.request.PlanDraftContent.DraftStep;
import com.visionmapping.dto.request.PlanDraftContent.DraftTask;
import com.visionmapping.dto.request.PlanDraftContent;
import com.visionmapping.dto.request.PlanDraftRequest;
import com.visionmapping.dto.request.PlanDraftRestoreRequest;
import com.visionmapping.dto.request.PlanSaveRequest;
import com.visionmapping.dto.request.TaskItemRequest;
import com.visionmapping.dto.request.VisionStepRequest;
import com.visionmapping.dto.response.AiPlanResponses.PlanAddResult;
import com.visionmapping.dto.response.AiPlanResponses.ReviewRhythm;
import com.visionmapping.dto.response.PlanDraftResponse;
import com.visionmapping.dto.response.PlanDraftSummary;
import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.Dream;
import com.visionmapping.entity.Goal;
import com.visionmapping.entity.PlanBuilderDraft;
import com.visionmapping.entity.PlanBuilderFinishedPlan;
import com.visionmapping.entity.VisionStep;
import com.visionmapping.entity.enums.ObstacleStatus;
import com.visionmapping.entity.enums.ObstacleType;
import com.visionmapping.entity.enums.PartnerStatus;
import com.visionmapping.entity.enums.PartnerSupportType;
import com.visionmapping.entity.enums.Priority;
import com.visionmapping.entity.enums.Severity;
import com.visionmapping.entity.enums.WorkStatus;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.exception.ResourceNotFoundException;
import com.visionmapping.repository.PlanBuilderDraftRepository;
import com.visionmapping.repository.VisionStepRepository;
import com.visionmapping.service.GoalService;
import com.visionmapping.service.ObstacleService;
import com.visionmapping.service.PartnerService;
import com.visionmapping.service.TaskItemService;
import com.visionmapping.service.VisionStepService;
import com.visionmapping.service.support.EntityLookup;
import com.visionmapping.util.PlanStages;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validator;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import com.visionmapping.service.money.DreamMoneyService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.Nullable;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.ObjectMapper;

/**
 * V11 Phase 2: the Build my plan draft for one dream (PB-FR-30) and adding it
 * as real plan records in one transaction (PB-FR-31). A draft is private to
 * its owner (PB-NFR-09), is never read as plan data (PB-FR-33), and is gone
 * 90 days after its last change (V113, D-113-2). Every lookup is by the caller's own dream, so
 * another user's dream answers 404 (SEC-01-02).
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class PlanBuilderDraftService {

    static final Duration KEEP_FOR = Duration.ofDays(90);

    private final PlanBuilderDraftRepository repository;
    private final VisionStepRepository stepRepository;
    private final EntityLookup lookup;
    private final GoalService goalService;
    private final DreamMoneyService moneyService;
    private final VisionStepService stepService;
    private final TaskItemService taskService;
    private final AiPlanFeedbackService feedback;
    private final PartnerService partnerService;
    private final ObstacleService obstacleService;
    private final PlanGapService gapService;
    private final ObjectMapper objectMapper;
    private final Validator validator;
    private final Clock personClock;

    /** V17 BL-FR-37: a risk's linkKey "newstep:{goalKey}" asks for a new step under that draft goal. */
    static final String NEW_STEP_FOR_RISK = "newstep:";
    private final com.visionmapping.repository.PlanBuilderFinishedPlanRepository finishedPlans;
    private final com.visionmapping.repository.AiUsageLogRepository usageLogRepository;
    private final PlanRuleService ruleService;
    private final PlanAccuracyService accuracy;
    private final com.visionmapping.service.ReviewRhythmService rhythms;
    private final PlanSessionGuard sessionGuard;
    private final PlanUndoService undoLast;

    @Transactional(readOnly = true)
    public Optional<PlanDraftResponse> get(Long dreamId) {
        Dream dream = lookup.dream(dreamId);
        return repository.findByUser_IdAndDream_Id(lookup.userId(), dream.getId())
                .filter(draft -> draft.getExpiresAt().isAfter(personClock.instant()))
                .map(this::toResponse);
    }

    /** V111 (FR-111-24, FR-111-25): the person's drafts, the current dream's first; none of an archived or hidden dream. */
    @Transactional(readOnly = true)
    public List<PlanDraftSummary> inProgress() {
        return repository.findLive(lookup.userId(), personClock.instant()).stream()
                .filter(draft -> !draft.getDream().isArchived() && draft.getDream().isInView())
                .map(draft -> new PlanDraftSummary(draft.getDream().getId(), draft.getDream().getTitle(), draft.getDream().isCurrent(),
                        PlanStages.current(draft.getStage()), countNew(read(draft.getContent())), draft.getUpdatedAt(),
                        draft.getExpiresAt()))
                .sorted(Comparator.comparing(PlanDraftSummary::currentDream).reversed())
                .toList();
    }

    /** V11 Phase 6: the caller's saved draft for a dream, for the draft check; 404 when there is none. */
    @Transactional(readOnly = true)
    public PlanDraftContent stored(Long dreamId) {
        Dream dream = lookup.dream(dreamId);
        return repository.findByUser_IdAndDream_Id(lookup.userId(), dream.getId())
                .filter(draft -> draft.getExpiresAt().isAfter(personClock.instant()))
                .map(draft -> read(draft.getContent()))
                .orElseThrow(() -> new ResourceNotFoundException("There is no plan draft for this dream."));
    }

    /** V31 DC-FR-64: the draft session's key, so its check runs and its save can be counted together. */
    @Transactional(readOnly = true)
    public Optional<String> sessionKey(Long dreamId) {
        return repository.findByUser_IdAndDream_Id(lookup.userId(), dreamId).map(PlanBuilderDraft::getSessionKey);
    }

    @Transactional
    public PlanDraftResponse save(Long dreamId, PlanDraftRequest request) {
        Dream dream = openDream(dreamId);
        AppUser user = lookup.currentUser();
        PlanBuilderDraft draft = repository.findByUser_IdAndDream_Id(user.getId(), dream.getId())
                .orElseGet(() -> PlanBuilderDraft.builder().user(user).dream(dream).build());
        if (draft.getSessionKey() == null) {
            draft.setSessionKey(java.util.UUID.randomUUID().toString());
        }
        draft.setStage(PlanStages.current(request.stage()));
        draft.setContent(write(request.content()));
        draft.setExpiresAt(personClock.instant().plus(KEEP_FOR));
        return toResponse(repository.save(draft));
    }

    /** V113 (FR-113-03): Keep it starts the 90 days again, without a change to the draft. */
    @Transactional
    public PlanDraftResponse keep(Long dreamId) {
        Dream dream = lookup.dream(dreamId);
        Instant now = personClock.instant();
        repository.keepUntil(lookup.userId(), dream.getId(), now, now.plus(KEEP_FOR));
        return get(dreamId).orElseThrow(() -> new ResourceNotFoundException("There is no plan draft for this dream."));
    }

    /**
     * V113 (FR-113-07): Undo after Discard draft. The content comes back from the
     * page that discarded it, and the AI requests it had used count again, on top
     * of any made since, up to the session's limit.
     */
    @Transactional
    public PlanDraftResponse restore(Long dreamId, PlanDraftRestoreRequest request) {
        PlanDraftResponse saved = save(dreamId, request.draft());
        PlanBuilderDraft draft = repository.findByUser_IdAndDream_Id(lookup.userId(), dreamId).orElseThrow();
        int more = Math.min(request.aiRequestsUsed(), Math.max(0, sessionGuard.limit() - draft.getAiRequests()));
        if (more == 0) {
            return saved;
        }
        repository.addUsedRequests(draft.getId(), more);
        return get(dreamId).orElseThrow();
    }

    @Transactional
    public void discard(Long dreamId) {
        Dream dream = lookup.dream(dreamId);
        repository.findByUser_IdAndDream_Id(lookup.userId(), dream.getId()).ifPresent(repository::delete);
    }

    /**
     * PB-FR-31: every new goal, step and task in the draft, saved through the
     * same services (and so the same ownership checks) as the normal create
     * endpoints, after the same field rules. If anything fails, nothing is
     * saved and the draft stays. On success the draft is removed.
     *
     * V31 (DC-FR-56, D-31-3): the rules R-01 to R-08 run again here, on the
     * server, and any MUST fail stops the save. V76 (FR-76-50, D-76-8): so
     * does a SHOULD item the participant has not chosen to keep.
     */
    @Transactional
    public PlanAddResult add(Long dreamId, PlanSaveRequest.Consent consent) {
        Dream dream = openDream(dreamId);
        PlanBuilderDraft draft = repository.findByUser_IdAndDream_Id(lookup.userId(), dream.getId())
                .filter(found -> found.getExpiresAt().isAfter(personClock.instant()))
                .orElseThrow(() -> new ResourceNotFoundException("There is no plan draft for this dream."));
        PlanDraftContent content = read(draft.getContent());
        List<DraftGoal> goals = Optional.ofNullable(content.goals()).orElse(List.of());
        if (countNew(content) == 0) {
            throw new BusinessRuleException("Your draft has nothing new to add yet.");
        }
        PlanRuleService.Report report = ruleService.evaluate(lookup.currentUser(), dream, content, java.time.LocalDate.now(personClock));
        requireNoMustFails(report);
        requireConsent(report, consent);

        List<Long> goalIds = new ArrayList<>();
        List<Long> stepIds = new ArrayList<>();
        List<Long> taskIds = new ArrayList<>();
        List<Long> complexStepIds = new ArrayList<>();
        Map<Long, int[]> outcomes = new LinkedHashMap<>();
        PlanGapService.Added added = new PlanGapService.Added(dream.getId(), outcomes);
        // PB-FR-23 to PB-FR-25: where each draft goal and step ended up, for helpers and risks.
        Map<String, Long> goalByKey = new java.util.HashMap<>();
        Map<String, Long[]> stepByKey = new java.util.HashMap<>();
        for (DraftGoal draftGoal : goals) {
            Long goalId;
            if (draftGoal.existingId() != null) {
                Goal existing = lookup.goal(draftGoal.existingId());
                if (!existing.getDream().getId().equals(dream.getId()) || existing.isArchived()) {
                    throw new BusinessRuleException("A goal in your draft is no longer part of this dream. Remove it and try again.");
                }
                goalId = existing.getId();
            } else {
                GoalRequest request = new GoalRequest(dream.getId(), trim(draftGoal.title()), trim(draftGoal.description()),
                        trim(draftGoal.successCriteria()), priority(draftGoal.priority()), null, draftGoal.targetDate(),
                        WorkStatus.NOT_STARTED, draftGoal.moonshot(), null, dream.getScheduleMode());
                check(request, "Goal", draftGoal.title());
                goalId = goalService.createGoal(request).id();
                goalIds.add(goalId);
                count(outcomes, draftGoal.requestId(), draftGoal.edited());
            }
            if (draftGoal.key() != null) {
                goalByKey.put(draftGoal.key(), goalId);
            }
            int sequence = stepRepository.findByGoal_IdAndUser_IdAndArchivedFalse(goalId, lookup.userId()).size();
            // PB-FR-12: draft keys of this goal's steps, to resolve "starts after".
            Map<String, Long> savedByKey = new java.util.HashMap<>();
            // V76 (FR-76-03): any other step of the goal can be waited for, so the links are made after all steps are saved.
            Map<Long, String> waits = new LinkedHashMap<>();
            for (DraftStep draftStep : Optional.ofNullable(draftGoal.steps()).orElse(List.of())) {
                Long stepId;
                if (draftStep.existingId() != null) {
                    VisionStep existing = lookup.step(draftStep.existingId());
                    if (!existing.getGoal().getId().equals(goalId) || existing.isArchived()) {
                        throw new BusinessRuleException("A step in your draft is no longer under its goal. Remove it and try again.");
                    }
                    stepId = existing.getId();
                    // V76 (D-76-5): the one change to a saved step, and only when it gets tasks.
                    if (draftStep.makeComplex() && !existing.isComplex() && !Optional.ofNullable(draftStep.tasks()).orElse(List.of()).isEmpty()) {
                        stepService.setComplex(stepId, true);
                        complexStepIds.add(stepId);
                    }
                } else {
                    sequence++;
                    List<DraftGap> gaps = draftStep.acceptedGaps();
                    // V76 (FR-76-12): the first gap is the step's own gap, so existing step views keep working.
                    String needs = gaps.isEmpty() ? trim(draftStep.resources()) : trim(gaps.get(0).note());
                    String gapKind = gaps.isEmpty() ? blankToNull(draftStep.gapKind())
                            : Optional.ofNullable(gaps.get(0).kind()).map(Enum::name).orElse(null);
                    VisionStepRequest request = new VisionStepRequest(goalId, trim(draftStep.title()), trim(draftStep.description()),
                            trim(draftStep.owner()), sequence, draftStep.complex(), priority(draftStep.priority()),
                            draftStep.targetDate(), WorkStatus.NOT_STARTED, needs,
                            draftStep.estimatedHours(), null, gapKind);
                    check(request, "Step", draftStep.title());
                    stepId = stepService.createStep(request).id();
                    stepIds.add(stepId);
                    if (draftStep.estimatedCost() != null) {
                        moneyService.saveEstimate(stepId, draftStep.estimatedCost());
                    }
                    count(outcomes, draftStep.requestId(), draftStep.edited());
                    if (blankToNull(draftStep.startsAfterKey()) != null) {
                        waits.put(stepId, draftStep.startsAfterKey());
                    }
                }
                gapService.add(added, draftStep, goalId, stepId);
                if (draftStep.key() != null) {
                    savedByKey.put(draftStep.key(), stepId);
                    stepByKey.put(draftStep.key(), new Long[] {goalId, stepId});
                }
                for (DraftTask draftTask : Optional.ofNullable(draftStep.tasks()).orElse(List.of())) {
                    // V31 DC-FR-37, DC-FR-38: the status chosen in the draft, and the reason when it is Blocked.
                    WorkStatus taskStatus = draftTask.statusOrDefault();
                    TaskItemRequest request = new TaskItemRequest(stepId, trim(draftTask.title()), null, trim(draftTask.owner()),
                            priority(draftTask.priority()), null, null, draftTask.dueDate(), taskStatus,
                            taskStatus == WorkStatus.COMPLETED ? BigDecimal.valueOf(100) : BigDecimal.ZERO,
                            draftTask.estimatedHours(), null, trim(draftTask.reasonIfBlocked()), null, null);
                    check(request, "Task", draftTask.title());
                    Long taskId = taskService.createTask(request).id();
                    taskIds.add(taskId);
                    gapService.add(added, draftTask, goalId, stepId, taskId);
                    count(outcomes, draftTask.requestId(), draftTask.edited());
                }
            }
            waits.forEach((stepId, key) -> {
                Long after = PlanRuleService.savedStepId(key).orElseGet(() -> savedByKey.get(key));
                if (after != null) {
                    stepService.setStartsAfter(stepId, after);
                }
            });
        }
        // V58 (FR-58-11): the goal order chosen in the draft is kept in the plan.
        goalService.placeNewGoalsLast(dream.getId(), goalIds);
        // PB-FR-23: helpers become links to the participant's partners, or new To Contact partners.
        List<Long> partnerIds = added.partnerIds();
        List<Long> linkedPartnerIds = new ArrayList<>();
        List<PlanUndoService.PartnerLink> partnerLinks = new ArrayList<>();
        Map<String, Long> partnerByHelperKey = new java.util.HashMap<>();
        for (DraftHelper helper : Optional.ofNullable(content.helpers()).orElse(List.of())) {
            Long goalId = goalFor(helper.linkKey(), goalByKey, stepByKey);
            Long stepId = stepFor(helper.linkKey(), stepByKey);
            Long partnerId;
            if (helper.partnerId() != null) {
                partnerId = helper.partnerId();
                partnerLinks.add(undoLast.freeLinks(partnerId, goalId, stepId));
                if (partnerService.linkToPlanIfFree(partnerId, goalId, stepId)) {
                    linkedPartnerIds.add(partnerId);
                }
            } else {
                String name = trim(helper.name()) == null || trim(helper.name()).isEmpty() ? trim(helper.role()) : trim(helper.name());
                PartnerRequest request = new PartnerRequest(name, trim(helper.role()), null, null, null, null,
                        helper.supportType() == null ? PartnerSupportType.OTHER : helper.supportType(), null, null, dream.getId(),
                        goalId, stepId, null, PartnerStatus.TO_CONTACT, null, null, null, null, null, null, null, null, null, null, null);
                check(request, "Helper", helper.role());
                partnerId = partnerService.createPartner(request).id();
                partnerIds.add(partnerId);
                count(outcomes, helper.requestId(), helper.edited());
            }
            if (helper.key() != null) {
                partnerByHelperKey.put(helper.key(), partnerId);
            }
        }
        // PB-FR-24, PB-FR-25: risks become Open obstacles, with the helper who could fix them.
        List<Long> obstacleIds = added.obstacleIds();
        for (DraftRisk risk : Optional.ofNullable(content.risks()).orElse(List.of())) {
            // V17 BL-FR-37: a risk sits on a step of the plan, or on a new step made for it.
            Long riskStepId = risk.linkKey() != null && risk.linkKey().startsWith(NEW_STEP_FOR_RISK)
                    ? newStepForRisk(risk, goalByKey.get(risk.linkKey().substring(NEW_STEP_FOR_RISK.length())), dream, stepIds)
                    : stepFor(risk.linkKey(), stepByKey);
            ObstacleRequest request = new ObstacleRequest(null, null,
                    riskStepId, null, trim(risk.title()), trim(risk.description()),
                    risk.obstacleType() == null ? ObstacleType.OTHER : risk.obstacleType(),
                    risk.severity() == null ? Severity.MEDIUM : risk.severity(), null, trim(risk.solution()), null, null, null,
                    null, null, null, null, null, null, null, null, null, null, null, null, null, null,
                    gapService.linksForPartner(added, partnerByHelperKey.get(risk.helperKey()), risk.obstacleType()), ObstacleStatus.OPEN);
            check(request, "Risk", risk.title());
            obstacleIds.add(obstacleService.createObstacle(request).id());
            count(outcomes, risk.requestId(), risk.edited());
        }
        // V31 v1 step 3 (DC-FR-48, DC-FR-57): the review rhythm chosen on the Schedule stage is saved with the plan.
        ReviewRhythm rhythmBefore = rhythms.get(dream.getId()).orElse(null);
        if (content.reviewRhythm() != null) {
            rhythms.save(dream.getId(), content.reviewRhythm());
        }
        feedback.recordDraftOutcomes(outcomes);
        accuracy.recordSave(lookup.userId(), dream.getId(), draft.getSessionKey(), report, report.shouldRules());
        PlanAddResult result = new PlanAddResult(goalIds, stepIds, taskIds, partnerIds, obstacleIds, linkedPartnerIds,
                added.helperIds(), complexStepIds);
        PlanBuilderFinishedPlan finished = recordFinishedPlan(draft);
        repository.delete(draft);
        undoLast.remember(finished, result, partnerLinks, content.reviewRhythm() != null, rhythmBefore, content.coachCreated());
        return result;
    }

    /**
     * PB-FR-36: the AI requests this session made and their exact cost, from
     * the usage-log rows that carry its key. The key stays on the finished
     * plan, so the admin metrics can split them by feature.
     */
    private PlanBuilderFinishedPlan recordFinishedPlan(PlanBuilderDraft draft) {
        String key = draft.getSessionKey();
        Object[] totals = key == null ? new Object[] {0L, BigDecimal.ZERO} : usageLogRepository.sessionTotals(key).get(0);
        return finishedPlans.save(PlanBuilderFinishedPlan.builder()
                .userId(draft.getUser().getId())
                .dreamId(draft.getDream().getId())
                .sessionKey(key)
                .aiRequests(((Number) totals[0]).intValue())
                .aiCostUsd(totals[1] instanceof BigDecimal cost ? cost : BigDecimal.valueOf(((Number) totals[1]).doubleValue()))
                .finishedAt(personClock.instant())
                .build());
    }

    @Nullable
    private static Long goalFor(String key, Map<String, Long> goalByKey, Map<String, Long[]> stepByKey) {
        if (key == null) {
            return null;
        }
        Long[] step = stepByKey.get(key);
        return step != null ? step[0] : goalByKey.get(key);
    }

    /**
     * V31 DC-FR-56: nothing is saved while any rule has a MUST fail. The
     * message names the first one and how many more there are; the guide's
     * check shows them all.
     */
    private static void requireNoMustFails(PlanRuleService.Report report) {
        long count = report.mustFails();
        var first = report.firstMust();
        if (count == 0 || first == null) {
            return;
        }
        String item = first.itemTitle() == null ? "" : "\"" + first.itemTitle() + "\": ";
        String more = count > 1 ? " (and " + (count - 1) + " more)" : "";
        throw new BusinessRuleException("Fix this before saving: " + item + first.problem() + more);
    }

    /** V76 (FR-76-50): each SHOULD item needs the participant's own choice to keep it; the message names the first. */
    private static void requireConsent(PlanRuleService.Report report, PlanSaveRequest.Consent consent) {
        var open = report.notAccepted(consent);
        if (open.isEmpty()) {
            return;
        }
        var first = open.get(0);
        String item = first.itemTitle() == null ? "" : "\"" + first.itemTitle() + "\": ";
        String more = open.size() > 1 ? " (and " + (open.size() - 1) + " more)" : "";
        throw new BusinessRuleException("Fix or keep this before adding: " + item + first.problem() + more);
    }

    /**
     * V17 BL-FR-37: "A new step for this risk" makes a step under the chosen
     * goal, dated by the goal (or the dream), last in the goal's order.
     */
    private Long newStepForRisk(DraftRisk risk, Long goalId, Dream dream, List<Long> stepIds) {
        Goal goal = lookup.goal(goalId);
        java.time.LocalDate date = goal.getTargetDate() != null ? goal.getTargetDate()
                : dream.getTargetDate() != null ? dream.getTargetDate() : java.time.LocalDate.now(personClock).plusWeeks(2);
        int sequence = stepRepository.findByGoal_IdAndUser_IdAndArchivedFalse(goalId, lookup.userId()).size() + 1;
        String title = "Deal with: " + trim(risk.title());
        VisionStepRequest request = new VisionStepRequest(goalId, title.length() > 220 ? title.substring(0, 220) : title,
                trim(risk.solution()), "Me", sequence, false, com.visionmapping.entity.enums.Priority.HIGH, date,
                WorkStatus.NOT_STARTED, null, null, null);
        check(request, "Step", title);
        Long stepId = stepService.createStep(request).id();
        stepIds.add(stepId);
        return stepId;
    }

    private static Long stepFor(String key, Map<String, Long[]> stepByKey) {
        Long[] step = key == null ? null : stepByKey.get(key);
        return step == null ? null : step[1];
    }

    /** PB-NFR-09: drafts last 90 days after their last change (V113, FR-113-01). */
    @Scheduled(cron = "${app.plan-builder.draft-cleanup-cron:0 15 4 * * *}")
    @Transactional
    public void deleteExpired() {
        int deleted = repository.deleteExpired(personClock.instant());
        if (deleted > 0) {
            log.info("Deleted {} expired plan builder drafts", deleted);
        }
    }

    /** Everything Add would save or link: new goals, steps and tasks, helpers and risks. */
    static int countNew(PlanDraftContent content) {
        return countNew(Optional.ofNullable(content.goals()).orElse(List.of()))
                + Optional.ofNullable(content.helpers()).map(List::size).orElse(0)
                + Optional.ofNullable(content.risks()).map(List::size).orElse(0);
    }

    /** New goals, steps, tasks and gaps in a draft. */
    static int countNew(List<DraftGoal> goals) {
        int count = 0;
        for (DraftGoal goal : goals) {
            count += goal.existingId() == null ? 1 : 0;
            for (DraftStep step : Optional.ofNullable(goal.steps()).orElse(List.of())) {
                count += step.existingId() == null ? 1 : 0;
                count += Optional.ofNullable(step.tasks()).map(List::size).orElse(0);
                // V76: a gap can also be recorded on a step already in the plan.
                count += step.acceptedGaps().size();
            }
        }
        return count;
    }

    private Dream openDream(Long dreamId) {
        Dream dream = lookup.dream(dreamId);
        if (dream.isArchived()) {
            throw new BusinessRuleException("This dream is archived. Restore it to build its plan.");
        }
        return dream;
    }

    /** The same field rules as the normal create endpoints, named in plain words. */
    private <T> void check(T request, String kind, String title) {
        Set<ConstraintViolation<T>> violations = validator.validate(request);
        if (violations.isEmpty()) {
            return;
        }
        String name = title == null || title.isBlank() ? "without a title" : "\"" + title.trim() + "\"";
        List<String> needs = violations.stream().map(violation -> need(violation.getPropertyPath().toString()))
                .filter(Objects::nonNull).distinct().sorted().toList();
        throw new BusinessRuleException(kind + " " + name + " needs " + (needs.isEmpty() ? "a fix" : String.join(" and ", needs)) + ".");
    }

    private static String need(String field) {
        return switch (field) {
            case "title" -> "a title";
            case "owner" -> "an owner";
            case "targetDate", "dueDate" -> "a date";
            case "estimatedHours" -> "a valid number of hours";
            default -> "a valid " + field;
        };
    }

    static void count(Map<Long, int[]> outcomes, Long requestId, boolean edited) {
        if (requestId != null) {
            outcomes.computeIfAbsent(requestId, id -> new int[2])[edited ? 1 : 0]++;
        }
    }

    private PlanDraftResponse toResponse(PlanBuilderDraft draft) {
        // V53 (FR-53-01): a draft saved before V53 opens at the stage that now holds its content.
        return new PlanDraftResponse(draft.getDream().getId(), PlanStages.current(draft.getStage()), read(draft.getContent()),
                draft.getUpdatedAt() == null ? personClock.instant() : draft.getUpdatedAt(), draft.getExpiresAt(),
                draft.getAiRequests(), sessionGuard.limit());
    }

    private String write(PlanDraftContent content) {
        try {
            return objectMapper.writeValueAsString(content);
        } catch (JacksonException exception) {
            throw new IllegalStateException("Could not store the plan draft", exception);
        }
    }

    private PlanDraftContent read(String json) {
        try {
            return objectMapper.readValue(json, PlanDraftContent.class);
        } catch (JacksonException exception) {
            throw new IllegalStateException("A stored plan draft could not be read", exception);
        }
    }

    private static Priority priority(Priority value) {
        return value == null ? Priority.MEDIUM : value;
    }

    private static String trim(String value) {
        return value == null ? null : value.trim();
    }

    @Nullable
    private static String blankToNull(@Nullable String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
