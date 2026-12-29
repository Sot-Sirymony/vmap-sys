package com.visionmapping.service.ai;

import com.visionmapping.dto.request.AiChatRequest;
import com.visionmapping.dto.request.AiRatingRequest;
import com.visionmapping.dto.response.AiChatTurnResponse;
import com.visionmapping.dto.response.AiConversationResponse;
import com.visionmapping.dto.response.AiMessageResponse;
import com.visionmapping.entity.AiConversation;
import com.visionmapping.entity.AiMessage;
import com.visionmapping.entity.AiSettings;
import com.visionmapping.entity.AiUsageLog;
import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.enums.AiMessageRole;
import com.visionmapping.entity.enums.AiOutcome;
import com.visionmapping.entity.enums.AiSafetyFlag;
import com.visionmapping.exception.AiUnavailableException;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.exception.ResourceNotFoundException;
import com.visionmapping.repository.AiConversationRepository;
import com.visionmapping.repository.AiMessageRepository;
import com.visionmapping.repository.AiUsageLogRepository;
import com.visionmapping.service.AiSettingsService;
import com.visionmapping.service.ai.assistant.AssistantScope;
import com.visionmapping.service.ai.assistant.AssistantToolLoop;
import com.visionmapping.service.support.EntityLookup;
import com.visionmapping.util.Copies;
import java.math.BigDecimal;
import java.time.Clock;
import java.util.ArrayList;
import java.util.List;
import java.util.function.BiConsumer;
import java.util.function.Consumer;
import java.util.function.Supplier;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * V9 Phase 3: the Dream Coach chat. Each message goes through the safety layer
 * (consent, budget, daily limit, crisis check), then Claude, then is logged
 * (AI-NFR-14) and saved to the participant's history (AI-FR-25). Nothing is
 * saved when Claude cannot be reached, so a failed send can simply be retried.
 * Phase 4 adds the page's context (AI-FR-01) and streaming (AI-NFR-01).
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class DreamCoachService {

    public static final String FEATURE = "DREAM_COACH_CHAT";
    /** Earlier messages sent with each request; older ones stay in the history only. */
    static final int HISTORY_TURNS = 20;
    private static final BigDecimal ALERT_SHARE = new BigDecimal("0.80");

    private final EntityLookup lookup;
    private final AiAccessService accessService;
    private final AiSettingsService aiSettingsService;
    private final AiSafetyAlertService alertService;
    private final AiConversationRepository conversationRepository;
    private final AiMessageRepository messageRepository;
    private final AiUsageLogRepository usageLogRepository;
    private final ClaudeClient claudeClient;
    private final AiContextBuilder contextBuilder;
    private final PlanAssistantService planAssistant;
    private final PageAssistantService pageAssistant;
    private final PlanSessionGuard sessionGuard;
    private final Clock clock;
    private final TransactionTemplate transactions;
    private final AssistantToolLoop assistantLoop;
    private final com.visionmapping.service.ai.assistant.AssistantHistoryService assistantHistory;

    @Transactional(readOnly = true)
    /**
     * V33 (D-33-11): which conversations the list shows. A page tag with no dream
     * gives the page assistant's (AH-FR-11), a review tag a week's review with the
     * assistant (V84, FR-84-17); a dream and a section give the plan
     * assistant's (PB-FR-50); otherwise the Dream Coach's own.
     */
    public List<AiConversationResponse> listConversations(@Nullable Long dreamId, @Nullable String section) {
        if (dreamId == null && section != null
                && (section.startsWith(PageAssistantService.SECTION_PREFIX) || section.startsWith(REVIEW_PREFIX))) {
            return pageConversations(section);
        }
        return dreamId != null && section != null ? conversations(dreamId, section) : conversations();
    }

    public List<AiConversationResponse> conversations() {
        return conversationRepository.findByUser_IdOrderByUpdatedAtDesc(lookup.userId()).stream()
                .map(conversation -> toResponse(conversation, null))
                .toList();
    }

    /** V15 (AH-FR-11): the page assistant's conversations for one page tag, such as PAGE:OBSTACLES:12. */
    @Transactional(readOnly = true)
    public List<AiConversationResponse> pageConversations(String section) {
        return conversationRepository.findByUser_IdAndDreamIdIsNullAndSectionKeyOrderByUpdatedAtDesc(lookup.userId(), section)
                .stream()
                .map(conversation -> toResponse(conversation, null))
                .toList();
    }

    /** V15 (AH-FR-11): the conversation tag for a page assistant request: the page, and the open item if any. */
    static String pageSection(com.visionmapping.dto.request.PageAssistantRequest request) {
        return PageAssistantService.SECTION_PREFIX + request.page() + (request.itemId() == null ? "" : ":" + request.itemId());
    }

    /** V11 (PB-FR-50): the plan assistant's conversations for one of the participant's dreams and one section. */
    @Transactional(readOnly = true)
    public List<AiConversationResponse> conversations(Long dreamId, String section) {
        return conversationRepository.findByUser_IdAndDreamIdAndSectionKeyOrderByUpdatedAtDesc(lookup.userId(), dreamId, section)
                .stream()
                .map(conversation -> toResponse(conversation, null))
                .toList();
    }

    @Transactional(readOnly = true)
    public AiConversationResponse conversation(Long id) {
        AiConversation conversation = owned(id);
        return toResponse(conversation,
                messageRepository.findByConversation_IdOrderByIdAsc(id).stream().map(DreamCoachService::toResponse).toList(),
                // V84 (FR-84-07): the assistant's lines and cards of each reply, so a reload shows them again.
                assistantHistory.turns(id));
    }

    private static AiConversationResponse toResponse(AiConversation conversation, List<AiMessageResponse> messages) {
        return toResponse(conversation, messages, java.util.Map.of());
    }

    private static AiConversationResponse toResponse(AiConversation conversation, List<AiMessageResponse> messages,
                                                     java.util.Map<Long, com.visionmapping.dto.response.AssistantResponses.AssistantTurn> assistant) {
        return new AiConversationResponse(conversation.getId(), conversation.getTitle(), conversation.getUpdatedAt(), messages,
                conversation.getDreamId(), conversation.getSectionKey(), assistant);
    }

    /** AI-FR-25: a participant may delete a conversation; the usage log keeps no text, so it stays. */
    @Transactional
    public void delete(Long id) {
        conversationRepository.delete(owned(id));
    }

    /** Clears the whole Dream Coach history of the signed-in person; nothing else is touched. */
    @Transactional
    public void deleteAll() {
        conversationRepository.deleteAll(conversationRepository.findByUser_IdOrderByUpdatedAtDesc(lookup.userId()));
    }

    @Transactional
    public AiMessageResponse rate(Long messageId, AiRatingRequest request) {
        AiMessage message = messageRepository.findById(messageId)
                .filter(found -> found.getUser().getId().equals(lookup.userId()))
                .orElseThrow(() -> new ResourceNotFoundException("Message not found: " + messageId));
        AiUsageLog usage = message.getUsageLog();
        if (message.getRole() != AiMessageRole.ASSISTANT || usage == null) {
            throw new BusinessRuleException("Only a reply of the assistant can be rated.");
        }
        usage.setRating(request.rating() == 0 ? null : request.rating());
        usage.setRatingComment(request.rating() == 0 || request.comment() == null || request.comment().isBlank()
                ? null : request.comment().trim());
        return toResponse(message);
    }

    /**
     * Everything a reply needs, gathered on the request thread: the checks
     * (consent, budget, daily limit), the conversation and the context. A
     * streamed reply then runs on another thread without the security context.
     */
    public record Prepared(AppUser user, String apiKey, String model, BigDecimal budget, String helpLines,
                           Long conversationId, String text, String language, String system,
                           List<ClaudeClient.Turn> turns, List<String> sources, boolean crisis,
                           String feature, Long dreamId, String section, String planSessionKey,
                           // V83: the person's sign-in, so the assistant's tools run as them on the stream's thread.
                           org.springframework.security.core.@Nullable Authentication authentication,
                           // V84: the page, form or weekly review the message was sent from.
                           AssistantScope scope) {
        public Prepared {
            turns = Copies.list(turns);
            sources = Copies.list(sources);
        }

        /** V83 (D-83-7): the same message, logged under another feature. */
        public Prepared withFeature(String other) {
            return new Prepared(user, apiKey, model, budget, helpLines, conversationId, text, language, system, turns,
                    sources, crisis, other, dreamId, section, planSessionKey, authentication, scope);
        }

    }

    @Transactional(readOnly = true)
    public Prepared prepare(AiChatRequest request) {
        return prepare(request, false);
    }

    private Prepared prepare(AiChatRequest request, boolean resuming) {
        AppUser user = lookup.currentUser();
        org.springframework.security.core.Authentication authentication =
                org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication();
        // V11 Phase 7: a plan assistant message is about one section of one of the participant's dreams.
        boolean assistant = request.section() != null;
        // V15 Phase 1: a page assistant message is about one area of one of the five pages.
        com.visionmapping.dto.request.PageAssistantRequest pageRequest = assistant ? null : request.pageRequest();
        if (pageRequest != null) {
            // AH-NFR-07: ownership first, so another user's obstacle or message answers 404 whether or not AI is available.
            pageAssistant.checkOwnership(pageRequest);
        }
        if (assistant) {
            if (request.surface() == null || request.dreamId() == null) {
                throw new BusinessRuleException("Open a dream to use the assistant.");
            }
            // V10 (SEC-01-02): ownership first, so another user's dream answers 404 whether or not AI is available.
            lookup.dream(request.dreamId());
        }
        AiConversation existing = request.conversationId() == null ? null : owned(request.conversationId());
        Long conversationId = existing == null ? null : existing.getId();
        AssistantScope scope = assistant || pageRequest != null ? AssistantScope.CHAT : scope(user, request, existing);
        String feature = assistant ? PlanAssistantService.CHAT_FEATURE : pageRequest != null ? PageAssistantService.CHAT_FEATURE : FEATURE;
        // V84 (D-84-7): one weekly review with the assistant counts as one message, up to REVIEW_TURNS of the person's turns.
        boolean reviewTurn = !resuming && scope.reviewWeek() != null && existing != null
                && messageRepository.countByConversation_IdAndRole(existing.getId(), AiMessageRole.USER) < REVIEW_TURNS;
        if (reviewTurn) {
            feature = AiAccessService.ASSISTANT_REVIEW_TURN_FEATURE;
        }
        Long dreamId = assistant ? request.dreamId() : null;
        String section = assistant ? request.section() : pageRequest != null ? pageSection(pageRequest)
                : scope.reviewWeek() != null ? REVIEW_PREFIX + scope.reviewWeek() : null;
        // V15 (AH-FR-57): a page assistant message also needs its page switched on.
        String apiKey = pageRequest != null ? accessService.requireAvailable(user, pageRequest.page())
                : resuming || reviewTurn ? accessService.requireAvailableToResume(user) : accessService.requireAvailable(user);
        String language = request.language() == null ? "en" : request.language();
        String text = request.message().trim();
        AiSettings settings = aiSettingsService.current();
        if (AiSafety.looksLikeCrisis(text)) {
            return new Prepared(user, apiKey, settings.getModel(), settings.getMonthlyBudgetUsd(), settings.getHelpLines(),
                    conversationId, text, language, null, List.of(), List.of(), true, feature, dreamId, section, null,
                    authentication, scope);
        }
        String contextText;
        List<String> sources;
        if (assistant && "BUILDER".equals(request.surface())) {
            // PB-NFR-03: after the crisis check, so a crisis message is never held back by the limit.
            sessionGuard.use(user.getId(), request.dreamId());
        }
        if (pageRequest != null) {
            // Section B of BRD 15: only what the page may read, with the page's own guard rules.
            PageAssistantService.ChatContext context = pageAssistant.chatContext(user, pageRequest);
            contextText = context.text();
            sources = context.sources();
        } else if (assistant) {
            // PB-NFR-12: only the section's items, never the wider records the Dream Coach reads.
            PlanAssistantService.ChatContext context = planAssistant.chatContext(user, request.dreamId(), request.surface(),
                    request.section(), request.itemRef());
            contextText = context.text();
            sources = context.sources();
        } else {
            AiContextBuilder.AiContext context = contextBuilder.build(user,
                    new AiContextBuilder.Focus(request.page(), request.dreamId(), request.moduleNumber()), language);
            contextText = context.text();
            sources = context.sources();
            com.visionmapping.dto.request.PageAssistantRequest focus = request.focusRequest();
            // V84 (FR-84-20): the one Assistant also reads the page it was opened on, with the page's own guard rules.
            if (focus != null && AssistantToolLoop.MODE_PAGE.equals(scope.mode()) && !accessService.pageOff(user, focus.page())) {
                PageAssistantService.ChatContext page = pageAssistant.chatContext(user, focus);
                contextText = contextText + "\n\nThe page on screen:\n" + page.text();
                sources = java.util.stream.Stream.concat(sources.stream(), page.sources().stream()).distinct().toList();
            }
        }
        List<ClaudeClient.Turn> turns = new ArrayList<>(conversationId == null ? List.of() : history(conversationId));
        turns.add(new ClaudeClient.Turn(true, text));
        String system = CoachingGuidelines.system(language, firstName(user.getFullName()), settings.getCoachingGuidelines())
                + "\n\n" + CoachingGuidelines.REPLY_FORMAT + "\n\n" + contextText;
        if (scope.toolsOff() && assistantLoop.active(user, FEATURE)) {
            system = system + "\n\n" + TOOLS_OFF;
        }
        // V15 (AH-NFR-02): page assistant answers use the simple-task model where the admin has set one.
        String model = pageRequest != null && settings.getPlanModel() != null ? settings.getPlanModel() : settings.getModel();
        return new Prepared(user, apiKey, model, settings.getMonthlyBudgetUsd(), settings.getHelpLines(),
                conversationId, text, language, system, List.copyOf(turns), sources, false, feature, dreamId, section,
                PlanSessionContext.current(), authentication, scope);
    }

    /** The person turned "Work with my plan" off: they get the coach, who points them to the switch for a change. */
    static final String TOOLS_OFF = "The person has turned off \"Work with my plan\" for this message, so you cannot look up "
            + "or change their plan now. If they ask you to add, change, archive or restore something, say in one line that "
            + "they can turn on \"Work with my plan\" to make this change, and never say it is done.";

    /** V84: a weekly review conversation's tag: REVIEW:WEEKLY: and the Monday of the week. */
    public static final String REVIEW_PREFIX = "REVIEW:WEEKLY:";
    /** V84 (D-84-7): the person's turns one weekly review counts as one message for. */
    static final int REVIEW_TURNS = 12;

    /**
     * V84: where the message was sent from. A weekly review conversation stays a
     * review, also for the reply after an approval; a review needs the
     * assistant's tools (FR-84-12); a page focus is checked for ownership first.
     */
    private AssistantScope scope(AppUser user, AiChatRequest request, @Nullable AiConversation existing) {
        String week = request.reviewWeek();
        if (existing != null && existing.getSectionKey() != null && existing.getSectionKey().startsWith(REVIEW_PREFIX)) {
            week = existing.getSectionKey().substring(REVIEW_PREFIX.length());
        }
        if (week != null) {
            try {
                java.time.LocalDate.parse(week);
            } catch (java.time.format.DateTimeParseException invalid) {
                throw new BusinessRuleException("Choose the week to review.");
            }
            if (!assistantLoop.active(user, FEATURE)) {
                throw new BusinessRuleException("Review my week needs the Assistant. Ask your admin to turn its tools on.");
            }
            return AssistantScope.review(week);
        }
        if (Boolean.FALSE.equals(request.useTools())) {
            return AssistantScope.COACH;
        }
        if (request.focusPage() == null) {
            return AssistantScope.CHAT;
        }
        com.visionmapping.dto.request.PageAssistantRequest focus = request.focusRequest();
        if (focus != null) {
            // AH-NFR-07: another person's obstacle or message answers 404, as on the page assistant.
            pageAssistant.checkOwnership(focus);
        }
        return AssistantScope.page(request.focusPage(), request.formFields());
    }

    public AiChatTurnResponse send(AiChatRequest request) {
        Prepared prepared = prepare(request);
        if (prepared.crisis()) {
            return crisisTurn(prepared);
        }
        if (usesTools(prepared)) {
            return withTools(prepared, null, text -> { }, (name, data) -> { });
        }
        return complete(prepared, call(prepared,
                () -> claudeClient.send(prepared.apiKey(), prepared.model(), prepared.system(), prepared.turns())));
    }

    /** AI-NFR-01: like send, but passes each piece of the reply to onText as it arrives. */
    public AiChatTurnResponse stream(Prepared prepared, Consumer<String> onText) {
        return stream(prepared, onText, (name, data) -> { });
    }

    /**
     * V83 (FR-83-22): with the assistant's tools, onEvent also gets a "tool"
     * event as each lookup starts and an "approval" event for each change card.
     */
    public AiChatTurnResponse stream(Prepared prepared, Consumer<String> onText, BiConsumer<String, Object> onEvent) {
        if (prepared.crisis()) {
            return crisisTurn(prepared);
        }
        if (usesTools(prepared)) {
            MarkerFilter filter = new MarkerFilter(onText);
            AiChatTurnResponse turn = withTools(prepared, null, filter, onEvent);
            filter.finish();
            return turn;
        }
        // Holds back the start of the reply until it is clear it is not the crisis marker.
        MarkerFilter filter = new MarkerFilter(onText);
        ClaudeClient.Reply reply = call(prepared,
                () -> claudeClient.stream(prepared.apiKey(), prepared.model(), prepared.system(), prepared.turns(), filter));
        filter.finish();
        return complete(prepared, reply);
    }

    /** The tools are on for the person and they did not turn "Work with my plan" off for this message. */
    private boolean usesTools(Prepared prepared) {
        return !prepared.scope().toolsOff() && assistantLoop.active(prepared.user(), prepared.feature());
    }

    /**
     * V83 (FR-83-01): the reply with tools. The person's message is logged once
     * under ASSISTANT_TOOLS with the tokens of every request in the loop (D-83-7).
     */
    private AiChatTurnResponse withTools(Prepared prepared, AssistantToolLoop.@Nullable Resume resume,
                                         Consumer<String> onText, BiConsumer<String, Object> onEvent) {
        // V84 (D-84-7): a later turn of a weekly review keeps its own uncounted feature.
        Prepared tooled = resume == null && !AiAccessService.ASSISTANT_REVIEW_TURN_FEATURE.equals(prepared.feature())
                ? prepared.withFeature(AssistantToolLoop.FEATURE) : prepared;
        AssistantToolLoop.Outcome outcome;
        try {
            outcome = assistantLoop.run(tooled, resume, onText, onEvent);
        } catch (AiUnavailableException exception) {
            usageLogRepository.save(log(tooled, tooled.model(), 0, 0, AiOutcome.ERROR));
            throw exception;
        }
        AiChatTurnResponse turn = complete(tooled, outcome.reply());
        var assistant = assistantLoop.record(prepared.user().getId(), outcome, turn, resume);
        assistant.approvals().forEach(approval -> onEvent.accept("approval", approval));
        if (assistant.batch() != null) {
            onEvent.accept("batch", assistant.batch());
        }
        return turn.withAssistant(assistant);
    }

    /**
     * V83 (FR-83-09): the assistant's next reply once the person answered every
     * change card of a reply. text ("Approved: ..." or "Not this: ...") is saved
     * as their message, and the reply does not count toward the daily limit.
     */
    public AiChatTurnResponse resume(Long conversationId, String text, String language, AssistantToolLoop.Resume resume) {
        AiChatRequest request = new AiChatRequest(conversationId, text, language, null, null, null, null, null, null,
                null, null, null, null);
        Prepared prepared = java.util.Objects.requireNonNull(transactions.execute(status -> prepare(request, true)))
                .withFeature(AiAccessService.ASSISTANT_RESUME_FEATURE);
        if (prepared.crisis()) {
            return crisisTurn(prepared);
        }
        if (!assistantLoop.active(prepared.user(), prepared.feature())) {
            return complete(prepared, call(prepared,
                    () -> claudeClient.send(prepared.apiKey(), prepared.model(), prepared.system(), prepared.turns())));
        }
        return withTools(prepared, resume, ignored -> { }, (name, data) -> { });
    }

    /** Runs one request to Claude, logging it as an error when Claude is unavailable. */
    private ClaudeClient.Reply call(Prepared prepared, Supplier<ClaudeClient.Reply> request) {
        try {
            return request.get();
        } catch (AiUnavailableException exception) {
            usageLogRepository.save(log(prepared, prepared.model(), 0, 0, AiOutcome.ERROR));
            throw exception;
        }
    }

    private AiChatTurnResponse crisisTurn(Prepared prepared) {
        return transactions.execute(status -> {
            boolean coachAlerted = alertService.raise(prepared.user().getId());
            AiUsageLog usage = usageLogRepository.save(log(prepared, null, 0, 0, AiOutcome.CRISIS_HANDLED));
            return saveTurn(prepared, AiSafety.crisisReply(prepared.language(), prepared.helpLines(), coachAlerted),
                    AiSafetyFlag.CRISIS, usage, List.of());
        });
    }

    private AiChatTurnResponse complete(Prepared prepared, ClaudeClient.Reply reply) {
        String language = prepared.language();
        BigDecimal spentBefore = accessService.spendThisMonth();
        AiChatTurnResponse turn = transactions.execute(status -> {
            String content = reply.text();
            AiSafetyFlag flag = null;
            AiOutcome outcome = reply.refused() ? AiOutcome.REFUSED : reply.cutShort() ? AiOutcome.CUT_SHORT : AiOutcome.OK;
            if (reply.refused() || content.isBlank()) {
                content = "km".equals(language)
                        ? "ខ្ញុំមិនអាចជួយរឿងនោះបានទេ។ សូមសាកសួរតាមវិធីផ្សេង ឬនិយាយជាមួយគ្រូណែនាំរបស់អ្នក។"
                        : "I can't help with that one. Try asking another way, or talk to your coach.";
            } else if (AiSafety.markedCrisis(content)) {
                flag = AiSafetyFlag.CRISIS;
                boolean coachAlerted = alertService.raise(prepared.user().getId());
                content = AiSafety.withoutMarker(content) + "\n\n" + AiSafety.crisisReply(language, prepared.helpLines(), coachAlerted);
            }
            AiUsageLog usage = usageLogRepository.save(log(prepared, reply.model(), reply.inputTokens(), reply.outputTokens(), outcome));
            return saveTurn(prepared, content, flag, usage, prepared.sources());
        });
        warnNearBudget(spentBefore, prepared.budget());
        return turn;
    }

    /** Passes text through once it cannot be the start of {@link AiSafety#MARKER}; drops the marker itself. */
    private static final class MarkerFilter implements Consumer<String> {

        private final Consumer<String> target;
        private final StringBuilder held = new StringBuilder();
        private boolean decided;

        MarkerFilter(Consumer<String> target) {
            this.target = target;
        }

        @Override
        public void accept(String text) {
            if (decided) {
                target.accept(text);
                return;
            }
            held.append(text);
            String start = held.toString().stripLeading();
            if (start.length() < AiSafety.MARKER.length() && AiSafety.MARKER.startsWith(start)) {
                return;
            }
            decided = true;
            String rest = start.startsWith(AiSafety.MARKER) ? start.substring(AiSafety.MARKER.length()).stripLeading() : held.toString();
            if (!rest.isEmpty()) {
                target.accept(rest);
            }
        }

        void finish() {
            if (!decided && !held.toString().isBlank() && !AiSafety.MARKER.startsWith(held.toString().strip())) {
                target.accept(held.toString());
            }
        }
    }

    private AiChatTurnResponse saveTurn(Prepared prepared, String replyText, AiSafetyFlag flag, AiUsageLog usage, List<String> sources) {
        AppUser user = prepared.user();
        String text = prepared.text();
        // PB-FR-50: a new plan assistant conversation is tagged with its dream and section.
        AiConversation conversation = prepared.conversationId() == null
                ? conversationRepository.save(AiConversation.builder().user(user).title(title(text))
                        .dreamId(prepared.dreamId()).sectionKey(prepared.section()).build())
                : conversationRepository.findById(prepared.conversationId()).orElseThrow();
        AiMessage asked = messageRepository.save(AiMessage.builder()
                .user(user).conversation(conversation).role(AiMessageRole.USER).content(text).safetyFlag(flag).build());
        AiMessage answered = messageRepository.save(AiMessage.builder()
                .user(user).conversation(conversation).role(AiMessageRole.ASSISTANT).content(replyText)
                .safetyFlag(flag).usageLog(usage)
                .contextSources(sources.isEmpty() ? null : String.join(",", sources)).build());
        // Moves the conversation to the top of the list.
        conversation.setUpdatedAt(clock.instant().truncatedTo(java.time.temporal.ChronoUnit.MICROS));
        conversationRepository.saveAndFlush(conversation);
        return new AiChatTurnResponse(conversation.getId(), conversation.getTitle(), toResponse(asked), toResponse(answered));
    }

    private List<ClaudeClient.Turn> history(Long conversationId) {
        List<AiMessage> messages = messageRepository.findByConversation_IdOrderByIdAsc(conversationId);
        List<AiMessage> recent = messages.subList(Math.max(0, messages.size() - HISTORY_TURNS), messages.size());
        // The API expects the conversation to open with the participant.
        int start = 0;
        while (start < recent.size() && recent.get(start).getRole() == AiMessageRole.ASSISTANT) {
            start++;
        }
        return recent.subList(start, recent.size()).stream()
                .map(message -> new ClaudeClient.Turn(message.getRole() == AiMessageRole.USER, message.getContent()))
                .toList();
    }

    private void warnNearBudget(BigDecimal spentBefore, BigDecimal budget) {
        BigDecimal threshold = budget.multiply(ALERT_SHARE);
        if (spentBefore.compareTo(threshold) < 0 && accessService.spendThisMonth().compareTo(threshold) >= 0) {
            log.warn("AI spend this month has passed 80% of the ${} budget.", budget);
        }
    }

    private static AiUsageLog log(Prepared prepared, String model, long inputTokens, long outputTokens, AiOutcome outcome) {
        AiUsageLog entry = AiUsage.entry(prepared.user(), prepared.feature(), model, inputTokens, outputTokens, outcome);
        // PB-FR-36: a streamed answer is logged on another thread, so the session key travels with the request.
        entry.setPlanSessionKey(prepared.planSessionKey());
        return entry;
    }

    private AiConversation owned(Long id) {
        return conversationRepository.findById(id)
                .filter(found -> found.getUser().getId().equals(lookup.userId()))
                .orElseThrow(() -> new ResourceNotFoundException("Conversation not found: " + id));
    }

    static AiMessageResponse toResponse(AiMessage message) {
        return new AiMessageResponse(message.getId(), message.getRole(), message.getContent(), message.getSafetyFlag(),
                message.getUsageLog() == null ? null : message.getUsageLog().getRating(), message.getCreatedAt(),
                message.getContextSources() == null ? List.of() : List.of(message.getContextSources().split(",")));
    }

    private static String title(String text) {
        String line = text.lines().findFirst().orElse(text).trim();
        return line.length() <= 60 ? line : line.substring(0, 57) + "...";
    }

    private static String firstName(String fullName) {
        String trimmed = fullName == null ? "" : fullName.trim();
        int space = trimmed.indexOf(' ');
        return space < 0 ? trimmed : trimmed.substring(0, space);
    }
}
