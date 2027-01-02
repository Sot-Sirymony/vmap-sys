package com.visionmapping.service;

import static com.visionmapping.service.support.ServiceSupport.nextCode;

import com.visionmapping.dto.request.StreamlineRequests;
import com.visionmapping.dto.response.StreamlineResponses;
import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.Goal;
import com.visionmapping.entity.StreamlineItem;
import com.visionmapping.entity.StreamlineReview;
import com.visionmapping.entity.TaskItem;
import com.visionmapping.entity.TaskRepeatRule;
import com.visionmapping.entity.VisionStep;
import com.visionmapping.entity.enums.AutomationChoice;
import com.visionmapping.entity.enums.RequirementSource;
import com.visionmapping.entity.enums.SpeedLever;
import com.visionmapping.entity.enums.StreamlineDecision;
import com.visionmapping.entity.enums.StreamlineStageState;
import com.visionmapping.entity.enums.StreamlineStatus;
import com.visionmapping.entity.enums.StreamlineVerdict;
import com.visionmapping.entity.enums.WorkStatus;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.exception.ResourceNotFoundException;
import com.visionmapping.exception.StageIncompleteException;
import com.visionmapping.exception.StreamlineOpenException;
import com.visionmapping.repository.StreamlineItemRepository;
import com.visionmapping.repository.StreamlineReviewRepository;
import com.visionmapping.repository.TaskItemRepository;
import com.visionmapping.repository.TaskRepeatRuleRepository;
import com.visionmapping.repository.VisionStepRepository;
import com.visionmapping.security.audit.SecurityEventService;
import com.visionmapping.security.audit.SecurityEventType;
import com.visionmapping.security.audit.SecurityOutcome;
import com.visionmapping.service.support.CycleTimeCalculator;
import com.visionmapping.service.support.EntityLookup;
import com.visionmapping.service.support.ObstacleAnchorSync;
import com.visionmapping.service.support.ProgressCalculator;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.function.Predicate;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * V27 (BRD 27): the Streamline review — question, delete, simplify, speed up,
 * automate, in that order (D-27-3). A review covers a goal's steps and their
 * tasks, or one step's tasks (D-27-2). "Delete" archives at once and can be
 * undone (D-27-4, Q-27-3); a restore is counted as "added back" (D-27-5).
 * Everything is scoped to the signed-in user (BR-27-1).
 */
@Service
@Transactional
@RequiredArgsConstructor
public class StreamlineReviewService {

    static final String TARGET = "Streamline review";
    /** D-27-4: a restore counts as added back for this long after the item was cut. */
    static final Duration ADD_BACK_WINDOW = Duration.ofDays(90);
    /** V30: goal and step lines the AI reads when picking what to streamline. */
    static final int PICK_LINES = 40;

    private final EntityLookup lookup;
    private final StreamlineReviewRepository reviews;
    private final StreamlineItemRepository items;
    private final VisionStepRepository stepRepository;
    private final TaskItemRepository taskRepository;
    private final TaskRepeatRuleRepository repeatRules;
    private final VisionStepService stepService;
    private final TaskItemService taskService;
    private final TaskRepeatRuleService repeatService;
    private final ProgressCalculator progress;
    private final ObstacleAnchorSync obstacleAnchorSync;
    private final CycleTimeCalculator cycleTime;
    private final Clock personClock;
    private final com.visionmapping.repository.StreamlineSuggestionSetRepository suggestionSets;
    private final com.visionmapping.repository.StreamlineCandidateDismissalRepository dismissals;
    private final com.visionmapping.repository.StreamlineReviewResultRepository results;
    private final StreamlineGroundViews groundViews;
    private final StreamlineSizeCheck sizeCheck;
    private SecurityEventService securityEvents;

    @Autowired(required = false)
    public void setSecurityEvents(SecurityEventService securityEvents) {
        this.securityEvents = securityEvents;
    }

    // ---------- Start, read, list ----------

    /** SR-FR-01 / BR-27-2: one open review per goal or step. The scope is captured now. */
    public StreamlineResponses.Review start(StreamlineRequests.Start request) {
        if ((request.goalId() == null) == (request.stepId() == null)) {
            throw new BusinessRuleException(ONE_ANCHOR);
        }
        AppUser user = lookup.currentUser();
        Goal goal = request.goalId() == null ? null : lookup.goal(request.goalId());
        VisionStep step = request.stepId() == null ? null : lookup.step(request.stepId());
        if ((goal != null && goal.isArchived()) || (step != null && step.isArchived())) {
            throw new BusinessRuleException(RESTORE_FIRST);
        }
        // V46 (FR-46-03): the refusal names the open review, so the page can continue it.
        Optional<StreamlineReview> open = openReview(goal, step, user.getId());
        if (open.isPresent()) {
            throw new StreamlineOpenException("This already has an open Streamline review. Continue it, or stop it first.",
                    open.get().getId());
        }
        Scope scope = scope(goal, step, user.getId());
        List<VisionStep> steps = scope.steps();
        List<TaskItem> tasks = scope.tasks();
        if (steps.isEmpty() && tasks.isEmpty()) {
            throw new BusinessRuleException(nothingToReview(goal));
        }
        Instant now = Instant.now(personClock);
        StreamlineReview review = reviews.save(StreamlineReview.builder()
                .code(nextCode("SR", lookup.codesForNewRecord(user.getId(), reviews::findCodesByUserId)))
                .user(user)
                .goal(goal)
                .step(step)
                .status(StreamlineStatus.OPEN)
                .currentStage(1)
                .stage1State(StreamlineStageState.PENDING)
                .stage2State(StreamlineStageState.PENDING)
                .stage3State(StreamlineStageState.PENDING)
                .stage4State(StreamlineStageState.PENDING)
                .stage5State(StreamlineStageState.PENDING)
                .baselineSteps(steps.size())
                .baselineTasks(tasks.size())
                .baselineHours(hours(steps, tasks))
                .startedAt(now)
                // V45 (FR-45-01): where it was started from; the rule only for a rule card.
                .origin(request.origin() == null ? com.visionmapping.entity.enums.StreamlineOrigin.OTHER : request.origin())
                .originRule(request.origin() == com.visionmapping.entity.enums.StreamlineOrigin.RULE ? request.originRule() : null)
                // V82 (FR-82-08): Boil it down first when asked; otherwise skipped with a ready-made reason, as before V82.
                .groundState(Boolean.TRUE.equals(request.boilItDown()) ? StreamlineStageState.PENDING : StreamlineStageState.NOT_NEEDED)
                .groundReason(Boolean.TRUE.equals(request.boilItDown()) ? null : SMALL_PROBLEM)
                .build());
        for (VisionStep scopeStep : steps) {
            items.save(StreamlineItem.builder().review(review).step(scopeStep).build());
        }
        for (TaskItem task : tasks) {
            items.save(StreamlineItem.builder().review(review).task(task).build());
        }
        return view(review);
    }

    /** V82 (FR-82-08, FR-82-11): the reason kept when a review goes straight to Question. */
    public static final String SMALL_PROBLEM = "Small problem: went straight to Question.";
    static final String ONE_ANCHOR = "Choose a goal or a step to streamline (one, not both).";
    static final String RESTORE_FIRST = "Restore it before streamlining it.";
    /** Q-46-2: seconds per item in stage 1, and minutes for each later stage. */
    static final int SECONDS_PER_ITEM = 20;
    static final int MINUTES_PER_LATER_STAGE = 2;

    private record Scope(List<VisionStep> steps, List<TaskItem> tasks) {
        private Scope {
            steps = com.visionmapping.util.Copies.list(steps);
            tasks = com.visionmapping.util.Copies.list(tasks);
        }
    }

    /** D-27-2: a goal's steps and their tasks, or one step's tasks, in page order. Archived ones are left out. */
    private Scope scope(@Nullable Goal goal, @Nullable VisionStep step, Long userId) {
        List<VisionStep> steps = goal != null
                ? stepRepository.findByGoal_IdAndUser_IdAndArchivedFalse(goal.getId(), userId).stream()
                        .sorted(Comparator.comparing(VisionStep::getSequenceNumber, Comparator.nullsLast(Comparator.naturalOrder()))
                                .thenComparing(VisionStep::getId))
                        .toList()
                : List.of();
        List<TaskItem> tasks = new ArrayList<>();
        for (VisionStep scopeStep : goal != null ? steps : List.of(step)) {
            tasks.addAll(taskRepository.findByStep_IdAndUser_IdAndArchivedFalse(scopeStep.getId(), userId).stream()
                    .sorted(Comparator.comparing(TaskItem::getSortOrder, Comparator.nullsLast(Comparator.naturalOrder()))
                            .thenComparing(TaskItem::getId))
                    .toList());
        }
        return new Scope(steps, tasks);
    }

    private Optional<StreamlineReview> openReview(@Nullable Goal goal, @Nullable VisionStep step, Long userId) {
        return goal != null
                ? reviews.findFirstByGoal_IdAndUser_IdAndStatus(goal.getId(), userId, StreamlineStatus.OPEN)
                : reviews.findFirstByStep_IdAndUser_IdAndStatus(step.getId(), userId, StreamlineStatus.OPEN);
    }

    private static String nothingToReview(@Nullable Goal goal) {
        return goal != null ? "This goal has no open steps to streamline yet." : "This step has no open tasks to streamline yet.";
    }

    /**
     * V46 (FR-46-02, FR-46-03): what a review would cover, before anything is
     * created. Says so when a review is already open. Another user's goal or
     * step answers 404 (NFR-46-05).
     */
    @Transactional(readOnly = true)
    public StreamlineResponses.Preview preview(@Nullable Long goalId, @Nullable Long stepId) {
        if ((goalId == null) == (stepId == null)) {
            throw new BusinessRuleException(ONE_ANCHOR);
        }
        Long userId = lookup.userId();
        Goal goal = goalId == null ? null : lookup.goal(goalId);
        VisionStep step = stepId == null ? null : lookup.step(stepId);
        String type = goal != null ? "GOAL" : "STEP";
        Long anchorId = goal != null ? goal.getId() : step.getId();
        String code = goal != null ? goal.getCode() : step.getCode();
        String title = goal != null ? goal.getTitle() : step.getTitle();
        Long openId = openReview(goal, step, userId).map(StreamlineReview::getId).orElse(null);
        if ((goal != null && goal.isArchived()) || (step != null && step.isArchived())) {
            return new StreamlineResponses.Preview(type, anchorId, code, title, 0, 0, BigDecimal.ZERO.setScale(2), 0, openId, false,
                    RESTORE_FIRST);
        }
        Scope scope = scope(goal, step, userId);
        int count = scope.steps().size() + scope.tasks().size();
        boolean empty = count == 0;
        StreamlineSizeCheck.Size size = sizeCheck.size(goal, step, scope.steps(), scope.tasks());
        return new StreamlineResponses.Preview(type, anchorId, code, title, scope.steps().size(), scope.tasks().size(),
                hours(scope.steps(), scope.tasks()), empty ? 0 : minutes(count), openId, !empty && openId == null,
                empty ? nothingToReview(goal) : null, size.sizes(), size.reasons());
    }

    /**
     * Q-46-2: about 20 seconds per item in stage 1 and 2 minutes for each later
     * stage, rounded to the nearest 5 minutes (at least 5). A rough guide only.
     */
    static int minutes(int items) {
        double raw = items * SECONDS_PER_ITEM / 60.0 + MINUTES_PER_LATER_STAGE * (StreamlineReview.STAGES - 1);
        return Math.max(5, (int) Math.round(raw / 5) * 5);
    }

    public StreamlineResponses.Review get(Long id) {
        return view(own(id));
    }

    @Transactional(readOnly = true)
    public List<StreamlineResponses.ListItem> list() {
        return listFor(lookup.userId());
    }

    /** D-27-10: the same list for a coach, read-only (the caller checks the coach's access). */
    @Transactional(readOnly = true)
    public List<StreamlineResponses.ListItem> listFor(Long userId) {
        // V46 (FR-46-04): a cancelled review leaves the lists.
        return reviews.findByUser_IdOrderByStartedAtDescIdDesc(userId).stream()
                .filter(review -> review.getStatus() != StreamlineStatus.CANCELLED)
                .map(this::listItem).toList();
    }

    /** D-27-10: one review for a coach, read-only. */
    @Transactional(readOnly = true)
    public StreamlineResponses.Review viewFor(Long userId, Long reviewId) {
        StreamlineReview review = reviews.findByIdAndUser_Id(reviewId, userId)
                .orElseThrow(() -> new ResourceNotFoundException(TARGET + " not found: " + reviewId));
        return build(review, items.findByReview_IdOrderByIdAsc(review.getId()));
    }

    // ---------- Stage 1: question ----------

    /** Records decisions on one item; each group of fields opens with its stage. */
    public StreamlineResponses.Review updateItem(Long reviewId, Long itemId, StreamlineRequests.UpdateItem request) {
        StreamlineReview review = own(reviewId);
        StreamlineItem item = item(review, itemId);
        boolean question = request.requirementOwner() != null || request.requirementSource() != null
                || request.partnerId() != null || request.whyNeeded() != null || request.verdict() != null
                || request.ownerUnnamed() != null;
        if (question) {
            review.requireUnlocked(1);
            item.setFromGround(false);
            applyQuestion(item, request.requirementOwner(), request.requirementSource(), request.whyNeeded(), request.verdict(),
                    request.ownerUnnamed(), selfName(review));
            if (request.partnerId() != null) {
                item.setPartner(lookup.partner(request.partnerId()));
            }
        }
        if (request.keep() != null || request.keepReason() != null) {
            review.requireUnlocked(2);
            if (item.getArchivedAt() != null && item.getRestoredAt() == null) {
                throw new BusinessRuleException("Restore this item first to keep it.");
            }
            if (Boolean.TRUE.equals(request.keep())) {
                item.setDecision(StreamlineDecision.KEEP);
            }
            if (request.keepReason() != null) {
                item.setKeepReason(blankToNull(request.keepReason()));
            }
        }
        if (request.speedLevers() != null) {
            review.requireUnlocked(4);
            item.setSpeedLevers(request.speedLevers().stream().distinct().map(Enum::name).collect(Collectors.joining(",")));
        }
        if (request.automation() != null || request.delegatePartnerId() != null) {
            review.requireUnlocked(5);
            if (request.automation() == AutomationChoice.REPEAT) {
                throw new BusinessRuleException("Use \"Make it repeat\" to choose how often the task comes back.");
            }
            if (request.automation() != null) {
                item.setAutomation(request.automation());
            }
            item.setDelegatePartner(request.delegatePartnerId() == null ? null : lookup.partner(request.delegatePartnerId()));
        }
        if (request.automation() != null || request.remindCadence() != null || request.remindDay() != null) {
            review.requireUnlocked(5);
            applyRemind(item, request.remindCadence(), request.remindDay());
        }
        return view(review);
    }

    /**
     * V32 (D-32-9): a REMIND item keeps how often it reminds. Without a choice it
     * reminds weekly on Monday until the user picks another day; any other
     * automation choice clears it.
     */
    private static void applyRemind(StreamlineItem item, com.visionmapping.entity.enums.@Nullable RepeatCadence cadence,
                                    @Nullable Integer day) {
        if (item.getAutomation() != AutomationChoice.REMIND) {
            if (cadence != null || day != null) {
                throw new BusinessRuleException("Choose \"Remind me\" before choosing how often.");
            }
            item.setRemindCadence(null);
            item.setRemindDay(null);
            return;
        }
        com.visionmapping.entity.enums.RepeatCadence chosen = cadence != null ? cadence
                : item.getRemindCadence() != null ? item.getRemindCadence() : com.visionmapping.entity.enums.RepeatCadence.WEEKLY;
        Integer chosenDay = day != null ? day : chosen == item.getRemindCadence() ? item.getRemindDay() : null;
        switch (chosen) {
            case DAILY -> chosenDay = null;
            case WEEKLY -> {
                chosenDay = chosenDay == null ? 1 : chosenDay;
                if (chosenDay > 7) {
                    throw new BusinessRuleException("Choose a weekday from Monday (1) to Sunday (7).");
                }
            }
            case MONTHLY -> chosenDay = chosenDay == null ? 1 : chosenDay;
        }
        item.setRemindCadence(chosen);
        item.setRemindDay(chosenDay);
    }

    /** SR-FR-03 (Q-27-2): the same stage 1 answers for several items at once; each can still be changed afterwards. */
    public StreamlineResponses.Review bulkQuestion(Long reviewId, StreamlineRequests.BulkQuestion request) {
        StreamlineReview review = own(reviewId);
        review.requireUnlocked(1);
        Map<Long, StreamlineItem> byId = items.findByReview_IdOrderByIdAsc(review.getId()).stream()
                .collect(Collectors.toMap(StreamlineItem::getId, item -> item));
        for (Long id : new LinkedHashSet<>(request.itemIds())) {
            StreamlineItem item = byId.get(id);
            if (item == null) {
                throw new ResourceNotFoundException("Item not found in this review: " + id);
            }
            item.setFromGround(false);
            applyQuestion(item, request.requirementOwner(), request.requirementSource(), request.whyNeeded(), request.verdict(),
                    request.ownerUnnamed(), selfName(review));
        }
        return view(review);
    }

    /** V46 (FR-46-08, Q-46-6): the owner saved for "Myself" is the user's full name, so exports and coaches read clearly. */
    private static String selfName(StreamlineReview review) {
        String name = review.getUser().getFullName();
        return name == null || name.isBlank() ? "Me" : name.strip();
    }

    private static void applyQuestion(StreamlineItem item, @Nullable String owner, @Nullable RequirementSource source,
                                      @Nullable String why, @Nullable StreamlineVerdict verdict, @Nullable Boolean ownerUnnamed,
                                      String selfName) {
        RequirementSource before = item.getRequirementSource();
        if (owner != null) {
            item.setRequirementOwner(blankToNull(owner));
            // V45 (FR-45-08): typing a name clears "Unnamed" unless the same request says it is a role.
            if (ownerUnnamed == null) {
                item.setOwnerUnnamed(false);
            }
        }
        if (ownerUnnamed != null) {
            item.setOwnerUnnamed(ownerUnnamed);
        }
        if (source != null) {
            item.setRequirementSource(source);
            if (source != RequirementSource.PARTNER) {
                item.setPartner(null);
            }
            // V46 (FR-46-08): Myself fills the owner, so nothing has to be typed; a name typed in the same request wins.
            if (owner == null && source == RequirementSource.SELF) {
                item.setRequirementOwner(selfName);
            } else if (owner == null && before == RequirementSource.SELF && selfName.equals(item.getRequirementOwner())) {
                item.setRequirementOwner(null);
            }
        }
        // V45 (BR-45-03): "Me" and "Not sure" need no named person, so they are never Unnamed.
        if (!needsNamedOwner(item.getRequirementSource())) {
            item.setOwnerUnnamed(false);
        }
        if (why != null) {
            item.setWhyNeeded(blankToNull(why));
        }
        if (verdict != null) {
            item.setVerdict(verdict);
        }
    }

    // ---------- Stage 2: delete, keep, merge ----------

    /** D-27-4, Q-27-3: archives at once (BR-12). Deleting a step archives its tasks too (BR-27-5). */
    public StreamlineResponses.Review deleteItem(Long reviewId, Long itemId, StreamlineRequests.Delete request) {
        StreamlineReview review = own(reviewId);
        review.requireUnlocked(2);
        StreamlineItem item = item(review, itemId);
        requireActive(item);
        List<StreamlineItem> all = items.findByReview_IdOrderByIdAsc(review.getId());
        requireNotEmptied(review, all, item, request != null && request.confirmEmpty());
        archive(review, item, all);
        item.setDecision(StreamlineDecision.DELETE);
        item.setMergeInto(null);
        return view(review);
    }

    /** Undo for a delete or merge; counts as "added back" (D-27-5). A step brings back the tasks archived with it. */
    public StreamlineResponses.Review restoreItem(Long reviewId, Long itemId) {
        StreamlineReview review = own(reviewId);
        if (review.getStatus() == StreamlineStatus.ABANDONED || review.getStatus() == StreamlineStatus.CANCELLED) {
            throw new BusinessRuleException("This review was stopped. Restore the item from its own page.");
        }
        StreamlineItem item = item(review, itemId);
        if (item.getArchivedAt() == null || item.isArchivedWithParent()) {
            throw new BusinessRuleException("Only an item you deleted or merged in this review can be restored here.");
        }
        Instant now = Instant.now(personClock);
        if (item.isStep()) {
            if (item.getStep().isArchived()) {
                stepService.restoreStep(item.getStep().getId());
            }
            for (StreamlineItem child : items.findByReview_IdOrderByIdAsc(review.getId())) {
                if (child.isArchivedWithParent() && !child.isStep() && child.getTask().getStep().getId().equals(item.getStep().getId())) {
                    // V102 (R-6): restoreStep brought back what was archived with the step; this is only for
                    // steps deleted before V102. A task the person archived on its own since then stays archived.
                    if (child.getTask().isArchived() && child.getTask().getArchiveGroup() == null) {
                        taskService.restoreTask(child.getTask().getId());
                    }
                    child.setArchivedWithParent(false);
                    child.setArchivedAt(null);
                }
            }
        } else if (item.getTask().isArchived()) {
            taskService.restoreTask(item.getTask().getId());
        }
        item.setRestoredAt(now);
        return view(review);
    }

    /** BR-27-6: merge into another item of the same kind, then archive the source. */
    public StreamlineResponses.Review mergeItem(Long reviewId, Long itemId, StreamlineRequests.Merge request) {
        StreamlineReview review = own(reviewId);
        review.requireUnlocked(2);
        StreamlineItem source = item(review, itemId);
        StreamlineItem target = item(review, request.targetItemId());
        requireActive(source);
        requireActive(target);
        if (source.getId().equals(target.getId())) {
            throw new BusinessRuleException("Choose a different item to merge into.");
        }
        if (source.isStep() != target.isStep()) {
            throw new BusinessRuleException("Merge a step into a step, or a task into a task.");
        }
        List<StreamlineItem> all = items.findByReview_IdOrderByIdAsc(review.getId());
        requireNotEmptied(review, all, source, request.confirmEmpty());
        if (source.isStep()) {
            VisionStep from = source.getStep();
            VisionStep to = target.getStep();
            AppUser user = review.getUser();
            int next = taskRepository.lastSortOrder(to.getId(), user.getId()) + 1;
            int moved = 0;
            for (TaskItem task : taskRepository.findByStep_IdAndUser_IdAndArchivedFalse(from.getId(), user.getId())) {
                if (task.getStatus() != WorkStatus.COMPLETED) {
                    task.setStep(to);
                    task.setSortOrder(next++);
                    moved++;
                    obstacleAnchorSync.afterTaskMoved(task);
                }
            }
            to.setDescription(appendLine(to.getDescription(), "Merged from " + from.getCode() + ": " + from.getTitle()));
            progress.recalculateStepAfterOpening(to, moved);
        } else {
            TaskItem from = source.getTask();
            TaskItem to = target.getTask();
            to.setDescription(appendLine(to.getDescription(), "Merged from " + from.getCode() + ": " + from.getTitle()));
            to.setEstimatedHours(sum(to.getEstimatedHours(), from.getEstimatedHours()));
            to.setActualHours(sum(to.getActualHours(), from.getActualHours()));
        }
        archive(review, source, all);
        source.setDecision(StreamlineDecision.MERGE);
        source.setMergeInto(target);
        return view(review);
    }

    private void archive(StreamlineReview review, StreamlineItem item, List<StreamlineItem> all) {
        Instant now = Instant.now(personClock);
        if (item.isStep()) {
            Long stepId = item.getStep().getId();
            for (StreamlineItem child : all) {
                if (!child.isStep() && child.getTask().getStep().getId().equals(stepId) && !child.getTask().isArchived()) {
                    child.setArchivedWithParent(true);
                    child.setArchivedAt(now);
                }
            }
            stepService.archiveStep(stepId);
        } else {
            taskService.archiveTask(item.getTask().getId());
        }
        item.setArchivedAt(now);
        item.setRestoredAt(null);
        item.setArchivedWithParent(false);
    }

    /** BR-27-8: a review may not leave its goal or step with nothing open unless the user confirms. */
    private static void requireNotEmptied(StreamlineReview review, List<StreamlineItem> all, StreamlineItem removing, boolean confirmed) {
        if (confirmed) {
            return;
        }
        boolean goalReview = review.getGoal() != null;
        long remaining = all.stream()
                .filter(other -> !other.getId().equals(removing.getId()))
                .filter(other -> goalReview ? other.isStep() : !other.isStep())
                .filter(other -> !other.targetArchived())
                .count();
        boolean anchorKind = goalReview == removing.isStep();
        if (anchorKind && remaining == 0) {
            throw new BusinessRuleException(goalReview
                    ? "This would leave the goal with no open steps. Confirm that the goal is finished or no longer needed."
                    : "This would leave the step with no open tasks. Confirm that the step is finished or no longer needed.");
        }
    }

    private static void requireActive(StreamlineItem item) {
        if (item.targetArchived()) {
            throw new BusinessRuleException(item.code() + " is already archived. Restore it first.");
        }
    }

    // ---------- Stage 3: simplify ----------

    /** Stage 3: simplify a surviving step or task in place (scope, owner, estimate, complex → simple). */
    public StreamlineResponses.Review simplify(Long reviewId, Long itemId, StreamlineRequests.Simplify request) {
        StreamlineReview review = own(reviewId);
        review.requireUnlocked(3);
        StreamlineItem item = item(review, itemId);
        requireActive(item);
        if (item.isStep()) {
            VisionStep step = item.getStep();
            if (request.title() != null && !request.title().isBlank()) {
                step.setTitle(request.title().strip());
            }
            if (request.description() != null) {
                step.setDescription(blankToNull(request.description()));
            }
            if (request.owner() != null) {
                step.setOwner(blankToNull(request.owner()));
            }
            if (request.estimatedHours() != null) {
                step.setEstimatedHours(request.estimatedHours());
            }
            if (Boolean.TRUE.equals(request.markSimple())) {
                step.setComplex(false);
            }
        } else {
            TaskItem task = item.getTask();
            if (request.title() != null && !request.title().isBlank()) {
                task.setTitle(request.title().strip());
            }
            if (request.description() != null) {
                task.setDescription(blankToNull(request.description()));
            }
            if (request.owner() != null) {
                if (request.owner().isBlank()) {
                    throw new BusinessRuleException("A task must keep an owner.");
                }
                task.setOwner(request.owner().strip());
            }
            if (request.estimatedHours() != null) {
                task.setEstimatedHours(request.estimatedHours());
            }
        }
        item.setSimplified(true);
        if (request.note() != null) {
            item.setSimplifyNote(blankToNull(request.note()));
        }
        return view(review);
    }

    // ---------- Stage 4: speed up ----------

    public StreamlineResponses.Review setTarget(Long reviewId, StreamlineRequests.Target request) {
        StreamlineReview review = own(reviewId);
        review.requireUnlocked(4);
        review.setTargetCycleDays(request.targetCycleDays().setScale(1, java.math.RoundingMode.HALF_UP));
        return view(review);
    }

    // ---------- Stage 5: automate ----------

    /** Stage 5 and SR-FR-09: make a task in scope repeat. */
    public StreamlineResponses.Review repeat(Long reviewId, Long itemId, StreamlineRequests.Repeat request) {
        StreamlineReview review = own(reviewId);
        review.requireUnlocked(5);
        StreamlineItem item = item(review, itemId);
        if (item.isStep()) {
            throw new BusinessRuleException("Only a task can repeat. Choose one of the step's tasks.");
        }
        requireActive(item);
        repeatService.repeatTask(item.getTask().getId(), request.cadence(), request.firstDue());
        item.setAutomation(AutomationChoice.REPEAT);
        return view(review);
    }

    // ---------- Stages ----------

    /**
     * D-27-3: finish the current stage. Stage 1 and 2 have completion rules
     * (BR-27-4, BR-27-7), the same rule that gives the stage's progress count
     * (V46 NFR-46-04). A refusal for items left is counted on the review
     * (FR-46-20), so it is not rolled back.
     */
    @Transactional(noRollbackFor = StageIncompleteException.class)
    public StreamlineResponses.Review completeStage(Long reviewId, int stage) {
        StreamlineReview review = own(reviewId);
        review.requireCurrent(stage);
        List<StreamlineItem> all = items.findByReview_IdOrderByIdAsc(review.getId());
        List<StreamlineItem> active = active(all);
        if (requiredStage(stage)) {
            List<StreamlineItem> left = left(stage, active);
            if (!left.isEmpty()) {
                review.setRefusedCompletions(review.getRefusedCompletions() + 1);
                List<String> codes = left.stream().map(item -> stage == 2 && item.getDecision() == StreamlineDecision.KEEP
                        ? item.code() + " (say why you keep it)" : item.code()).toList();
                throw new StageIncompleteException(stage == 1
                        ? "Answer who asked for it and whether it is needed for: " + String.join(", ", codes)
                                + ". A name is needed for a partner, mentor, coach or organisation."
                        : "Delete, merge or keep: " + String.join(", ", codes) + ".");
            }
        }
        if (stage == 2) {
            // BR-27-7: an item judged Needed and not decided is kept.
            active.stream().filter(item -> item.getDecision() == null && item.getVerdict() == StreamlineVerdict.NEEDED)
                    .forEach(item -> item.setDecision(StreamlineDecision.KEEP));
        }
        review.finishStage(stage, StreamlineStageState.DONE, null);
        afterStage(review, stage, all);
        return view(review);
    }

    /** Items still in play: not cut, or cut and brought back. */
    private static List<StreamlineItem> active(List<StreamlineItem> all) {
        return all.stream().filter(item -> item.getArchivedAt() == null || item.getRestoredAt() != null).toList();
    }

    /** Stages 1 and 2 must have every item handled before they can be done. */
    static boolean requiredStage(int stage) {
        return stage == 1 || stage == 2;
    }

    /**
     * V46 (FR-46-05, NFR-46-04): the one rule for what is left in a stage. Stage 1:
     * not yet questioned; stage 2: not yet decided (Needed counts as kept); stage 3
     * to 5: not yet simplified, sped up or given an automation choice.
     */
    static List<StreamlineItem> left(int stage, List<StreamlineItem> active) {
        Predicate<StreamlineItem> handled = switch (stage) {
            case 1 -> StreamlineReviewService::questioned;
            case 2 -> Predicate.not(StreamlineReviewService::undecided);
            case 3 -> StreamlineItem::isSimplified;
            case 4 -> item -> item.getSpeedLevers() != null && !item.getSpeedLevers().isBlank();
            default -> item -> item.getAutomation() != null;
        };
        return active.stream().filter(Predicate.not(handled)).toList();
    }

    /** BR-27-7: an item with no decision that was not judged Needed, or kept against a Not needed verdict with no reason. */
    private static boolean undecided(StreamlineItem item) {
        if (item.getDecision() == null) {
            return item.getVerdict() != StreamlineVerdict.NEEDED;
        }
        return item.getDecision() == StreamlineDecision.KEEP && item.getVerdict() == StreamlineVerdict.NOT_NEEDED
                && (item.getKeepReason() == null || item.getKeepReason().isBlank());
    }

    /**
     * V46 (FR-46-04, BR-46-04): a review started by mistake can be cancelled while
     * nothing has been answered, decided or changed and no stage is done. It is
     * kept (BR-12) but leaves the lists and counts, and the goal or step is free
     * for a new review at once (Q-46-3).
     */
    public StreamlineResponses.Review cancel(Long reviewId) {
        StreamlineReview review = own(reviewId);
        if (!review.isOpen()) {
            throw new BusinessRuleException("This review is already closed.");
        }
        if (!cancellable(review, items.findByReview_IdOrderByIdAsc(review.getId())) || !groundViews.untouched(review)) {
            throw new BusinessRuleException("You have already answered or changed something, so this review can't be cancelled. "
                    + "Use Stop this review instead: what you changed stays changed.");
        }
        review.setStatus(StreamlineStatus.CANCELLED);
        suggestionSets.deleteByReviewId(review.getId());
        return view(review);
    }

    /** FR-46-04: open, at stage 1 with nothing done, no target set, and no item touched. */
    static boolean cancellable(StreamlineReview review, List<StreamlineItem> all) {
        if (!review.isOpen() || review.getCurrentStage() != 1 || review.getTargetCycleDays() != null
                // V82: an answer in Boil it down counts as a change.
                || review.getRealGoal() != null || review.getUsualCost() != null || review.getGroundState() == StreamlineStageState.DONE) {
            return false;
        }
        for (int stage = 1; stage <= StreamlineReview.STAGES; stage++) {
            if (review.stageState(stage) != StreamlineStageState.PENDING) {
                return false;
            }
        }
        return all.stream().allMatch(StreamlineReviewService::untouched);
    }

    private static boolean untouched(StreamlineItem item) {
        return item.getRequirementSource() == null && item.getRequirementOwner() == null && item.getWhyNeeded() == null
                && item.getVerdict() == null && item.getDecision() == null && item.getArchivedAt() == null && !item.isSimplified()
                && (item.getSpeedLevers() == null || item.getSpeedLevers().isBlank()) && item.getAutomation() == null
                && item.getPartner() == null && item.getDelegatePartner() == null && item.getKeepReason() == null
                && !item.isOwnerUnnamed();
    }

    /** D-27-3: a stage marked Not needed keeps its reason. */
    public StreamlineResponses.Review notNeeded(Long reviewId, int stage, StreamlineRequests.NotNeeded request) {
        StreamlineReview review = own(reviewId);
        review.finishStage(stage, StreamlineStageState.NOT_NEEDED, request.reason());
        afterStage(review, stage, items.findByReview_IdOrderByIdAsc(review.getId()));
        return view(review);
    }

    /** BR-27-12: decisions already applied stay; the review records where it stopped. */
    public StreamlineResponses.Review abandon(Long reviewId) {
        StreamlineReview review = own(reviewId);
        if (!review.isOpen()) {
            throw new BusinessRuleException("This review is already closed.");
        }
        review.setStatus(StreamlineStatus.ABANDONED);
        // V32 D-32-2: a closed review keeps no saved suggestions.
        suggestionSets.deleteByReviewId(review.getId());
        return view(review);
    }

    private void afterStage(StreamlineReview review, int stage, List<StreamlineItem> all) {
        if (stage == 3 && review.getBaselineCycleDays() == null) {
            review.setBaselineCycleDays(cycleTime.medianCycleDays(scopeTasks(all)));
        }
        if (stage == StreamlineReview.STAGES) {
            review.setStatus(StreamlineStatus.COMPLETED);
            review.setCompletedAt(Instant.now(personClock));
            suggestionSets.deleteByReviewId(review.getId());
            Counts counts = counts(all);
            review.setResultSteps(counts.steps());
            review.setResultTasks(counts.tasks());
            review.setResultHours(counts.hours());
        }
    }

    /** V45 (BR-45-03): a partner, mentor, coach or organisation must be a named person; yourself or "Not sure" need none. */
    public static boolean needsNamedOwner(@Nullable RequirementSource source) {
        return source != null && source != RequirementSource.SELF && source != RequirementSource.NOT_SURE;
    }

    private static boolean questioned(StreamlineItem item) {
        if (item.getVerdict() == null || item.getRequirementSource() == null) {
            return false;
        }
        return item.getRequirementSource() == RequirementSource.NOT_SURE
                || (item.getRequirementOwner() != null && !item.getRequirementOwner().isBlank());
    }

    // ---------- Candidates (§6.2) ----------

    /**
     * §6.2: goals and steps worth streamlining, at most five, skipping any with an open review.
     * V30 (D-30-4, SA-FR-02): ranked by need, so the five shown are the ones that need it most.
     */
    @Transactional(readOnly = true)
    public List<StreamlineResponses.Candidate> candidates() {
        return candidatesFor(lookup.userId());
    }

    /**
     * The rule candidates for one user, ranked, without the ones they dismissed
     * (V32 D-32-12). Takes the user explicitly for the weekly nudge, which the
     * reminder job sends with nobody signed in.
     */
    @Transactional(readOnly = true)
    public List<StreamlineResponses.Candidate> candidatesFor(Long userId) {
        java.time.LocalDate today = java.time.LocalDate.now(personClock);
        List<VisionStep> steps = stepRepository.findByUser_IdAndArchivedFalse(userId);
        List<TaskItem> allTasks = taskRepository.findByUser_Id(userId);
        Map<Long, List<VisionStep>> stepsByGoal = steps.stream().collect(Collectors.groupingBy(step -> step.getGoal().getId()));
        Map<Long, List<TaskItem>> tasksByStep = allTasks.stream().filter(task -> !task.isArchived())
                .collect(Collectors.groupingBy(task -> task.getStep().getId()));
        OpenReviews open = openReviews(userId);
        Set<String> seen = new HashSet<>();
        List<Ranked> out = new ArrayList<>();
        for (Map.Entry<Long, List<VisionStep>> entry : stepsByGoal.entrySet()) {
            Goal goal = entry.getValue().get(0).getGoal();
            if (goal.isArchived() || goal.getStatus() == WorkStatus.COMPLETED || open.goals().contains(goal.getId())) {
                continue;
            }
            long openSteps = entry.getValue().stream().filter(step -> step.getStatus() != WorkStatus.COMPLETED).count();
            List<TaskItem> goalTasks = entry.getValue().stream().flatMap(step -> tasksByStep.getOrDefault(step.getId(), List.of()).stream())
                    .filter(task -> task.getStatus() != WorkStatus.COMPLETED).toList();
            long overdue = goalTasks.stream().filter(task -> task.getDueDate() != null && task.getDueDate().isBefore(today)).count();
            if (openSteps > 7) {
                add(out, seen, openSteps * 10 + overdue, "GOAL", goal.getId(), goal.getCode(), goal.getTitle(), "MANY_STEPS",
                        openSteps + " open steps");
            } else if (goalTasks.size() >= 3 && overdue * 10 > goalTasks.size() * 3) {
                add(out, seen, overdue * 10, "GOAL", goal.getId(), goal.getCode(), goal.getTitle(), "OVERDUE",
                        overdue + " of " + goalTasks.size() + " open tasks overdue");
            }
        }
        for (VisionStep step : steps) {
            long openTasks = tasksByStep.getOrDefault(step.getId(), List.of()).stream().filter(task -> task.getStatus() != WorkStatus.COMPLETED).count();
            if (openTasks > 10 && !open.steps().contains(step.getId())) {
                add(out, seen, openTasks * 10, "STEP", step.getId(), step.getCode(), step.getTitle(), "MANY_TASKS", openTasks + " open tasks");
            }
        }
        // V32 D-32-10: a step whose median cycle time doubled: the last 90 days against the 90 before.
        addCycleTimeDoubled(out, seen, steps, allTasks, open.steps());
        // A task done by hand with the same title at least 4 times in 60 days: an automation candidate.
        Instant since = Instant.now(personClock).minus(Duration.ofDays(60));
        Map<String, List<TaskItem>> done = allTasks.stream()
                .filter(task -> task.getCompletedAt() != null && !task.getCompletedAt().isBefore(since) && task.getRepeatRuleId() == null)
                .collect(Collectors.groupingBy(task -> normalise(task.getTitle())));
        for (List<TaskItem> group : done.values()) {
            if (group.size() >= 4) {
                VisionStep step = group.get(group.size() - 1).getStep();
                if (!step.isArchived() && !open.steps().contains(step.getId())) {
                    add(out, seen, group.size() * 5L, "STEP", step.getId(), step.getCode(), step.getTitle(), "REPEATED_WORK",
                            "\"" + group.get(0).getTitle() + "\" done " + group.size() + " times in 60 days");
                }
            }
        }
        Set<String> dismissed = dismissedKeys(userId);
        return out.stream()
                .filter(ranked -> !dismissed.contains(dismissalKey(ranked.candidate().anchorType(), ranked.candidate().anchorId(),
                        ranked.candidate().reason())))
                .sorted(Comparator.comparingLong(Ranked::weight).reversed().thenComparing(ranked -> ranked.candidate().code()))
                .limit(5).map(Ranked::candidate)
                .map(candidate -> candidate.withSize(sizesOf(candidate, steps, stepsByGoal, tasksByStep))).toList();
    }

    /** V159 (FR-159-04): the size words of a card, from the rows already read. */
    private List<String> sizesOf(StreamlineResponses.Candidate candidate, List<VisionStep> steps,
                                 Map<Long, List<VisionStep>> stepsByGoal, Map<Long, List<TaskItem>> tasksByStep) {
        if ("GOAL".equals(candidate.anchorType())) {
            List<VisionStep> goalSteps = stepsByGoal.getOrDefault(candidate.anchorId(), List.of());
            List<TaskItem> goalTasks = goalSteps.stream().flatMap(step -> tasksByStep.getOrDefault(step.getId(), List.of()).stream()).toList();
            return sizeCheck.size(goalSteps.get(0).getGoal(), null, goalSteps, goalTasks).sizes();
        }
        VisionStep anchor = steps.stream().filter(step -> step.getId().equals(candidate.anchorId())).findFirst().orElseThrow();
        return sizeCheck.size(null, anchor, List.of(), tasksByStep.getOrDefault(candidate.anchorId(), List.of())).sizes();
    }

    private OpenReviews openReviews(Long userId) {
        List<StreamlineReview> open = reviews.findByUser_IdAndStatus(userId, StreamlineStatus.OPEN);
        return new OpenReviews(
                open.stream().filter(review -> review.getGoal() != null).map(review -> review.getGoal().getId()).collect(Collectors.toSet()),
                open.stream().filter(review -> review.getStep() != null).map(review -> review.getStep().getId()).collect(Collectors.toSet()));
    }

    private record OpenReviews(Set<Long> goals, Set<Long> steps) {

        private OpenReviews {
            goals = com.visionmapping.util.Copies.set(goals);
            steps = com.visionmapping.util.Copies.set(steps);
        }
    }

    /** V32 D-32-10, BR-32-9: only tasks with a start and a completed time count; at least 3 in each window. */
    private void addCycleTimeDoubled(List<Ranked> out, Set<String> seen, List<VisionStep> steps, List<TaskItem> tasks,
                                     Set<Long> stepsInReview) {
        Instant now = Instant.now(personClock);
        Instant recentFrom = now.minus(Duration.ofDays(CycleTimeCalculator.WINDOW_DAYS));
        Instant earlierFrom = recentFrom.minus(Duration.ofDays(CycleTimeCalculator.WINDOW_DAYS));
        Map<Long, List<TaskItem>> doneByStep = tasks.stream()
                .filter(task -> task.cycleTimeDays() != null && !task.getCompletedAt().isBefore(earlierFrom))
                .collect(Collectors.groupingBy(task -> task.getStep().getId()));
        for (VisionStep step : steps) {
            List<TaskItem> done = doneByStep.getOrDefault(step.getId(), List.of());
            BigDecimal recent = CycleTimeCalculator.median(done.stream().filter(task -> !task.getCompletedAt().isBefore(recentFrom))
                    .map(TaskItem::cycleTimeDays).toList());
            BigDecimal earlier = CycleTimeCalculator.median(done.stream().filter(task -> task.getCompletedAt().isBefore(recentFrom))
                    .map(TaskItem::cycleTimeDays).toList());
            if (recent == null || earlier == null || earlier.signum() <= 0 || recent.compareTo(earlier.multiply(BigDecimal.valueOf(2))) < 0
                    || stepsInReview.contains(step.getId())) {
                continue;
            }
            long weight = recent.multiply(BigDecimal.TEN).divide(earlier, 0, java.math.RoundingMode.HALF_UP).longValue() * 3;
            add(out, seen, weight, "STEP", step.getId(), step.getCode(), step.getTitle(), CYCLE_TIME_DOUBLED,
                    "Tasks now take " + recent + " days, up from " + earlier + " days");
        }
    }

    static final String CYCLE_TIME_DOUBLED = "CYCLE_TIME_DOUBLED";
    /** V32 D-32-12: the rule name kept for a dismissed AI pick. */
    public static final String AI_PICK = "AI_PICK";
    static final Duration DISMISSAL = Duration.ofDays(90);

    private Set<String> dismissedKeys(Long userId) {
        return dismissals.findByUser_IdAndDismissedAtAfter(userId, Instant.now(personClock).minus(DISMISSAL)).stream()
                .map(dismissal -> dismissalKey(dismissal.getAnchorType(), dismissal.getAnchorId(), dismissal.getRule()))
                .collect(Collectors.toSet());
    }

    private static String dismissalKey(String type, Long id, String rule) {
        return type + "-" + id + "-" + rule;
    }

    /** V32 D-32-12: goal and step keys ("GOAL-12") the user dismissed as AI picks in the last 90 days. */
    @Transactional(readOnly = true)
    public Set<String> dismissedPicks() {
        return dismissals.findByUser_IdAndDismissedAtAfter(lookup.userId(), Instant.now(personClock).minus(DISMISSAL)).stream()
                .filter(dismissal -> AI_PICK.equals(dismissal.getRule()))
                .map(dismissal -> dismissal.getAnchorType() + "-" + dismissal.getAnchorId())
                .collect(Collectors.toSet());
    }

    /**
     * V32 (D-32-12, SF-FR-15): saves dismissals for the user's own goals and
     * steps (another user's answers 404). Dismissing again restarts the 90 days.
     */
    public List<StreamlineResponses.DismissalView> dismiss(StreamlineRequests.Dismissals request) {
        AppUser user = lookup.currentUser();
        Instant now = Instant.now(personClock);
        List<StreamlineResponses.DismissalView> out = new ArrayList<>();
        for (StreamlineRequests.Dismissal entry : request.dismissals()) {
            if ("GOAL".equals(entry.anchorType())) {
                lookup.goal(entry.anchorId());
            } else {
                lookup.step(entry.anchorId());
            }
            com.visionmapping.entity.StreamlineCandidateDismissal saved = dismissals
                    .findByUser_IdAndAnchorTypeAndAnchorIdAndRule(user.getId(), entry.anchorType(), entry.anchorId(), entry.rule())
                    .orElseGet(() -> com.visionmapping.entity.StreamlineCandidateDismissal.builder().user(user)
                            .anchorType(entry.anchorType()).anchorId(entry.anchorId()).rule(entry.rule()).build());
            saved.setDismissedAt(now);
            dismissals.save(saved);
            out.add(new StreamlineResponses.DismissalView(saved.getAnchorType(), saved.getAnchorId(), saved.getRule(), now));
        }
        return out;
    }

    /** V113 (FR-113-25): takes back "Not now" for the user's own suggestions; nobody else's row is ever found. */
    public void undoDismissals(StreamlineRequests.Dismissals request) {
        Long userId = lookup.userId();
        for (StreamlineRequests.Dismissal entry : request.dismissals()) {
            dismissals.findByUser_IdAndAnchorTypeAndAnchorIdAndRule(userId, entry.anchorType(), entry.anchorId(), entry.rule())
                    .ifPresent(dismissals::delete);
        }
    }

    /** V32 D-32-12: the user's dismissals still in force. */
    @Transactional(readOnly = true)
    public List<StreamlineResponses.DismissalView> dismissals() {
        return dismissals.findByUser_IdAndDismissedAtAfter(lookup.userId(), Instant.now(personClock).minus(DISMISSAL)).stream()
                .map(dismissal -> new StreamlineResponses.DismissalView(dismissal.getAnchorType(), dismissal.getAnchorId(),
                        dismissal.getRule(), dismissal.getDismissedAt()))
                .toList();
    }

    private record Ranked(StreamlineResponses.Candidate candidate, long weight) {
    }

    private static void add(List<Ranked> out, Set<String> seen, long weight, String type, Long id, String code, String title,
                            String reason, String detail) {
        if (seen.add(type + id)) {
            out.add(new Ranked(new StreamlineResponses.Candidate(type, id, code, title, reason, detail), weight));
        }
    }

    /** V30 (D-30-4): what the AI reads to pick goals and steps to streamline, and the keys it may answer with. */
    public record PickContext(String records, Map<String, StreamlineResponses.Candidate> allowed) {
        public PickContext {
            allowed = com.visionmapping.util.Copies.map(allowed);
        }
    }

    /** Open goals and steps without an open review, with counts only (D-30-3: no names of people). */
    @Transactional(readOnly = true)
    public PickContext pickContext() {
        Long userId = lookup.userId();
        java.time.LocalDate today = java.time.LocalDate.now(personClock);
        List<VisionStep> steps = stepRepository.findByUser_IdAndArchivedFalse(userId).stream()
                .filter(step -> step.getStatus() != WorkStatus.COMPLETED && !step.getGoal().isArchived()).toList();
        Map<Long, List<TaskItem>> tasksByStep = taskRepository.findByUser_IdAndArchivedFalse(userId).stream()
                .filter(task -> task.getStatus() != WorkStatus.COMPLETED)
                .collect(Collectors.groupingBy(task -> task.getStep().getId()));
        Map<Long, List<VisionStep>> stepsByGoal = steps.stream().collect(Collectors.groupingBy(step -> step.getGoal().getId(),
                java.util.TreeMap::new, Collectors.toList()));
        Set<Long> goalsInReview = openReviews(userId).goals();
        StringBuilder out = new StringBuilder("Today is ").append(today).append(". Open goals and steps:\n");
        Map<String, StreamlineResponses.Candidate> allowed = new java.util.LinkedHashMap<>();
        int lines = 0;
        for (List<VisionStep> goalSteps : stepsByGoal.values()) {
            Goal goal = goalSteps.get(0).getGoal();
            if (lines >= PICK_LINES || goal.getStatus() == WorkStatus.COMPLETED || goalsInReview.contains(goal.getId())) {
                continue;
            }
            List<TaskItem> goalTasks = goalSteps.stream().flatMap(step -> tasksByStep.getOrDefault(step.getId(), List.of()).stream()).toList();
            out.append("[GOAL-").append(goal.getId()).append("] ").append(goal.getCode()).append(' ')
                    .append(com.visionmapping.service.ai.AiContextBuilder.clip(goal.getTitle())).append(" | ")
                    .append(counts(goalSteps.size(), goalTasks, today)).append('\n');
            allowed.put("GOAL-" + goal.getId(), new StreamlineResponses.Candidate("GOAL", goal.getId(), goal.getCode(), goal.getTitle(), "AI", null));
            lines++;
            for (VisionStep step : goalSteps) {
                List<TaskItem> stepTasks = tasksByStep.getOrDefault(step.getId(), List.of());
                if (lines >= PICK_LINES || stepTasks.size() < 3
                        || reviews.existsByStep_IdAndUser_IdAndStatus(step.getId(), userId, StreamlineStatus.OPEN)) {
                    continue;
                }
                out.append("  [STEP-").append(step.getId()).append("] ").append(step.getCode()).append(' ')
                        .append(com.visionmapping.service.ai.AiContextBuilder.clip(step.getTitle())).append(" | ")
                        .append(counts(0, stepTasks, today)).append('\n');
                allowed.put("STEP-" + step.getId(), new StreamlineResponses.Candidate("STEP", step.getId(), step.getCode(), step.getTitle(), "AI", null));
                lines++;
            }
        }
        return new PickContext(out.toString(), allowed);
    }

    private static String counts(int openSteps, List<TaskItem> openTasks, java.time.LocalDate today) {
        long overdue = openTasks.stream().filter(task -> task.getDueDate() != null && task.getDueDate().isBefore(today)).count();
        long waiting = openTasks.stream().filter(task -> task.getStatus() == WorkStatus.WAITING).count();
        long blocked = openTasks.stream().filter(task -> task.getStatus() == WorkStatus.BLOCKED).count();
        return (openSteps > 0 ? openSteps + " open steps, " : "") + openTasks.size() + " open tasks, " + overdue + " overdue, "
                + waiting + " waiting, " + blocked + " blocked";
    }


    // ---------- Building the response ----------

    private StreamlineResponses.Review view(StreamlineReview review) {
        List<StreamlineItem> all = items.findByReview_IdOrderByIdAsc(review.getId());
        noteRestores(all);
        return build(review, all);
    }

    /** D-27-4: an item cut in the review and restored elsewhere within 90 days counts as added back. */
    void noteRestores(List<StreamlineItem> all) {
        Instant now = Instant.now(personClock);
        for (StreamlineItem item : all) {
            if (item.getArchivedAt() != null && item.getRestoredAt() == null && !item.isArchivedWithParent()
                    && !item.targetArchived() && Duration.between(item.getArchivedAt(), now).compareTo(ADD_BACK_WINDOW) <= 0) {
                item.setRestoredAt(now);
            }
        }
    }

    private StreamlineResponses.Review build(StreamlineReview review, List<StreamlineItem> all) {
        Long userId = review.getUser().getId();
        List<TaskItem> tasks = scopeTasks(all);
        Map<Long, CycleTimeCalculator.Delays> delays = cycleTime.delays(userId, tasks);
        Set<String> repeated = repeatedTitles(userId);
        Map<Long, Long> ruleBySource = new HashMap<>();
        for (TaskRepeatRule rule : repeatRules.findByUser_IdOrderByIdAsc(userId)) {
            if (rule.isActive() && rule.getSourceTask() != null) {
                ruleBySource.put(rule.getSourceTask().getId(), rule.getId());
            }
        }
        List<StreamlineResponses.Item> itemViews = all.stream().map(item -> itemView(item, delays, repeated, ruleBySource)).toList();
        BigDecimal waiting = delays.values().stream().map(CycleTimeCalculator.Delays::waitingDays).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal blocked = delays.values().stream().map(CycleTimeCalculator.Delays::blockedDays).reduce(BigDecimal.ZERO, BigDecimal::add);
        List<StreamlineResponses.Stage> stages = new ArrayList<>();
        List<StreamlineItem> active = active(all);
        for (int stage = 1; stage <= StreamlineReview.STAGES; stage++) {
            List<StreamlineItem> left = left(stage, active);
            stages.add(new StreamlineResponses.Stage(stage, review.stageState(stage), review.stageReason(stage), review.isUnlocked(stage),
                    active.size() - left.size(), active.size(), requiredStage(stage), left.stream().map(StreamlineItem::getId).toList()));
        }
        BigDecimal cycleNow = currentCycle(review, tasks);
        return new StreamlineResponses.Review(review.getId(), review.getCode(), review.getGoal() != null ? "GOAL" : "STEP",
                review.getGoal() == null ? null : review.getGoal().getId(), review.getStep() == null ? null : review.getStep().getId(),
                review.getGoal() != null ? review.getGoal().getCode() : review.getStep().getCode(), review.anchorTitle(),
                review.getStatus(), review.getCurrentStage(), stages, review.getBaselineCycleDays(), review.getTargetCycleDays(),
                cycleNow, waiting, blocked, review.getStartedAt(), review.getCompletedAt(), itemViews, summary(review, all, cycleNow),
                review.getOrigin(), cancellable(review, all) && groundViews.untouched(review), reviews.countByUser_IdAndStatus(userId, StreamlineStatus.COMPLETED) > 0,
                groundViews.view(review));
    }

    private StreamlineResponses.Item itemView(StreamlineItem item, Map<Long, CycleTimeCalculator.Delays> delays, Set<String> repeated,
                                              Map<Long, Long> ruleBySource) {
        TaskItem task = item.getTask();
        CycleTimeCalculator.Delays delay = task == null ? null : delays.getOrDefault(task.getId(), CycleTimeCalculator.Delays.NONE);
        List<SpeedLever> levers = item.getSpeedLevers() == null || item.getSpeedLevers().isBlank() ? List.of()
                : Arrays.stream(item.getSpeedLevers().split(",")).map(SpeedLever::valueOf).toList();
        return new StreamlineResponses.Item(item.getId(), item.isStep() ? "STEP" : "TASK",
                item.isStep() ? item.getStep().getId() : null, task == null ? null : task.getId(),
                task == null ? null : task.getStep().getId(), item.code(), item.title(),
                item.isStep() ? item.getStep().getStatus() : task.getStatus(), item.targetArchived(),
                item.isStep() ? item.getStep().getEstimatedHours() : task.getEstimatedHours(),
                item.getRequirementOwner(), item.getRequirementSource(), item.getPartner() == null ? null : item.getPartner().getId(),
                item.getWhyNeeded(), item.getVerdict(), item.getDecision(), item.getMergeInto() == null ? null : item.getMergeInto().getId(),
                item.getKeepReason(), item.isSimplified(), item.getSimplifyNote(), levers, item.getAutomation(),
                item.getDelegatePartner() == null ? null : item.getDelegatePartner().getId(), item.isArchivedWithParent(),
                item.getArchivedAt(), item.getRestoredAt(), task == null ? null : task.cycleTimeDays(),
                delay == null ? null : delay.waitingDays(), delay == null ? null : delay.blockedDays(),
                task != null && repeated.contains(normalise(task.getTitle())), task == null ? null : ruleBySource.get(task.getId()),
                item.getRemindCadence(), item.getRemindDay(), item.isOwnerUnnamed(), item.isFromGround());
    }

    private StreamlineResponses.Summary summary(StreamlineReview review, List<StreamlineItem> all, @Nullable BigDecimal cycleNow) {
        long deleted = all.stream().filter(item -> item.getDecision() == StreamlineDecision.DELETE).count();
        long merged = all.stream().filter(item -> item.getDecision() == StreamlineDecision.MERGE).count();
        long kept = all.stream().filter(item -> item.getDecision() == StreamlineDecision.KEEP).count();
        long addedBack = all.stream().filter(item -> item.getRestoredAt() != null && item.getDecision() != StreamlineDecision.KEEP).count();
        Counts now = counts(all);
        boolean completed = review.getStatus() == StreamlineStatus.COMPLETED;
        return new StreamlineResponses.Summary(deleted, kept, merged, addedBack,
                review.getBaselineSteps(), completed && review.getResultSteps() != null ? review.getResultSteps() : now.steps(),
                review.getBaselineTasks(), completed && review.getResultTasks() != null ? review.getResultTasks() : now.tasks(),
                review.getBaselineHours(), completed && review.getResultHours() != null ? review.getResultHours() : now.hours(),
                review.getBaselineCycleDays(), review.getTargetCycleDays(), cycleNow,
                all.stream().filter(item -> item.getAutomation() == AutomationChoice.REPEAT).count(),
                all.stream().filter(item -> item.getAutomation() == AutomationChoice.REMIND).count(),
                all.stream().filter(item -> item.getAutomation() == AutomationChoice.DELEGATE).count(),
                completed && addBackHint(deleted + merged, addedBack));
    }

    /**
     * V45 (BR-45-05, FR-45-09): items were cut and fewer than 1 in 10 came back.
     * Compared as counts (brought back x 10 < cut), never shown as a percentage (Q-27-7).
     */
    public static boolean addBackHint(long cut, long broughtBack) {
        return cut > 0 && broughtBack * 10 < cut;
    }

    /** Before completion: the median of the scope now; after: of tasks completed since the review finished. */
    @Nullable
    private BigDecimal currentCycle(StreamlineReview review, List<TaskItem> tasks) {
        if (review.getCompletedAt() == null) {
            return cycleTime.medianCycleDays(tasks);
        }
        return cycleTime.medianCycleDays(tasks.stream()
                .filter(task -> task.getCompletedAt() != null && task.getCompletedAt().isAfter(review.getCompletedAt())).toList());
    }

    private record Counts(int steps, int tasks, BigDecimal hours) {
    }

    /** V45 (FR-45-05): the user a review belongs to (the id only, so the user is not loaded). */
    static Long ownerId(StreamlineReview review) {
        return review.getUser().getId();
    }

    /** V45 (FR-45-02): the scope's estimated hours now, for the 90-day result. */
    static BigDecimal currentHours(List<StreamlineItem> all) {
        return counts(all).hours();
    }

    private static Counts counts(List<StreamlineItem> all) {
        List<VisionStep> steps = all.stream().filter(StreamlineItem::isStep).map(StreamlineItem::getStep).filter(step -> !step.isArchived()).toList();
        List<TaskItem> tasks = all.stream().filter(item -> !item.isStep()).map(StreamlineItem::getTask).filter(task -> !task.isArchived()).toList();
        return new Counts(steps.size(), tasks.size(), hours(steps, tasks));
    }

    /** Estimated hours: each task's estimate, plus the step's own estimate when the step has no open tasks. */
    private static BigDecimal hours(List<VisionStep> steps, List<TaskItem> tasks) {
        BigDecimal total = tasks.stream().map(TaskItem::getEstimatedHours).filter(Objects::nonNull).reduce(BigDecimal.ZERO, BigDecimal::add);
        Set<Long> stepsWithTasks = tasks.stream().map(task -> task.getStep().getId()).collect(Collectors.toSet());
        for (VisionStep step : steps) {
            if (!stepsWithTasks.contains(step.getId()) && step.getEstimatedHours() != null) {
                total = total.add(step.getEstimatedHours());
            }
        }
        return total.setScale(2, java.math.RoundingMode.HALF_UP);
    }

    private static List<TaskItem> scopeTasks(List<StreamlineItem> all) {
        return all.stream().filter(item -> !item.isStep()).map(StreamlineItem::getTask).toList();
    }

    /** Titles that appear on at least two of the user's tasks: stage 5 automation candidates. */
    private Set<String> repeatedTitles(Long userId) {
        Map<String, Long> counts = taskRepository.findByUser_Id(userId).stream()
                .collect(Collectors.groupingBy(task -> normalise(task.getTitle()), Collectors.counting()));
        return counts.entrySet().stream().filter(entry -> entry.getValue() >= 2 && !entry.getKey().isBlank())
                .map(Map.Entry::getKey).collect(Collectors.toSet());
    }

    /** Lower case, digits and punctuation removed: "Weekly report 12" and "weekly report 13" match. */
    static String normalise(@Nullable String title) {
        if (title == null) {
            return "";
        }
        return title.toLowerCase(Locale.ROOT).replaceAll("[^\\p{L}\\s]", " ").replaceAll("\\s+", " ").strip();
    }

    private StreamlineResponses.ListItem listItem(StreamlineReview review) {
        List<StreamlineItem> all = items.findByReview_IdOrderByIdAsc(review.getId());
        long deleted = all.stream().filter(item -> item.getDecision() == StreamlineDecision.DELETE || item.getDecision() == StreamlineDecision.MERGE).count();
        long addedBack = all.stream().filter(item -> item.getRestoredAt() != null && item.getDecision() != StreamlineDecision.KEEP).count();
        Counts now = counts(all);
        int stepsAfter = review.getResultSteps() != null ? review.getResultSteps() : now.steps();
        int tasksAfter = review.getResultTasks() != null ? review.getResultTasks() : now.tasks();
        return new StreamlineResponses.ListItem(review.getId(), review.getCode(), review.getGoal() != null ? "GOAL" : "STEP",
                review.getGoal() == null ? null : review.getGoal().getId(), review.getStep() == null ? null : review.getStep().getId(),
                review.anchorTitle(), review.getStatus(), review.getCurrentStage(), review.getStartedAt(), review.getCompletedAt(),
                deleted, addedBack, review.getBaselineSteps(), stepsAfter, review.getBaselineTasks(), tasksAfter, review.getOrigin(),
                review.isOpen() ? left(review.getCurrentStage(), active(all)).size() : 0);
    }

    // ---------- Export ----------

    /** SR-FR-16: one row per item of each of the user's reviews, for the "Streamline" sheet. */
    @Transactional(readOnly = true)
    public List<List<Object>> exportRows() {
        List<List<Object>> rows = new ArrayList<>();
        Long userId = lookup.userId();
        // V45 (FR-45-13): the 90-day outcome, once the snapshot exists.
        Map<Long, String> outcomes = results.findByUser_Id(userId).stream()
                .collect(Collectors.toMap(result -> result.getReview().getId(), com.visionmapping.entity.StreamlineReviewResult::outcome));
        for (StreamlineReview review : reviews.findByUser_IdOrderByStartedAtDescIdDesc(userId)) {
            if (review.getStatus() == StreamlineStatus.CANCELLED) {
                continue;
            }
            // V82 (FR-82-25): the real goal and the new answers of Boil it down, on every row of the review.
            String options = groundViews.activeOptions(review).stream().map(com.visionmapping.entity.StreamlineOption::getText)
                    .collect(Collectors.joining("; "));
            for (StreamlineItem item : items.findByReview_IdOrderByIdAsc(review.getId())) {
                rows.add(List.of(review.getCode(), review.anchorTitle(), review.getStatus().name(), item.code(), item.title(),
                        value(item.getRequirementSource()), value(item.getVerdict()), value(item.getDecision()),
                        item.isSimplified() ? "Yes" : "", value(item.getSpeedLevers()), value(item.getAutomation()),
                        value(item.getArchivedAt()), value(item.getRestoredAt()), value(review.getOrigin()),
                        item.isOwnerUnnamed() ? "Yes" : "", outcomes.getOrDefault(review.getId(), ""),
                        value(review.getRealGoal()), options));
            }
        }
        return rows;
    }

    private static Object value(@Nullable Object value) {
        return value == null ? "" : value.toString();
    }

    // ---------- Helpers ----------

    /** BR-27-1: the caller's own review, or 404 (and a NOT_OWNER security event for someone else's). */
    private StreamlineReview own(Long id) {
        StreamlineReview review = reviews.findById(id).orElseThrow(() -> new ResourceNotFoundException(TARGET + " not found: " + id));
        if (!review.getUser().getId().equals(lookup.userId())) {
            if (securityEvents != null) {
                securityEvents.record(SecurityEventType.NOT_OWNER, SecurityOutcome.DENIED, TARGET, id, null);
            }
            throw new ResourceNotFoundException(TARGET + " not found: " + id);
        }
        return review;
    }

    private StreamlineItem item(StreamlineReview review, Long itemId) {
        return items.findByIdAndReview_Id(itemId, review.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Item not found in this review: " + itemId));
    }

    @Nullable
    private static String blankToNull(@Nullable String value) {
        return value == null || value.isBlank() ? null : value.strip();
    }

    @Nullable
    private static BigDecimal sum(@Nullable BigDecimal a, @Nullable BigDecimal b) {
        if (a == null) {
            return b;
        }
        return b == null ? a : a.add(b);
    }

    private static String appendLine(@Nullable String text, String line) {
        String joined = text == null || text.isBlank() ? line : text.strip() + "\n\n" + line;
        return joined.length() <= 3000 ? joined : text;
    }
}
