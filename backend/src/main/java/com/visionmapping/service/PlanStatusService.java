package com.visionmapping.service;

import com.visionmapping.dto.request.PlanNothingNeededRequest;
import com.visionmapping.dto.response.PlanStatusResponse.PlanItem;
import com.visionmapping.dto.response.PlanStatusResponse.Stage;
import com.visionmapping.dto.response.PlanStatusResponse.Summary;
import com.visionmapping.dto.response.PlanStatusResponse;
import com.visionmapping.entity.Dream;
import com.visionmapping.entity.Goal;
import com.visionmapping.entity.PlanNothingNeeded;
import com.visionmapping.entity.VisionStep;
import com.visionmapping.entity.enums.WorkStatus;
import com.visionmapping.repository.DreamRepository;
import com.visionmapping.repository.GoalRepository;
import com.visionmapping.repository.InnerBlockerRepository;
import com.visionmapping.repository.ObstacleRepository;
import com.visionmapping.repository.PartnerRepository;
import com.visionmapping.repository.PlanNothingNeededRepository;
import com.visionmapping.repository.VisionStepRepository;
import com.visionmapping.service.support.EntityLookup;
import com.visionmapping.util.Copies;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * FR-73: reads how far one dream has come through the guided plan. It stores
 * nothing, because the plan's real content is the dream's own goals and steps.
 * Resources and people are shown but do not hold back planReady: a first plan
 * is allowed to say what it still needs.
 *
 * <p>V54 (BRD 54): rows carry their group (core or extra), a state, numbers and
 * the missing goals and steps by name, so the page writes every sentence in the
 * user's language. Resources needed and People can also be "Nothing needed for
 * now" by the user's choice; that counts towards complete plans (Q-54-3), and a
 * real obstacle or partner added later replaces the choice.
 */
@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class PlanStatusService {

    /** FR-54-07: at most this many missing items are named per row; the count says how many more. */
    static final int MISSING_LIMIT = 10;
    private static final int CORE_TOTAL = 4;
    private static final int EXTRAS_TOTAL = 4;
    private static final String RESOURCES = "RESOURCES";
    private static final String PEOPLE = "PEOPLE";

    private final EntityLookup lookup;
    private final DreamRepository dreamRepository;
    private final GoalRepository goalRepository;
    private final VisionStepRepository visionStepRepository;
    private final ObstacleRepository obstacleRepository;
    private final PartnerRepository partnerRepository;
    private final StrengthsProfileService strengthsProfileService;
    private final InnerBlockerRepository innerBlockerRepository;
    private final PlanNothingNeededRepository nothingNeededRepository;
    private final Clock personClock;

    /** Also clears a "Nothing needed for now" choice that a real record has replaced (AC-54-09). */
    @Transactional
    public PlanStatusResponse statusFor(Long dreamId) {
        return statusFor(dreamId, MISSING_LIMIT);
    }

    /** V148 (FR-148-04): the same, naming up to {@code missingLimit} missing goals and steps per row. */
    @Transactional
    public PlanStatusResponse statusFor(Long dreamId, int missingLimit) {
        Dream dream = lookup.dream(dreamId);
        Long userId = lookup.userId();
        PlanStatusResponse status = evaluate(dream, userId, missingLimit);
        for (PlanNothingNeeded choice : nothingNeededRepository.findByUser_IdAndDream_Id(userId, dream.getId())) {
            boolean replaced = status.stages().stream()
                    .anyMatch(stage -> stage.key().equals(choice.getRowKey()) && PlanStatusResponse.DONE.equals(stage.state()));
            if (replaced) {
                nothingNeededRepository.delete(choice);
            }
        }
        return status;
    }

    /** V54 (FR-54-02, NFR-54-01): every active dream's core count, in one request, for the dream switcher. */
    public List<Summary> summaries() {
        Long userId = lookup.userId();
        PlanRows rows = planRows(userId);
        return dreamRepository.findByUser_IdAndArchivedFalse(userId).stream()
                .map(dream -> {
                    Core core = core(dream, rows);
                    return new Summary(dream.getId(), dream.getTitle(), core.done(), CORE_TOTAL, core.ready(), dream.getUpdatedAt());
                })
                .toList();
    }

    /** V148 (FR-148-01): one dream's place in the list. nextRow is its first open core row, null when the core plan is ready. */
    public record Standing(Long dreamId, @Nullable String code, String title, int coreDone, int coreTotal, boolean planReady,
                           @Nullable String nextRow, @Nullable Instant updatedAt) {
    }

    /** V148 (FR-148-01): every active dream, those that still need work first and the one changed last on top (FR-54-02). */
    public List<Standing> standings() {
        Long userId = lookup.userId();
        PlanRows rows = planRows(userId);
        return dreamRepository.findByUser_IdAndArchivedFalse(userId).stream()
                .map(dream -> {
                    Core core = core(dream, rows);
                    return new Standing(dream.getId(), dream.getCode(), dream.getTitle(), core.done(), CORE_TOTAL, core.ready(),
                            core.next(), dream.getUpdatedAt());
                })
                .sorted(Comparator.comparing(Standing::planReady)
                        .thenComparing(Standing::updatedAt, Comparator.nullsLast(Comparator.reverseOrder())))
                .toList();
    }

    /** V54 (FR-54-09): marks Resources needed or People as "Nothing needed for now" for this dream. */
    @Transactional
    public PlanStatusResponse chooseNothingNeeded(Long dreamId, PlanNothingNeededRequest request) {
        Dream dream = lookup.dream(dreamId);
        Long userId = lookup.userId();
        PlanNothingNeeded choice = nothingNeededRepository.findByUser_IdAndDream_IdAndRowKey(userId, dream.getId(), request.row())
                .orElseGet(() -> PlanNothingNeeded.builder().user(lookup.currentUser()).dream(dream).rowKey(request.row()).build());
        String note = request.note() == null || request.note().isBlank() ? null : request.note().strip();
        choice.setNote(note);
        choice.setChosenOn(LocalDate.now(personClock));
        nothingNeededRepository.save(choice);
        return evaluate(dream, userId);
    }

    /** V54 (FR-54-09): Change takes the choice back; the row is To do again until a record exists. */
    @Transactional
    public void clearNothingNeeded(Long dreamId, String row) {
        Dream dream = lookup.dream(dreamId);
        nothingNeededRepository.findByUser_IdAndDream_IdAndRowKey(lookup.userId(), dream.getId(), row)
                .ifPresent(nothingNeededRepository::delete);
    }

    public boolean anyPlanReady() {
        Long userId = lookup.userId();
        PlanRows rows = planRows(userId);
        return dreamRepository.findByUser_IdAndArchivedFalse(userId).stream()
                .anyMatch(dream -> core(dream, rows).ready());
    }

    /** FR-75: dreams with goals, steps, dates and resources all in place (V54 Q-54-3: or nothing needed). */
    public long countCompletePlans() {
        return countCompletePlans(lookup.userId());
    }

    /** The same count for any user; callers check they may see that user (V9 coach view). */
    public long countCompletePlans(Long userId) {
        return dreamRepository.findByUser_IdAndArchivedFalse(userId).stream()
                .map(dream -> evaluate(dream, userId))
                .filter(status -> status.planReady() && status.stages().stream()
                        .anyMatch(stage -> stage.key().equals(RESOURCES) && stage.done()))
                .count();
    }

    /** The four core rows only: what the switcher and planReady need, without the extras' queries. */
    private Core core(Dream dream, PlanRows planRows) {
        Tree tree = tree(planRows.goalsByDream().getOrDefault(dream.getId(), List.of()), planRows.stepsByGoal());
        Map<String, Boolean> rows = new LinkedHashMap<>();
        rows.put("STATEMENT", statementDone(dream));
        rows.put("GOALS", tree.goalsDone());
        rows.put("STEPS", tree.stepsDone());
        rows.put("DATES", tree.datesDone());
        List<String> open = rows.entrySet().stream().filter(row -> !row.getValue()).map(Map.Entry::getKey).toList();
        return new Core(CORE_TOTAL - open.size(), open.isEmpty() ? null : open.get(0));
    }

    /** V159 (FR-159-04): every dream's goals and steps, read once for a list of dreams. */
    private PlanRows planRows(Long userId) {
        return new PlanRows(
                goalRepository.findByUser_IdAndArchivedFalse(userId).stream()
                        .collect(Collectors.groupingBy(goal -> goal.getDream().getId())),
                visionStepRepository.findByUser_IdAndArchivedFalse(userId).stream()
                        .collect(Collectors.groupingBy(step -> step.getGoal().getId())));
    }

    private Tree tree(Dream dream, Long userId) {
        List<Goal> goals = goalRepository.findByDream_IdAndUser_IdAndArchivedFalse(dream.getId(), userId);
        Map<Long, List<VisionStep>> stepsByGoal = goals.stream().collect(Collectors.toMap(Goal::getId,
                goal -> visionStepRepository.findByGoal_IdAndUser_IdAndArchivedFalse(goal.getId(), userId)));
        return tree(goals, stepsByGoal);
    }

    private static Tree tree(List<Goal> unordered, Map<Long, List<VisionStep>> stepsByGoal) {
        List<Goal> goals = unordered.stream().sorted(com.visionmapping.service.GoalService.BY_ORDER).toList();
        List<VisionStep> steps = new ArrayList<>();
        List<Goal> goalsWithoutSteps = new ArrayList<>();
        for (Goal goal : goals) {
            List<VisionStep> goalSteps = stepsByGoal.getOrDefault(goal.getId(), List.of()).stream()
                    .sorted(Comparator.comparing((VisionStep step) -> step.getSequenceNumber() == null ? Integer.MAX_VALUE : step.getSequenceNumber())
                            .thenComparing(VisionStep::getId))
                    .toList();
            steps.addAll(goalSteps);
            if (goalSteps.isEmpty()) {
                goalsWithoutSteps.add(goal);
            }
        }
        List<VisionStep> undatedSteps = steps.stream().filter(step -> step.getTargetDate() == null).toList();
        return new Tree(goals, steps, goalsWithoutSteps, undatedSteps);
    }

    private PlanStatusResponse evaluate(Dream dream, Long userId) {
        return evaluate(dream, userId, MISSING_LIMIT);
    }

    private PlanStatusResponse evaluate(Dream dream, Long userId, int missingLimit) {
        Tree tree = tree(dream, userId);
        List<Goal> goals = tree.goals();
        long goalsWithoutSteps = tree.goalsWithoutSteps().size();
        long undatedSteps = tree.undatedSteps().size();

        boolean statementDone = statementDone(dream);
        boolean goalsDone = tree.goalsDone();
        boolean stepsDone = tree.stepsDone();
        boolean datesDone = tree.datesDone();
        boolean resourcesRecorded = obstacleRepository.existsForDreamTree(userId, dream.getId());
        boolean peopleLinked = partnerRepository.existsAnyPartnerForDream(userId, dream.getId());
        Map<String, PlanNothingNeeded> choices = nothingNeededRepository.findByUser_IdAndDream_Id(userId, dream.getId()).stream()
                .collect(Collectors.toMap(PlanNothingNeeded::getRowKey, Function.identity(), (first, second) -> first));
        // V8.1 BR-63: shown after the statement, but like resources and people it never holds back planReady.
        StrengthsProfileService.ProfileState strengths = strengthsProfileService.stateFor(userId, dream.getId());
        // V35 (D-35-6, BR-35-2): a count only, never the text, and never part of planReady.
        long innerBlockers = innerBlockerRepository.countActiveForDream(userId, dream.getId());

        List<Stage> stages = List.of(
                row("STATEMENT", "Dream statement", PlanStatusResponse.CORE, statementDone,
                        statementDone ? "Why it matters and what success looks like are written." : "Write why it matters and what success looks like.",
                        // V56 (Q-56-6): how many of the dream's four parts the shared clarity check finds unclear, as detail only.
                        numbers("unclearParts", DreamClarity.COUNTED_PARTS - DreamClarity.clearCount(DreamClarity.check(dream, LocalDate.now(personClock)))),
                        List.of(), null),
                row("STRENGTHS", "Strengths and gaps", PlanStatusResponse.EXTRA, strengths.complete(), strengthsDetail(strengths),
                        numbers("uncoveredGaps", strengths.uncoveredGaps(), "started", strengths.started() ? 1 : 0,
                                "missingExamples", strengths.missingExamples()), List.of(), null),
                row("INNER", "Inner blockers", PlanStatusResponse.EXTRA, innerBlockers > 0,
                        innerBlockers > 0 ? count(innerBlockers, "inner blocker") + " named."
                                : "Name what might hold you back inside, with one short practice.",
                        numbers("innerBlockers", innerBlockers), List.of(), null),
                row("GOALS", "Goals", PlanStatusResponse.CORE, goalsDone,
                        goalsDone ? count(goals.size(), "goal") + " in place." : "Add the major results this dream needs.",
                        numbers("goals", goals.size()), List.of(), null),
                row("STEPS", "Steps", PlanStatusResponse.CORE, stepsDone,
                        stepsDone ? count(tree.steps().size(), "step") + " in place."
                                : goalsDone ? count(goalsWithoutSteps, "goal") + " still without steps." : "Add goals first.",
                        numbers("steps", tree.steps().size(), "goals", goals.size(), "goalsWithoutSteps", goalsWithoutSteps),
                        tree.goalsWithoutSteps().stream().limit(missingLimit)
                                .map(goal -> new PlanItem(goal.getId(), goal.getCode(), goal.getTitle(), goal.getId(), goal.getTargetDate())).toList(),
                        null),
                // V54 (FR-54-06): every saved step has an owner, so this row only ever checks dates.
                row("DATES", "Dates", PlanStatusResponse.CORE, datesDone,
                        datesDone ? "Every step has a date."
                                : undatedSteps > 0 ? count(undatedSteps, "step") + " still without a date." : "Add steps first.",
                        numbers("steps", tree.steps().size(), "undatedSteps", undatedSteps),
                        tree.undatedSteps().stream().limit(missingLimit)
                                .map(step -> new PlanItem(step.getId(), step.getCode(), step.getTitle(), step.getGoal().getId(), null)).toList(),
                        null),
                row(RESOURCES, "Resources needed", PlanStatusResponse.EXTRA, resourcesRecorded,
                        resourcesRecorded ? "What is missing has been recorded." : "Record what is missing as an obstacle on this dream.",
                        Map.of(), List.of(), resourcesRecorded ? null : choices.get(RESOURCES)),
                row(PEOPLE, "People", PlanStatusResponse.EXTRA, peopleLinked,
                        peopleLinked ? "A partner is linked to this dream or one of its goals." : "Link a partner or mentor to this dream or one of its goals.",
                        Map.of(), List.of(), peopleLinked ? null : choices.get(PEOPLE)));

        int coreDone = (int) stages.stream().filter(stage -> PlanStatusResponse.CORE.equals(stage.group()) && stage.done()).count();
        int extrasDone = (int) stages.stream().filter(stage -> PlanStatusResponse.EXTRA.equals(stage.group()) && stage.done()).count();
        List<PlanItem> reached = goals.stream()
                .filter(goal -> goal.getStatus() == WorkStatus.COMPLETED)
                .map(goal -> new PlanItem(goal.getId(), goal.getCode(), goal.getTitle(), goal.getId(),
                        goal.getUpdatedAt() == null ? null : LocalDate.ofInstant(goal.getUpdatedAt(), personClock.getZone())))
                .toList();
        return new PlanStatusResponse(dream.getId(), stages, statementDone && goalsDone && stepsDone && datesDone,
                coreDone, CORE_TOTAL, extrasDone, EXTRAS_TOTAL, reached);
    }

    /** A row: done by the plan, or (Resources needed and People only) by the user's "Nothing needed for now". */
    private static Stage row(String key, String label, String group, boolean recorded, String detail,
                             Map<String, Long> numbers, List<PlanItem> missing, @Nullable PlanNothingNeeded choice) {
        if (choice != null) {
            return new Stage(key, label, true, "Nothing needed for now.", group, PlanStatusResponse.NOTHING_NEEDED, numbers, missing,
                    choice.getNote(), choice.getChosenOn());
        }
        return new Stage(key, label, recorded, detail, group, recorded ? PlanStatusResponse.DONE : PlanStatusResponse.TODO,
                numbers, missing, null, null);
    }

    private static Map<String, Long> numbers(Object... pairs) {
        Map<String, Long> map = new LinkedHashMap<>();
        for (int index = 0; index < pairs.length; index += 2) {
            map.put((String) pairs[index], ((Number) pairs[index + 1]).longValue());
        }
        return map;
    }

    private static boolean statementDone(Dream dream) {
        return hasText(dream.getWhyImportant()) && hasText(dream.getSuccessDefinition());
    }

    private record PlanRows(Map<Long, List<Goal>> goalsByDream, Map<Long, List<VisionStep>> stepsByGoal) {

        PlanRows {
            goalsByDream = Copies.map(goalsByDream);
            stepsByGoal = Copies.map(stepsByGoal);
        }
    }

    private record Core(int done, @Nullable String next) {

        boolean ready() {
            return next == null;
        }
    }

    private record Tree(List<Goal> goals, List<VisionStep> steps, List<Goal> goalsWithoutSteps, List<VisionStep> undatedSteps) {

        Tree {
            goals = Copies.list(goals);
            steps = Copies.list(steps);
            goalsWithoutSteps = Copies.list(goalsWithoutSteps);
            undatedSteps = Copies.list(undatedSteps);
        }

        boolean goalsDone() {
            return !goals.isEmpty();
        }

        boolean stepsDone() {
            return goalsDone() && goalsWithoutSteps.isEmpty();
        }

        boolean datesDone() {
            return stepsDone() && undatedSteps.isEmpty();
        }
    }

    private static String strengthsDetail(StrengthsProfileService.ProfileState strengths) {
        if (strengths.complete()) {
            return "What you bring and what you lack are written, and every important gap is covered.";
        }
        if (strengths.uncoveredGaps() > 0) {
            return count(strengths.uncoveredGaps(), "important gap") + " still without a way to cover it.";
        }
        if (strengths.missingExamples() > 0) {
            // V79 (FR-79-04): the profile is complete only when every important item has a real example.
            return count(strengths.missingExamples(), "important item") + " still without a real example.";
        }
        return strengths.started()
                ? "Add at least one strength and one weakness."
                : "Take an honest look at what you bring and what you lack for this dream.";
    }

    private static boolean hasText(@Nullable String value) {
        return value != null && !value.isBlank();
    }

    private static String count(long count, String noun) {
        return count + " " + noun + (count == 1 ? "" : "s");
    }
}
