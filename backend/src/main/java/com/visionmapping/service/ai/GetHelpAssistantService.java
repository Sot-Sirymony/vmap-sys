package com.visionmapping.service.ai;

import static com.visionmapping.entity.HideableEntity.inView;
import com.visionmapping.dto.request.GetHelpAssistRequest;
import com.visionmapping.dto.request.GetHelpOutcomeRequest;
import com.visionmapping.dto.response.GetHelpResponses.DescribeSuggestion;
import com.visionmapping.dto.response.GetHelpResponses.FollowUpSuggestion;
import com.visionmapping.dto.response.GetHelpResponses.GetHelpAnswer;
import com.visionmapping.dto.response.GetHelpResponses.HelperIdea;
import com.visionmapping.dto.response.GetHelpResponses.MatchSuggestion;
import com.visionmapping.dto.response.GetHelpResponses.MessageSuggestion;
import com.visionmapping.dto.response.GetHelpResponses.RankedHelper;
import com.visionmapping.dto.response.GetHelpResponses.RuleResult;
import com.visionmapping.dto.response.GetHelpResponses.TaskSuggestion;
import com.visionmapping.dto.response.HelperMatches;
import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.Dream;
import com.visionmapping.entity.GetHelpAiEvent;
import com.visionmapping.entity.Goal;
import com.visionmapping.entity.Helper;
import com.visionmapping.entity.Obstacle;
import com.visionmapping.entity.Partner;
import com.visionmapping.entity.TaskItem;
import com.visionmapping.entity.VisionStep;
import com.visionmapping.entity.enums.AiOutcome;
import com.visionmapping.entity.enums.HelperKind;
import com.visionmapping.entity.enums.ObstaclePlacement;
import com.visionmapping.entity.enums.ObstacleType;
import com.visionmapping.entity.enums.Severity;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.exception.TooManyRequestsException;
import com.visionmapping.repository.AiUsageLogRepository;
import com.visionmapping.repository.GetHelpAiEventRepository;
import com.visionmapping.repository.HelperRepository;
import com.visionmapping.repository.TaskItemRepository;
import com.visionmapping.repository.VisionStepRepository;
import com.visionmapping.service.AiSettingsService;
import com.visionmapping.service.ObstacleSupportService;
import com.visionmapping.service.support.EntityLookup;
import com.visionmapping.service.support.GrowthClock;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * V40 (BRD 40): the Get help assistant. One mode per step of the Get help
 * dialog (DESCRIBE, MATCH, REQUEST_MESSAGE, REQUEST_TASK, FOLLOW_UP) and a
 * rule-only CHECK. Each answer is grounded in the participant's own records
 * only (D-40-5), may only pick ids from the lists sent (D-40-6), asks instead
 * of guessing (D-40-7), and is checked by {@link GetHelpRules} before it is
 * returned. Nothing is saved (D-40-2); only counts are kept (GA-NFR-04).
 */
@Service
@RequiredArgsConstructor
public class GetHelpAssistantService {

    static final String FEATURE = "GET_HELP_AI";
    /** The page switch key (BRD 15 AH-FR-57), so admins can turn the assistant off on its own. */
    static final String PAGE = "GET_HELP";
    /** GA-NFR-02: calls per mode, per obstacle (or dialog run), per participant, per day. */
    static final int DAILY_CALLS = 4;
    static final int MAX_STEPS = 80;
    static final int MAX_TASKS = 150;
    static final int MAX_IDEAS = 3;
    static final int MIN_DESCRIPTION_WORDS = 6;
    static final int FOLLOW_UP_DAYS = 3;

    private static final Set<String> TYPES = Arrays.stream(ObstacleType.values()).map(Enum::name).collect(Collectors.toSet());
    private static final Set<String> SEVERITIES = Arrays.stream(Severity.values()).map(Enum::name).collect(Collectors.toSet());
    private static final Set<String> KINDS = Arrays.stream(HelperKind.values()).map(Enum::name).collect(Collectors.toSet());
    private static final Set<String> FITS = Set.of("GOOD", "POSSIBLE", "POOR");
    private static final String GROUNDING = " Use only the records given. Never make up names, numbers, dates, organizations or "
            + "links. Pick ids only from the lists given.";

    private final EntityLookup lookup;
    private final AiAccessService accessService;
    private final AiStructuredRequests requests;
    private final ObstacleSupportService support;
    private final HelperRepository helperRepository;
    private final VisionStepRepository stepRepository;
    private final TaskItemRepository taskRepository;
    private final GetHelpAiEventRepository events;
    private final AiSafetyAlertService alerts;
    private final AiUsageLogRepository usageLogRepository;
    private final AiSettingsService settingsService;
    private final TransactionTemplate transactions;
    private final tools.jackson.databind.ObjectMapper objectMapper;
    private final Clock clock;

    public GetHelpAnswer assist(GetHelpAssistRequest request, String language) {
        AppUser user = lookup.currentUser();
        // Ownership first (GA-NFR-03): another user's record answers 404 before AI is checked.
        Context context = Objects.requireNonNull(transactions.execute(status -> context(request)));
        if ("CHECK".equals(request.mode())) {
            return check(user, request, context);
        }
        if (crisisIn(request)) {
            return crisis(user, request.mode(), language);
        }
        String apiKey = accessService.requireAvailable(user, PAGE);
        return switch (request.mode()) {
            case "DESCRIBE" -> describe(user, apiKey, language, request, context);
            case "MATCH" -> match(user, apiKey, language, request, context);
            case "REQUEST_MESSAGE" -> message(user, apiKey, language, request, context);
            case "REQUEST_TASK" -> task(user, apiKey, language, request, context);
            default -> followUp(user, apiKey, language, request, context);
        };
    }

    /** GA-FR-10: Used, Edited or Dismissed, as a count. */
    public void recordOutcome(GetHelpOutcomeRequest request) {
        record(lookup.userId(), request.mode(), request.outcome(), null, request.flowKey());
    }

    // ---------- context (D-40-5) ----------

    /** What the participant's records say, loaded once inside a transaction. */
    record Context(@Nullable Obstacle obstacle, @Nullable VisionStep step, @Nullable TaskItem task, @Nullable Helper helper,
                   @Nullable Partner partner, @Nullable LocalDate latest, @Nullable LocalDate dreamTarget, String placement,
                   String obstacleText, String helperText, String userName, String limitKey) {
    }

    private Context context(GetHelpAssistRequest request) {
        Obstacle obstacle = request.obstacleId() == null ? null : lookup.obstacle(request.obstacleId());
        TaskItem task = request.taskId() != null ? lookup.task(request.taskId()) : obstacle == null ? null : obstacle.getRelatedTask();
        VisionStep step = request.stepId() != null ? lookup.step(request.stepId())
                : task != null ? task.getStep() : obstacle == null ? null : obstacle.getRelatedStep();
        Helper helper = request.helperId() == null ? null
                : lookup.ownedBy(helperRepository::findById, found -> found.getUser().getId(), "Helper", request.helperId());
        Partner partner = helper == null ? null : helper.getPartner();
        Goal goal = step == null ? null : step.getGoal();
        Dream dream = goal == null ? null : goal.getDream();
        LocalDate stepLatest = step == null ? null : step.getTargetDate() != null ? step.getTargetDate()
                : goal == null ? null : goal.getTargetDate();
        LocalDate latest = task != null && task.getDueDate() != null ? task.getDueDate() : stepLatest;
        StringBuilder placement = new StringBuilder();
        if (dream != null) {
            placement.append("Dream: ").append(clip(dream.getTitle())).append(dated(" target ", dream.getTargetDate())).append('\n');
        }
        if (goal != null) {
            placement.append("Goal: ").append(clip(goal.getTitle())).append(dated(" target ", goal.getTargetDate())).append('\n');
        }
        if (step != null) {
            placement.append("Step: ").append(clip(step.getTitle())).append(dated(" target ", step.getTargetDate())).append('\n');
        }
        if (task != null) {
            placement.append("Task: ").append(clip(task.getTitle())).append(dated(" due ", task.getDueDate()))
                    .append(task.getBlockerReason() == null ? "" : ", blocked because: " + clip(task.getBlockerReason())).append('\n');
        }
        StringBuilder obstacleText = new StringBuilder();
        String title = obstacle != null ? obstacle.getTitle() : request.title();
        String type = obstacle != null && obstacle.getObstacleType() != null ? obstacle.getObstacleType().name() : request.obstacleType();
        String severity = obstacle != null && obstacle.getSeverity() != null ? obstacle.getSeverity().name() : request.severity();
        String description = obstacle != null && obstacle.getDescription() != null ? obstacle.getDescription() : request.description();
        if (title != null && !title.isBlank()) {
            obstacleText.append("Obstacle: ").append(clip(title)).append('\n');
        }
        if (type != null) {
            obstacleText.append("Type: ").append(type).append('\n');
        }
        if (severity != null) {
            obstacleText.append("Severity: ").append(severity).append('\n');
        }
        if (description != null && !description.isBlank()) {
            obstacleText.append("Description: ").append(AiContextBuilder.clipLong(description)).append('\n');
        }
        StringBuilder helperText = new StringBuilder();
        if (helper != null) {
            helperText.append("Helper: ").append(clip(helper.getName())).append(", kind ").append(helper.getKind());
            if (helper.getDetails() != null && !helper.getDetails().isBlank()) {
                helperText.append(", details: ").append(clip(helper.getDetails()));
            }
            if (helper.getLinkUrl() != null && !helper.getLinkUrl().isBlank()) {
                helperText.append(", link: ").append(helper.getLinkUrl().trim());
            }
            helperText.append('\n');
        }
        if (partner != null) {
            // Name and role only, never email or phone (D-40-5, AI-NFR-04).
            helperText.append("Partner: ").append(clip(partner.getName()))
                    .append(partner.getRole() == null || partner.getRole().isBlank() ? "" : ", role " + clip(partner.getRole()))
                    .append(partner.getSupportType() == null ? "" : ", support type " + partner.getSupportType()).append('\n');
        }
        String key = obstacle != null ? "o" + obstacle.getId() : "f" + request.flowKey();
        return new Context(obstacle, step, task, helper, partner, latest, dream == null ? null : dream.getTargetDate(),
                placement.toString(), obstacleText.toString(), helperText.toString(), lookup.currentUser().getFullName(), key);
    }

    // ---------- DESCRIBE (step 1) ----------

    private GetHelpAnswer describe(AppUser user, String apiKey, String language, GetHelpAssistRequest request, Context context) {
        String description = request.description() == null ? "" : request.description().trim();
        // D-40-7: too little to go on is answered with questions, without asking Claude.
        if (request.answerList().isEmpty() && words(description) < MIN_DESCRIPTION_WORDS) {
            record(user.getId(), "DESCRIBE", GetHelpAiEvent.QUESTIONS, null, context.limitKey());
            return questions("DESCRIBE", List.of("What are you trying to do when you get stuck?", "What exactly stops you?",
                    "What happens if this stays unsolved?"));
        }
        limit(user, "DESCRIBE", context.limitKey());
        Lists lists = Objects.requireNonNull(transactions.execute(status -> stepList(user.getId(), request)));
        StringBuilder records = new StringBuilder(lists.text());
        records.append("\nThe participant's description: ").append(AiContextBuilder.clipLong(description)).append('\n');
        appendAnswers(records, request.answerList());
        String task = "From the participant's description, suggest a short title for the obstacle, its type (knowledge: they don't know "
                + "how; skill: they know what to do but can't do it well yet; time; money; motivation: they keep putting it off; partner: "
                + "it is about someone they work with; system: a tool, process, rule or access is in the way; decision: they can't "
                + "choose; other), how severe it is for their plan, and the step (and task, if one fits) it blocks, each with a "
                + "one-line reason. If the description names no action or outcome, or fits two types equally well, return up to "
                + "three short questions instead and leave the other fields empty." + GROUNDING + answerIn(language);
        Asked<GetHelpDrafts.DescribeDraft> asked = ask(user, apiKey, language, records.toString(), task, GetHelpDrafts.DescribeDraft.class);
        GetHelpDrafts.DescribeDraft draft = asked.value();
        List<String> questions = cleanQuestions(draft.questions());
        if (!questions.isEmpty() && blank(draft.obstacleType())) {
            record(user.getId(), "DESCRIBE", GetHelpAiEvent.QUESTIONS, null, context.limitKey());
            return new GetHelpAnswer(asked.requestId(), "DESCRIBE", questions, null, null, null, null, null, List.of(), "");
        }
        List<RuleResult> rules = new ArrayList<>();
        // GA-R-02: only valid values.
        String type = upper(draft.obstacleType());
        String severity = upper(draft.severity());
        boolean valuesOk = TYPES.contains(type) && SEVERITIES.contains(severity);
        rules.add(valuesOk ? GetHelpRules.pass("GA-R-02", GetHelpRules.MUST, "obstacleType")
                : GetHelpRules.fail("GA-R-02", GetHelpRules.MUST, "A suggested value was not valid and was left out.", Map.of(), "obstacleType"));
        // GA-R-01: the step and task must be the participant's own, from the list sent.
        Long stepId = positive(draft.stepId());
        Long taskId = positive(draft.taskId());
        boolean idsOk = (stepId == null || lists.steps().contains(stepId)) && (taskId == null || lists.taskStep().containsKey(taskId));
        if (stepId != null && !lists.steps().contains(stepId)) {
            stepId = null;
        }
        if (taskId != null && !lists.taskStep().containsKey(taskId)) {
            taskId = null;
        }
        if (taskId != null && stepId == null) {
            stepId = lists.taskStep().get(taskId);
        } else if (taskId != null && !Objects.equals(lists.taskStep().get(taskId), stepId)) {
            taskId = null;
            idsOk = false;
        }
        rules.add(idsOk ? GetHelpRules.pass("GA-R-01", GetHelpRules.MUST, "stepId")
                : GetHelpRules.fail("GA-R-01", GetHelpRules.MUST, "A suggested step or task was not one of yours and was left out.", Map.of(),
                        "stepId"));
        DescribeSuggestion suggestion = new DescribeSuggestion(clipTo(draft.title(), 80), TYPES.contains(type) ? type : null,
                clipTo(draft.typeReason(), 300), SEVERITIES.contains(severity) ? severity : null, clipTo(draft.severityReason(), 300),
                stepId, taskId, clipTo(draft.placementReason(), 300));
        recordAnswer(user.getId(), "DESCRIBE", rules, context.limitKey());
        return new GetHelpAnswer(asked.requestId(), "DESCRIBE", List.of(), suggestion, null, null, null, null, rules, "");
    }

    /** The participant's open steps and their tasks, as numbered lines, and the ids allowed (GA-R-01). */
    record Lists(String text, Set<Long> steps, Map<Long, Long> taskStep) {

        Lists {
            steps = com.visionmapping.util.Copies.set(steps);
            taskStep = com.visionmapping.util.Copies.map(taskStep);
        }
    }

    private Lists stepList(Long userId, GetHelpAssistRequest request) {
        List<VisionStep> steps = inView(stepRepository.findByUser_IdAndArchivedFalse(userId)).stream()
                .filter(step -> step.getStatus() == null || !"COMPLETED".equals(step.getStatus().name()))
                .sorted(Comparator.comparing(VisionStep::getId))
                .limit(MAX_STEPS)
                .toList();
        Set<Long> stepIds = steps.stream().map(VisionStep::getId).collect(Collectors.toCollection(LinkedHashSet::new));
        Map<Long, List<TaskItem>> tasksByStep = inView(taskRepository.findByUser_IdAndArchivedFalse(userId)).stream()
                .filter(task -> task.getStep() != null && stepIds.contains(task.getStep().getId()))
                .filter(task -> task.getStatus() == null || !"COMPLETED".equals(task.getStatus().name()))
                .sorted(Comparator.comparing(TaskItem::getId))
                .limit(MAX_TASKS)
                .collect(Collectors.groupingBy(task -> task.getStep().getId(), LinkedHashMap::new, Collectors.toList()));
        StringBuilder text = new StringBuilder("The participant's open steps (S = step id) and tasks (T = task id):\n");
        Map<Long, Long> taskStep = new HashMap<>();
        for (VisionStep step : steps) {
            Goal goal = step.getGoal();
            text.append("S").append(step.getId()).append(": ").append(clip(step.getTitle()))
                    .append(goal == null ? "" : " (goal: " + clip(goal.getTitle()) + ")").append(dated(", target ", step.getTargetDate()))
                    .append('\n');
            for (TaskItem task : tasksByStep.getOrDefault(step.getId(), List.of())) {
                taskStep.put(task.getId(), step.getId());
                text.append("  T").append(task.getId()).append(": ").append(clip(task.getTitle())).append(dated(", due ", task.getDueDate()))
                        .append(task.getStatus() == null ? "" : ", " + task.getStatus())
                        .append(task.getBlockerReason() == null ? "" : ", blocked because: " + clip(task.getBlockerReason())).append('\n');
            }
        }
        if (request.taskId() != null) {
            text.append("The participant opened this from task T").append(request.taskId()).append("; prefer it when it fits.\n");
        }
        if (steps.isEmpty()) {
            text.append("(No open steps.)\n");
        }
        return new Lists(text.toString(), stepIds, taskStep);
    }

    // ---------- MATCH (step 2) ----------

    private GetHelpAnswer match(AppUser user, String apiKey, String language, GetHelpAssistRequest request, Context context) {
        String typeName = context.obstacle() != null && context.obstacle().getObstacleType() != null
                ? context.obstacle().getObstacleType().name() : request.obstacleType();
        if (typeName == null) {
            throw new BusinessRuleException("Choose what kind of blocker it is first.");
        }
        ObstacleType type = ObstacleType.valueOf(typeName);
        HelperMatches matches = support.helperMatches(type, request.obstacleId(), request.title());
        limit(user, "MATCH", context.limitKey());
        Map<Long, Helper> details = Objects.requireNonNull(transactions.execute(status -> helperRepository
                .findByUser_IdAndArchivedFalse(user.getId()).stream().collect(Collectors.toMap(Helper::getId, helper -> helper))));
        StringBuilder records = new StringBuilder(context.obstacleText()).append(context.placement());
        records.append("\nThe participant's helpers and partners to rank (H = helper id, P = partner id):\n");
        Set<String> refs = new LinkedHashSet<>();
        for (HelperMatches.HelperMatch helper : matches.helpers()) {
            Helper full = details.get(helper.id());
            refs.add("H" + helper.id());
            records.append("H").append(helper.id()).append(": ").append(clip(helper.name())).append(", kind ").append(helper.kind())
                    .append(", for ").append(helper.category()).append(" blockers, helping with ").append(helper.openObstacles())
                    .append(" open obstacle(s)")
                    .append(helper.named() ? ", named in the participant's own notes on this obstacle" : "")
                    .append(full == null || blank(full.getDetails()) ? "" : ", details: " + clip(full.getDetails())).append('\n');
        }
        for (var partner : matches.partners()) {
            refs.add("P" + partner.id());
            records.append("P").append(partner.id()).append(": ").append(clip(partner.name()))
                    .append(blank(partner.role()) ? "" : ", role " + clip(partner.role()))
                    .append(partner.supportType() == null ? "" : ", support type " + partner.supportType()).append('\n');
        }
        if (refs.isEmpty()) {
            records.append("(None yet.)\n");
        }
        String task = "Rank every listed helper and partner by how well they could help with this obstacle, best first, each with fit "
                + "GOOD, POSSIBLE or POOR and a one-line reason using only what is listed about them. If fewer than two fit well, "
                + "also suggest up to three kinds of new helper in general words (for example 'a statistician at your university' or "
                + "'an online course on survey design'), never a real person's or organization's name." + GROUNDING + answerIn(language);
        Asked<GetHelpDrafts.MatchDraft> asked = ask(user, apiKey, language, records.toString(), task, GetHelpDrafts.MatchDraft.class);
        List<RuleResult> rules = new ArrayList<>();
        List<RankedHelper> ranked = new ArrayList<>();
        Set<String> seen = new LinkedHashSet<>();
        boolean idsOk = true;
        boolean valuesOk = true;
        for (GetHelpDrafts.RankDraft item : Optional.ofNullable(asked.value().ranked()).orElse(List.of())) {
            String ref = item == null || item.ref() == null ? "" : item.ref().trim().toUpperCase(Locale.ROOT);
            if (!refs.contains(ref)) {
                idsOk = idsOk && ref.isEmpty();
                continue;
            }
            if (!seen.add(ref)) {
                continue;
            }
            String fit = upper(item.fit());
            if (!FITS.contains(fit)) {
                valuesOk = false;
                fit = "POSSIBLE";
            }
            Long id = Long.valueOf(ref.substring(1));
            ranked.add(new RankedHelper(ref.startsWith("H") ? id : null, ref.startsWith("P") ? id : null, fit, clipTo(item.reason(), 300)));
        }
        rules.add(idsOk ? GetHelpRules.pass("GA-R-01", GetHelpRules.MUST, null)
                : GetHelpRules.fail("GA-R-01", GetHelpRules.MUST, "A suggested helper was not one of yours and was left out.", Map.of(), null));
        long good = ranked.stream().filter(item -> "GOOD".equals(item.fit())).count();
        List<HelperIdea> ideas = new ArrayList<>();
        GetHelpRules.Facts facts = GetHelpRules.Facts.of(records.toString());
        boolean ideasOk = true;
        if (good < 2) {
            for (GetHelpDrafts.IdeaDraft idea : Optional.ofNullable(asked.value().ideas()).orElse(List.of())) {
                if (idea == null || blank(idea.description()) || ideas.size() >= MAX_IDEAS) {
                    continue;
                }
                String kind = upper(idea.kind());
                if (!KINDS.contains(kind)) {
                    valuesOk = false;
                    continue;
                }
                // D-40-6, section 2: an idea that names a real person or organization is dropped.
                if (!GetHelpRules.unknownFacts(idea.description(), facts).isEmpty()) {
                    ideasOk = false;
                    continue;
                }
                ideas.add(new HelperIdea(kind, clipTo(idea.description(), 200), clipTo(idea.reason(), 300)));
            }
        }
        rules.add(valuesOk ? GetHelpRules.pass("GA-R-02", GetHelpRules.MUST, null)
                : GetHelpRules.fail("GA-R-02", GetHelpRules.MUST, "A suggested value was not valid and was left out.", Map.of(), null));
        rules.add(ideasOk ? GetHelpRules.pass("GA-R-05", GetHelpRules.MUST, null)
                : GetHelpRules.fail("GA-R-05", GetHelpRules.MUST, "An idea that named someone not in your records was left out.", Map.of(), null));
        recordAnswer(user.getId(), "MATCH", rules, context.limitKey());
        return new GetHelpAnswer(asked.requestId(), "MATCH", List.of(), null, new MatchSuggestion(ranked, ideas), null, null, null, rules, "");
    }

    // ---------- REQUEST_MESSAGE (step 3) ----------

    private GetHelpAnswer message(AppUser user, String apiKey, String language, GetHelpAssistRequest request, Context context) {
        Partner partner = requirePartner(context);
        String ask = request.request() == null ? "" : request.request().trim();
        boolean noDescription = context.obstacle() == null || blank(context.obstacle().getDescription());
        // D-40-7: with no description and no request, there is nothing true to write; ask first.
        if (ask.isEmpty() && noDescription && request.answerList().isEmpty()) {
            record(user.getId(), "REQUEST_MESSAGE", GetHelpAiEvent.QUESTIONS, null, context.limitKey());
            return questions("REQUEST_MESSAGE", List.of("What exactly do you want this person to do?",
                    "How much of their time are you asking for, e.g. 30 minutes?"));
        }
        limit(user, "REQUEST_MESSAGE", context.limitKey());
        StringBuilder records = new StringBuilder(context.obstacleText()).append(context.placement()).append(context.helperText());
        records.append("The participant's name: ").append(clip(context.userName())).append('\n');
        if (!ask.isEmpty()) {
            records.append("What the participant wants to ask for: ").append(AiContextBuilder.clipLong(ask)).append('\n');
        }
        appendAnswers(records, request.answerList());
        GetHelpRules.Facts facts = GetHelpRules.Facts.of(records.toString());
        String task = "Write a short, respectful message from the participant to " + clip(partner.getName()) + " asking for help with "
                + "this obstacle. Greet them by name; say the purpose in one sentence; make exactly one specific request with its size "
                + "(take it from what the participant wants to ask for; never invent a size, number or date they did not give); say "
                + "honestly what the partner may gain and what their help will make possible; end with a polite question and the "
                + "participant's first name. 60 to 180 words. Never demanding: no 'must', 'urgent' or 'ASAP'. If it is unclear what "
                + "help to ask for, return up to two questions instead and leave the other fields empty." + GROUNDING + answerIn(language);
        Asked<GetHelpDrafts.MessageDraft> asked = ask(user, apiKey, language, records.toString(), task, GetHelpDrafts.MessageDraft.class);
        GetHelpDrafts.MessageDraft draft = asked.value();
        List<String> questions = cleanQuestions(draft.questions());
        if (!questions.isEmpty() && blank(draft.body())) {
            record(user.getId(), "REQUEST_MESSAGE", GetHelpAiEvent.QUESTIONS, null, context.limitKey());
            return new GetHelpAnswer(asked.requestId(), "REQUEST_MESSAGE", questions, null, null, null, null, null, List.of(), "");
        }
        if (blank(draft.body())) {
            throw new BusinessRuleException("The assistant could not write this one. Try adding what you are asking for.");
        }
        List<String> unknown = messageUnknowns(draft, facts);
        if (!unknown.isEmpty()) {
            // D-40-8: asked once more without the facts that are not in the records.
            Asked<GetHelpDrafts.MessageDraft> retry = ask(user, apiKey, language, records.toString(),
                    task + " Do not mention these, which are not in the records: " + String.join(", ", unknown) + ".",
                    GetHelpDrafts.MessageDraft.class);
            if (!blank(retry.value().body())) {
                List<String> again = messageUnknowns(retry.value(), facts);
                if (again.size() < unknown.size()) {
                    draft = retry.value();
                    unknown = again;
                }
            }
        }
        List<RuleResult> rules = new ArrayList<>();
        rules.add(GetHelpRules.facts(unknown, "body"));
        rules.addAll(GetHelpRules.request(blank(draft.request()) ? ask : draft.request()));
        rules.add(GetHelpRules.benefitAndOutcome(draft.benefitToPartner(), draft.expectedOutcome()));
        rules.addAll(GetHelpRules.tone(draft.body(), "body"));
        rules.addAll(GetHelpRules.greetingAndContact(draft.body(), partner.getName()));
        MessageSuggestion suggestion = new MessageSuggestion(clipTo(draft.subject(), 200), clipTo(draft.purpose(), 500),
                clipTo(draft.request(), 500), clipTo(draft.benefitToPartner(), 500), clipTo(draft.expectedOutcome(), 500),
                clipTo(draft.body(), 6000), unknown);
        recordAnswer(user.getId(), "REQUEST_MESSAGE", rules, context.limitKey());
        return new GetHelpAnswer(asked.requestId(), "REQUEST_MESSAGE", List.of(), null, null, suggestion, null, null, rules, "");
    }

    private static List<String> messageUnknowns(GetHelpDrafts.MessageDraft draft, GetHelpRules.Facts facts) {
        Set<String> all = new LinkedHashSet<>();
        for (String text : new String[] {draft.subject(), draft.request(), draft.benefitToPartner(), draft.expectedOutcome(), draft.body()}) {
            all.addAll(GetHelpRules.unknownFacts(text, facts));
        }
        return List.copyOf(all);
    }

    private static Partner requirePartner(Context context) {
        if (context.obstacle() == null || context.helper() == null) {
            throw new BusinessRuleException("Save the obstacle and pick a helper first.");
        }
        if (context.partner() == null) {
            throw new BusinessRuleException("This helper is not a person or organization you can write to.");
        }
        return context.partner();
    }

    // ---------- REQUEST_TASK (step 3, a resource) ----------

    private GetHelpAnswer task(AppUser user, String apiKey, String language, GetHelpAssistRequest request, Context context) {
        if (context.obstacle() == null || context.helper() == null) {
            throw new BusinessRuleException("Save the obstacle and pick a helper first.");
        }
        limit(user, "REQUEST_TASK", context.limitKey());
        LocalDate today = GrowthClock.today(clock, user);
        LocalDate stepLatest = context.step() == null ? null : context.step().getTargetDate();
        LocalDate upTo = earliest(stepLatest != null ? stepLatest : context.latest(), context.dreamTarget());
        StringBuilder records = new StringBuilder(context.obstacleText()).append(context.placement()).append(context.helperText());
        records.append("Today: ").append(today).append('\n');
        GetHelpRules.Facts facts = GetHelpRules.Facts.of(records.toString());
        String window = upTo == null || upTo.isBefore(today) ? " The due date must be today or later."
                : " The due date must be between " + today + " and " + upTo + ".";
        String task = "Propose one task for the participant to use this helper (" + context.helper().getKind() + ") to get past the "
                + "obstacle: a short title starting with a verb that names the resource, a realistic due date, the hours it will take, "
                + "and a one-line reason for the date." + window + GROUNDING + answerIn(language);
        Asked<GetHelpDrafts.TaskDraft> asked = ask(user, apiKey, language, records.toString(), task, GetHelpDrafts.TaskDraft.class);
        GetHelpDrafts.TaskDraft draft = asked.value();
        if (blank(draft.title())) {
            throw new BusinessRuleException("The assistant could not suggest a task for this one. Add it yourself.");
        }
        List<RuleResult> rules = new ArrayList<>();
        LocalDate due = date(draft.dueDate());
        RuleResult inRange = GetHelpRules.dateInRange(due, today, context.dreamTarget(), "dueDate");
        rules.add(inRange);
        if (!inRange.passed()) {
            due = null;
        }
        rules.add(GetHelpRules.notAfter(due, stepLatest, "dueDate"));
        List<String> unknown = GetHelpRules.unknownFacts(draft.title(), facts);
        rules.add(GetHelpRules.facts(unknown, "title"));
        Double hours = draft.estimatedHours() == null || draft.estimatedHours() < 0.25 || draft.estimatedHours() > 40 ? null
                : Math.round(draft.estimatedHours() * 4) / 4.0;
        TaskSuggestion suggestion = new TaskSuggestion(clipTo(draft.title(), 200), due, hours, clipTo(draft.dateReason(), 300),
                context.step() == null ? null : context.step().getId(), stepLatest, unknown);
        recordAnswer(user.getId(), "REQUEST_TASK", rules, context.limitKey());
        return new GetHelpAnswer(asked.requestId(), "REQUEST_TASK", List.of(), null, null, null, suggestion, null, rules, "");
    }

    // ---------- FOLLOW_UP (step 4) ----------

    private GetHelpAnswer followUp(AppUser user, String apiKey, String language, GetHelpAssistRequest request, Context context) {
        if (context.obstacle() == null) {
            throw new BusinessRuleException("Save the obstacle first.");
        }
        limit(user, "FOLLOW_UP", context.limitKey());
        LocalDate today = GrowthClock.today(clock, user);
        LocalDate upTo = earliest(context.latest(), context.dreamTarget());
        StringBuilder records = new StringBuilder(context.obstacleText()).append(context.placement()).append(context.helperText());
        records.append("Today: ").append(today).append('\n');
        records.append("The request is ").append(Boolean.TRUE.equals(request.sent()) ? "already sent" : "not sent yet").append('\n');
        records.append("The participant's name: ").append(clip(context.userName())).append('\n');
        GetHelpRules.Facts facts = GetHelpRules.Facts.of(records.toString());
        String window = upTo == null || upTo.isBefore(today) ? " The date must be today or later."
                : " The date must be between " + today + " and " + upTo + ", the date this help protects.";
        String task = "Suggest when the participant should follow up if there is no reply: a date and a one-line reason (think of the "
                + "severity, the date the help protects, and the kind of helper; " + FOLLOW_UP_DAYS + " days is usual), and a polite "
                + "reminder of two or three lines to send then, greeting the helper by name." + window + GROUNDING + answerIn(language);
        Asked<GetHelpDrafts.FollowUpDraft> asked = ask(user, apiKey, language, records.toString(), task, GetHelpDrafts.FollowUpDraft.class);
        GetHelpDrafts.FollowUpDraft draft = asked.value();
        List<RuleResult> rules = new ArrayList<>();
        LocalDate date = date(draft.followUpDate());
        RuleResult inRange = GetHelpRules.dateInRange(date, today, context.dreamTarget(), "followUpDate");
        rules.add(inRange);
        if (!inRange.passed()) {
            date = null;
        }
        rules.add(GetHelpRules.notAfter(date, context.latest(), "followUpDate"));
        List<String> unknown = GetHelpRules.unknownFacts(draft.followUpNote(), facts);
        rules.add(GetHelpRules.facts(unknown, "followUpNote"));
        rules.addAll(GetHelpRules.tone(draft.followUpNote(), "followUpNote"));
        FollowUpSuggestion suggestion = new FollowUpSuggestion(date, clipTo(draft.dateReason(), 300), clipTo(draft.followUpNote(), 1000),
                unknown);
        recordAnswer(user.getId(), "FOLLOW_UP", rules, context.limitKey());
        return new GetHelpAnswer(asked.requestId(), "FOLLOW_UP", List.of(), null, null, null, null, suggestion, rules, "");
    }

    // ---------- CHECK (GA-FR-09, no AI) ----------

    private GetHelpAnswer check(AppUser user, GetHelpAssistRequest request, Context context) {
        List<RuleResult> rules = new ArrayList<>();
        if (request.body() != null) {
            rules.addAll(GetHelpRules.request(request.request()));
            rules.addAll(GetHelpRules.tone(request.body(), "body"));
            rules.addAll(GetHelpRules.greetingAndContact(request.body(), context.partner() == null ? null : context.partner().getName()));
            // D-40-8: facts the assistant could not find in the records must be checked or removed before saving.
            String lower = request.body().toLowerCase(Locale.ROOT);
            List<String> still = Optional.ofNullable(request.flagged()).orElse(List.of()).stream()
                    .filter(item -> item != null && !item.isBlank() && lower.contains(item.toLowerCase(Locale.ROOT)))
                    .toList();
            rules.add(GetHelpRules.facts(still, "body"));
        }
        if (request.followUpDate() != null) {
            LocalDate date = date(request.followUpDate());
            rules.add(GetHelpRules.dateInRange(date, GrowthClock.today(clock, user), context.dreamTarget(), "followUpDate"));
            rules.add(GetHelpRules.notAfter(date, context.latest(), "followUpDate"));
        }
        if (request.handled() != null) {
            rules.add(Objects.requireNonNull(transactions.execute(status -> flowRule(request))));
        }
        record(user.getId(), "CHECK", GetHelpAiEvent.CHECKED, null, context.limitKey());
        for (RuleResult rule : rules) {
            if (!rule.passed()) {
                record(user.getId(), "CHECK", GetHelpAiEvent.CHECK_FAIL, rule.rule(), context.limitKey());
            }
        }
        return new GetHelpAnswer(null, "CHECK", List.of(), null, null, null, null, null, rules, "");
    }

    /** GA-R-10: the obstacle is complete, has a helper, and every person helper handled here got a message or was skipped. */
    private RuleResult flowRule(GetHelpAssistRequest request) {
        if (request.obstacleId() == null) {
            return GetHelpRules.fail("GA-R-10", GetHelpRules.MUST, "Save the obstacle first.", Map.of(), "obstacle");
        }
        Obstacle obstacle = lookup.obstacle(request.obstacleId());
        if (blank(obstacle.getTitle()) || obstacle.getObstacleType() == null
                || (obstacle.placement() == ObstaclePlacement.NONE && obstacle.getObstacleType() != ObstacleType.PARTNER)) {
            return GetHelpRules.fail("GA-R-10", GetHelpRules.MUST, "Give the obstacle a title, a type and the step it blocks.", Map.of(),
                    "obstacle");
        }
        if (obstacle.getHelperLinks().isEmpty()) {
            return GetHelpRules.fail("GA-R-10", GetHelpRules.MUST, "Add at least one helper who could help.", Map.of(), "helpers");
        }
        Map<Long, Helper> linked = obstacle.getHelperLinks().stream()
                .collect(Collectors.toMap(link -> link.getHelper().getId(), link -> link.getHelper(), (first, second) -> first));
        for (GetHelpAssistRequest.Handled handled : request.handled()) {
            Helper helper = linked.get(handled.helperId());
            if (helper != null && helper.getPartner() != null && "TASK".equals(handled.outcome())) {
                return GetHelpRules.fail("GA-R-10", GetHelpRules.MUST, "Write to {name} or skip them on purpose.",
                        Map.of("name", helper.getName()), "helpers");
            }
        }
        return GetHelpRules.pass("GA-R-10", GetHelpRules.MUST, null);
    }

    // ---------- shared ----------

    /** An answer and the usage-log row it was recorded in. */
    record Asked<T>(T value, Long requestId) {
    }

    /** One structured call; an answer in the wrong language is asked for once more (GA-FR-13). */
    private <T> Asked<T> ask(AppUser user, String apiKey, String language, String records, String task, Class<T> type) {
        AiStructuredRequests.Tracked<T> answer = requests.askTracked(user, apiKey, FEATURE, language, records, task, type);
        if (AnswerLanguage.wrong(objectMapper, answer.value(), language)) {
            AiStructuredRequests.Tracked<T> retry = requests.askTracked(user, apiKey, FEATURE, language, records,
                    task + AnswerLanguage.retryInstruction(language), type);
            if (!AnswerLanguage.wrong(objectMapper, retry.value(), language)) {
                answer = retry;
            }
        }
        return new Asked<>(answer.value(), answer.usage().getId());
    }

    /** GA-NFR-02: at most four calls per mode, per obstacle (or dialog run), per day. */
    private void limit(AppUser user, String mode, String key) {
        Instant dayStart = LocalDate.now(clock).atStartOfDay(clock.getZone()).toInstant();
        long calls = events.countByUserIdAndModeAndLimitKeyAndEventAndCreatedAtGreaterThanEqual(user.getId(), mode, key,
                GetHelpAiEvent.CALLED, dayStart);
        if (calls >= DAILY_CALLS) {
            long retryAfter = Math.max(1, Duration.between(Instant.now(clock), dayStart.plus(Duration.ofDays(1))).toSeconds());
            throw new TooManyRequestsException("You have asked for this suggestion " + DAILY_CALLS + " times today. Fill it in yourself, "
                    + "or try again tomorrow.", retryAfter);
        }
        record(user.getId(), mode, GetHelpAiEvent.CALLED, null, key);
    }

    private void recordAnswer(Long userId, String mode, List<RuleResult> rules, String key) {
        record(userId, mode, GetHelpAiEvent.SHOWN, null, key);
        for (RuleResult rule : rules) {
            if (!rule.passed()) {
                record(userId, mode, GetHelpAiEvent.ANSWER_FAIL, rule.rule(), key);
            }
        }
    }

    private void record(Long userId, String mode, String event, @Nullable String rule, String key) {
        events.save(GetHelpAiEvent.builder().userId(userId).mode(mode).event(event).rule(rule)
                .limitKey(key.length() > 80 ? key.substring(0, 80) : key).createdAt(clock.instant()).build());
    }

    private static GetHelpAnswer questions(String mode, List<String> questions) {
        return new GetHelpAnswer(null, mode, questions, null, null, null, null, null, List.of(), "");
    }

    /** D-40-10: crisis wording in anything the participant typed gets the safety response, never Claude. */
    private boolean crisisIn(GetHelpAssistRequest request) {
        List<String> texts = new ArrayList<>(Arrays.asList(request.description(), request.title(), request.request()));
        request.answerList().forEach(answer -> texts.add(answer.answer()));
        return texts.stream().filter(Objects::nonNull).anyMatch(AiSafety::looksLikeCrisis);
    }

    private GetHelpAnswer crisis(AppUser user, String mode, String language) {
        boolean coachAlerted = alerts.raise(user.getId());
        usageLogRepository.save(AiUsage.entry(user, FEATURE, null, 0, 0, AiOutcome.CRISIS_HANDLED));
        return new GetHelpAnswer(null, "CRISIS", List.of(), null, null, null, null, null, List.of(),
                AiSafety.crisisReply(language, settingsService.current().getHelpLines(), coachAlerted));
    }

    private static void appendAnswers(StringBuilder records, List<GetHelpAssistRequest.Answer> answers) {
        if (answers.isEmpty()) {
            return;
        }
        records.append("The participant's answers to earlier questions:\n");
        answers.forEach(item -> records.append("- Q: ").append(clip(item.question())).append("\n  A: ")
                .append(AiContextBuilder.clipLong(item.answer())).append('\n'));
    }

    private static List<String> cleanQuestions(@Nullable List<String> questions) {
        return Optional.ofNullable(questions).orElse(List.of()).stream()
                .filter(question -> question != null && !question.isBlank())
                .map(question -> clipTo(question, 300))
                .limit(3)
                .toList();
    }

    private static String answerIn(String language) {
        return " Answer in " + ("km".equals(language) ? "Khmer" : "English") + ".";
    }

    @Nullable
    private static LocalDate date(@Nullable String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        try {
            return LocalDate.parse(value.trim());
        } catch (DateTimeParseException exception) {
            return null;
        }
    }

    @Nullable
    private static LocalDate earliest(@Nullable LocalDate first, @Nullable LocalDate second) {
        if (first == null) {
            return second;
        }
        return second == null || first.isBefore(second) ? first : second;
    }

    @Nullable
    private static Long positive(@Nullable Long value) {
        return value == null || value <= 0 ? null : value;
    }

    private static String upper(@Nullable String value) {
        return value == null ? "" : value.trim().toUpperCase(Locale.ROOT);
    }

    private static boolean blank(@Nullable String value) {
        return value == null || value.isBlank();
    }

    private static int words(String text) {
        return text.isBlank() ? 0 : text.trim().split("\\s+").length;
    }

    private static String dated(String label, @Nullable LocalDate date) {
        return date == null ? "" : label + date;
    }

    private static String clip(@Nullable String value) {
        return value == null ? "" : AiContextBuilder.clip(value);
    }

    private static String clipTo(@Nullable String value, int max) {
        if (value == null) {
            return "";
        }
        String trimmed = value.trim();
        return trimmed.length() <= max ? trimmed : trimmed.substring(0, max - 3) + "...";
    }
}
