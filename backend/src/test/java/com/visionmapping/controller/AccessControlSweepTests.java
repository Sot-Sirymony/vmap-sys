package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.visionmapping.entity.AiConversation;
import com.visionmapping.entity.AiMessage;
import com.visionmapping.entity.AiUsageLog;
import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.ChainWeekAction;
import com.visionmapping.entity.CoachComment;
import com.visionmapping.entity.enums.AiMessageRole;
import com.visionmapping.entity.enums.AiOutcome;
import com.visionmapping.entity.enums.CoachCommentTarget;
import com.visionmapping.repository.AiConversationRepository;
import com.visionmapping.repository.AiMessageRepository;
import com.visionmapping.repository.AiUsageLogRepository;
import com.visionmapping.repository.AppUserRepository;
import com.visionmapping.repository.ChainWeekActionRepository;
import com.visionmapping.repository.CoachCommentRepository;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeSet;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestInstance;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.web.servlet.mvc.method.RequestMappingInfo;
import org.springframework.web.servlet.mvc.method.annotation.RequestMappingHandlerMapping;
import tools.jackson.databind.ObjectMapper;

/**
 * V10 (SEC-01-08, SAC-04): every endpoint, read from Spring's own route table,
 * is tried three ways and must refuse each:
 *
 * <ol>
 *   <li>with no token: 401, unless it is on the public list;</li>
 *   <li>as a plain user on /api/admin/** or /api/coach/**: 403;</li>
 *   <li>as user B on a record that belongs to user A: 404, the same answer as a
 *       record that does not exist (SEC-01-02).</li>
 * </ol>
 *
 * Because the routes come from the running app, a new endpoint is checked
 * automatically. A new endpoint whose path holds an ID this test does not know
 * how to fill makes the test fail until it is added to {@link #idFor} or, with
 * a reason, to {@link #NOT_A_RECORD_ID}.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
class AccessControlSweepTests {

    /** Endpoints anyone may call. Everything else must answer 401 without a token. */
    private static final Set<String> PUBLIC = Set.of(
            "GET /api/health",
            "POST /api/auth/register",
            "POST /api/auth/login",
            "POST /api/auth/refresh",
            "POST /api/auth/logout",
            "POST /api/auth/forgot-password",
            "POST /api/auth/reset-password",
            // V114: says only whether a reset link still works.
            "POST /api/auth/reset-password/check",
            // V23: an invited person has no token yet; the invitation link is their credential.
            "POST /api/auth/invitation/check",
            "POST /api/auth/invitation/accept",
            // V24: the sign-in pages read the allowed methods before anyone signs in.
            "GET /api/auth/sign-in-methods",
            // V14: Google sign-in happens before the person has a token.
            "GET /api/auth/oauth/google/status",
            "GET /api/auth/oauth/google/authorize-url",
            "GET /api/auth/oauth/google/callback",
            "POST /api/auth/oauth/google/exchange",
            "POST /api/auth/oauth/google/link",
            // V21: the second step of signing in happens before a session exists.
            "POST /api/auth/two-factor/verify",
            "POST /api/auth/two-factor/resend",
            // V91: signing in with a fingerprint or face device happens before a session exists.
            "POST /api/auth/biometric/options",
            "POST /api/auth/biometric/verify",
            // V93: email sign-in happens before a session exists; the link, code or question token is the key.
            "POST /api/auth/email/first-answer",
            "POST /api/auth/email/request",
            "POST /api/auth/email/code",
            "POST /api/auth/email/link/check",
            "POST /api/auth/email/link",
            "GET /api/ui-text",
            "GET /api/shared-plans/{token}",
            "GET /api/public/reports/{token}",
            "GET /api/public/reports/{token}.pdf",
            // V87: a reminder's link is its own proof, for one item of one person (FR-87-12, D-87-2).
            "GET /api/public/reminder-links/{token}",
            "POST /api/public/reminder-links/{token}",
            "POST /api/public/reminder-links/{token}/undo",
            "GET /api/public/reminder-links/{token}/unsubscribe",
            "POST /api/public/reminder-links/{token}/unsubscribe",
            // V73: a one-time download link from Claude is its own proof.
            "GET /api/connector/downloads/{token}");

    /**
     * Paths whose variable is not another user's record, so the cross-user
     * check does not apply. Each has the reason it is safe.
     */
    private static final Map<String, String> NOT_A_RECORD_ID = Map.ofEntries(
            Map.entry("/api/verses/proverbs/{chapter}", "Bible text everyone may read (V136)"),
            Map.entry("/api/modules/{number}", "module content is shared program content; the completion is the caller's own"),
            Map.entry("/api/modules/{number}/completion", "always writes the caller's own completion for that module"),
            Map.entry("/api/ai/modules/{number}/help", "helps with the caller's own module work"),
            Map.entry("/api/attitude-checkins/{date}", "always the caller's own check-in for that date"),
            Map.entry("/api/daily-log/{date}", "always the caller's own Daily Log day for that date (V66)"),
            Map.entry("/api/daily-log/top-three/{date}/score", "only scores an item in the caller's own top 3 for that date (V66)"),
            Map.entry("/api/growth/chain-plans/{chainKey}", "always writes the caller's own plan for that chain (V66)"),
            Map.entry("/api/growth/entry-tasks/{kind}", "always the caller's own entries of that kind (V107)"),
            Map.entry("/api/current-situation/parts/{part}", "always the caller's own situation (V134)"),
            Map.entry("/api/growth/monthly/{month}/vision", "always the caller's own vision check for that month (V67)"),
            Map.entry("/api/growth/monthly/{month}/focus", "always the caller's own focus for that month (V67)"),
            Map.entry("/api/shared-plans/{token}", "public by design; the 256-bit token is the key (PlanShareFlowTests)"),
            Map.entry("/api/connector/requests/{key}", "a 256-bit Allow-Claude request key, owned by nobody until allowed (ClaudeConnectorFlowTests)"),
            Map.entry("/api/connector/requests/{key}/approve", "a 256-bit request key; allowing binds the request to the caller (ClaudeConnectorFlowTests)"),
            Map.entry("/api/connector/requests/{key}/deny", "a 256-bit request key; cancelling ends it for everyone (ClaudeConnectorFlowTests)"),
            Map.entry("/api/connector/grants/{id}", "another user's connection answers 404 (ClaudeConnectorFlowTests.disconnect...)"),
            Map.entry("/api/connector/grants/{id}/reflections", "another user's connection answers 404 (ClaudeConnectorV73FlowTests.reflections...)"),
            Map.entry("/api/connector/grants/{id}/sharing", "another user's connection answers 404 (ClaudeConnectorV74FlowTests.stopSwitches...)"),
            Map.entry("/api/connector/grants/{id}/criticism", "another user's connection answers 404 (ClaudeConnectorV74FlowTests.stopSwitches...)"),
            Map.entry("/api/connector/grants/{id}/situation", "another user's connection answers 404 (ClaudeConnectorV150FlowTests.mySituation...)"),
            Map.entry("/api/connector/downloads/{token}", "public by design; a one-time 256-bit token is the key (ClaudeConnectorV73FlowTests.files...)"),
            Map.entry("/api/connector/changes/{id}/undo", "another user's connector change answers 404 (ClaudeConnectorEditFlowTests.changesAreUndone...)"),
            Map.entry("/api/assistant/batches/{id}", "another user's batch answers 404 (PlanBatchFlowTests.anotherPerson...)"),
            Map.entry("/api/assistant/batches/{id}/events", "another user's batch answers 404 (PlanBatchFlowTests.anotherPerson...)"),
            Map.entry("/api/assistant/batches/{id}/approve", "another user's batch answers 404 (PlanBatchFlowTests.anotherPerson...)"),
            Map.entry("/api/assistant/batches/{id}/cancel", "another user's batch answers 404 (PlanBatchFlowTests.anotherPerson...)"),
            Map.entry("/api/assistant/batches/{id}/retry", "another user's batch answers 404 (PlanBatchFlowTests.anotherPerson...)"),
            Map.entry("/api/assistant/batches/{id}/undo", "another user's batch answers 404 (PlanBatchFlowTests.anotherPerson...)"),
            Map.entry("/api/public/reports/{token}", "public by design; the 256-bit token is the key (ReportShareFlowTests)"),
            Map.entry("/api/public/reminder-links/{token}", "public by design; the 256-bit token is the key (ReminderLinkV87FlowTests)"),
            Map.entry("/api/public/reminder-links/{token}/undo", "public by design; the 256-bit token is the key (ReminderLinkV87FlowTests)"),
            Map.entry("/api/public/reminder-links/{token}/unsubscribe", "public by design; the 256-bit token is the key (ReminderLinkV87FlowTests)"),
            Map.entry("/api/public/reports/{token}.pdf", "public by design; the 256-bit token is the key (ReportShareFlowTests)"),
            Map.entry("/api/modules/{number}/action-step", "always ticks the caller's own action step for that module (V66)"));

    /**
     * Admin-only actions that live outside /api/admin, so a plain user gets 403
     * before the record is looked up. Each has the reason.
     */
    private static final Map<String, String> ADMIN_ONLY_ACTIONS = Map.of(
            "PATCH /api/issue-reports/{id}/status", "triage is for administrators (IssueReportService)");

    private static final String DATE = "2026-11-01";
    private static final Pattern PATH_VARIABLE = Pattern.compile("\\{([^}]+)}");

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    @Qualifier("requestMappingHandlerMapping")
    private RequestMappingHandlerMapping handlerMapping;

    @Autowired
    private AppUserRepository appUserRepository;

    @Autowired
    private com.visionmapping.repository.TrustedDeviceRepository trustedDeviceRepository;

    @Autowired
    private com.visionmapping.repository.ExcelImportRepository excelImportRepository;

    @Autowired
    private com.visionmapping.repository.UserPasskeyRepository userPasskeyRepository;

    @Autowired
    private ChainWeekActionRepository chainWeekActionRepository;

    @Autowired
    private AiConversationRepository aiConversationRepository;

    @Autowired
    private AiMessageRepository aiMessageRepository;

    @Autowired
    private com.visionmapping.repository.PushDeviceRepository pushDeviceRepository;
    @Autowired
    private com.visionmapping.repository.AssistantToolCallRepository assistantToolCallRepository;

    @Autowired
    private CoachCommentRepository coachCommentRepository;

    @Autowired
    private AiUsageLogRepository aiUsageLogRepository;

    private String ownerToken;
    private String otherToken;
    /** User A's records, by the path segment that names them. */
    private final Map<String, Long> ownerIds = new HashMap<>();
    /** The body that created each record, reused for PUT on it. */
    private final Map<String, Map<String, Object>> createBodies = new HashMap<>();

    @BeforeAll
    void createUsersAndOneOfEachRecord() throws Exception {
        String ownerEmail = "owner-" + UUID.randomUUID() + "@example.com";
        ownerToken = register(ownerEmail);
        otherToken = register("other-" + UUID.randomUUID() + "@example.com");
        AppUser owner = appUserRepository.findByEmail(ownerEmail).orElseThrow();

        long areaId = create("vision-areas", Map.of("name", "Career", "priority", "HIGH", "status", "ACTIVE"));
        long dreamId = create("dreams", Map.of(
                "visionAreaId", areaId, "title", "Become a researcher", "whyImportant", "Impact",
                "successDefinition", "A paper", "dreamType", "LONG_TERM", "priority", "HIGH",
                "targetDate", LocalDate.now().plusMonths(6).toString(), "status", "ACTIVE", "scheduleMode", "BOTTOM_UP"));
        long goalId = create("goals", Map.of(
                "dreamId", dreamId, "title", "Learn AI tools", "priority", "HIGH",
                "targetDate", LocalDate.now().plusMonths(3).toString(), "status", "NOT_STARTED", "scheduleMode", "BOTTOM_UP"));
        long secondGoalId = postAndId("/api/goals", ownerToken, Map.of(
                "dreamId", dreamId, "title", "Write a concept note", "priority", "MEDIUM",
                "targetDate", LocalDate.now().plusMonths(3).toString(), "status", "NOT_STARTED", "scheduleMode", "BOTTOM_UP"));
        long stepId = create("steps", Map.of(
                "goalId", goalId, "title", "Search literature", "owner", "Me", "sequenceNumber", 1,
                "priority", "HIGH", "targetDate", LocalDate.now().plusMonths(2).toString(), "status", "NOT_STARTED"));
        long taskId = create("tasks", Map.of(
                "stepId", stepId, "title", "Search PubMed", "owner", "Me", "priority", "HIGH",
                "dueDate", LocalDate.now().plusDays(10).toString(), "status", "NOT_STARTED", "progressPercent", 0));
        long partnerId = create("partners", Map.of(
                "name", "Dr. Advisor", "supportType", "MENTOR", "status", "TO_CONTACT", "relatedDreamId", dreamId));
        create("communication-messages", Map.of("partnerId", partnerId, "subject", "Hello", "status", "DRAFT"));
        create("reviews", Map.of("reviewType", "WEEKLY", "reviewDate", LocalDateTime.now().withNano(0).toString(),
                "summary", "A good week"));
        create("obstacles", Map.of("title", "No time", "obstacleType", "TIME", "severity", "HIGH", "status", "OPEN",
                "relatedTaskId", taskId, "expectation", "It should be easy"));
        create("progress-logs", Map.of("relatedTaskId", taskId, "progressPercentBefore", 0, "progressPercentAfter", 10));
        create("plan-comments", Map.of("place", "STEP", "recordId", stepId, "body", "Ask the bank first"));
        create("gratitude-entries", Map.of("category", "PERSON", "description", "My mentor",
                "entryDate", LocalDate.now().toString()));
        create("self-assessment-items", Map.of("dreamId", dreamId, "kind", "WEAKNESS", "description", "Bookkeeping",
                "evidence", "Missed a filing", "relevance", "HIGH"));
        create("fear-entries", Map.of("fear", "Rejection", "worstCase", "They say no", "likelihood", "LOW",
                "firstTest", "Ask once"));
        // V34: an inner blocker; its weekly answers hang off the weekly review above.
        create("inner-blockers", Map.of("blocker", "Inconsistency", "practice", "Never miss twice"));
        // V38: a helper; another user may neither read, change, archive nor delete it.
        create("helpers", Map.of("category", "TIME", "kind", "PERSON", "name", "Research assistant"));
        // V66: the personal growth records; another user may neither change nor archive them (GS-FR-01).
        create("verses", Map.of("reference", "Proverbs 16:3", "ownWords", "Plan with care", "ofTheDay", true));
        create("growth/goal-gaps", Map.of("goalId", goalId, "gapType", "SKILL", "description", "Statistics"));
        create("growth/setbacks", Map.of("whatHappened", "Draft rejected", "status", "OPEN"));
        create("growth/criticism-entries", Map.of("source", "Reviewer", "whatSaid", "Too long"));
        create("growth/character-entries", Map.of("quality", "Patience", "situation", "Long queue"));
        create("growth/relationship-entries", Map.of("person", "Colleague", "whatHappened", "Disagreed", "status", "OPEN"));
        // V69 (DC-FR-04, BR-69-7): this week's chain action, which only its owner may tick.
        ownerIds.put("growth/chain-week-actions", chainWeekActionRepository.save(ChainWeekAction.builder().user(owner)
                .chainKey("fearScore").weekStart(LocalDate.parse(DATE)).actionText("Make one call").build()).getId());
        // V44: a logged contact and a follow-up, which only their owner may archive or undo.
        ownerIds.put("contact-logs", postAndId("/api/v1/contact-logs", ownerToken, Map.of("partnerId", partnerId, "channel", "CALL",
                "occurredOn", LocalDate.now().toString())));
        ownerIds.put("follow-ups", postAndId("/api/v1/follow-ups", ownerToken, Map.of("sourceType", "PARTNER", "sourceId", partnerId,
                "kind", "TASK", "title", "Call Dr. Advisor", "owner", "Me", "priority", "HIGH",
                "date", LocalDate.now().plusDays(5).toString(), "stepId", stepId)));
        Map<String, Object> habit = Map.of("name", "Read daily");
        ownerIds.put("habits", postAndId("/api/habits?date=" + DATE, ownerToken, habit));
        createBodies.put("habits", habit);
        create("ideal-partner-profiles", Map.of("stepId", stepId, "requiredExperience", "Research"));
        create("issue-reports", Map.of("reportType", "IMPROVEMENT", "title", "Something broke", "description", "Details"));
        // V134: a kept resume, which only its owner may download, read or delete.
        ownerIds.put("current-situation/files", objectMapper.readTree(mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .multipart("/api/current-situation/files").file(new org.springframework.mock.web.MockMultipartFile("file", "cv.docx", null,
                                com.visionmapping.support.ResumeFiles.word("Data officer"))).param("kind", "RESUME")
                        .header("Authorization", "Bearer " + ownerToken))
                .andReturn().getResponse().getContentAsString()).get(0).get("id").asLong());
        create("milestones", Map.of("dreamId", dreamId, "title", "First draft", "achievedOn", LocalDate.now().toString()));
        create("plan-shares", Map.of("dreamId", dreamId, "expiresInDays", 7));
        // V21 TF-FR-23: a remembered browser, which only its owner may remove.
        ownerIds.put("account/trusted-devices", trustedDeviceRepository.save(com.visionmapping.entity.TrustedDevice.builder()
                .user(owner).tokenHash(UUID.randomUUID().toString().replace("-", "") + "00000000000000000000000000000000")
                .label("Chrome on Windows").createdAt(java.time.Instant.now()).lastUsedAt(java.time.Instant.now())
                .expiresAt(java.time.Instant.now().plus(java.time.Duration.ofDays(30))).build()).getId());
        // V91 FR-91-21: a fingerprint or face device, which only its owner may rename or remove.
        ownerIds.put("account/biometric-devices", userPasskeyRepository.save(com.visionmapping.entity.UserPasskey.builder()
                .user(owner).credentialId(UUID.randomUUID().toString()).publicKey("not-a-key").name("Phone").build()).getId());
        // V19 RM-NFR-01: a saved Management Report.
        create("reports/saved", Map.of("dreamId", dreamId));
        // V19 phase 4: the report is finalised so it can have a share link to probe.
        postAndId("/api/reports/saved/" + ownerIds.get("reports/saved") + "/finalize", ownerToken, Map.of());
        ownerIds.put("report-shares", postAndId("/api/reports/saved/" + ownerIds.get("reports/saved") + "/shares", ownerToken,
                Map.of("expiresInDays", 7)));
        // V20: a "Verify it's you" code of the owner's own session.
        ownerIds.put("step-up", postAndId("/api/account/step-up", ownerToken, Map.of("action", "EXPORT_DATA"), "challengeId"));
        // With no mail set up, no code is made and the answer has no id. V33 (D-33-8) refuses id 0 with 400
        // before any lookup, so a positive id that is nobody's code stands in, as 0 did before.
        ownerIds.computeIfPresent("step-up", (key, id) -> id > 0 ? id : 999_999_999L);
        ownerIds.put("goals/synergy-links", postAndId("/api/goals/" + goalId + "/synergy-links", ownerToken,
                Map.of("relatedGoalId", secondGoalId)));
        // V27: a Streamline review of the goal, one of its items, and a repeating task.
        MockHttpServletResponse review = mockMvc.perform(post("/api/streamline-reviews")
                        .header("Authorization", "Bearer " + ownerToken).contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("goalId", goalId))))
                .andReturn().getResponse();
        assertThat(review.getStatus()).as("create streamline review: " + review.getContentAsString()).isEqualTo(201);
        tools.jackson.databind.JsonNode reviewJson = objectMapper.readTree(review.getContentAsString());
        ownerIds.put("streamline-reviews", reviewJson.get("id").asLong());
        ownerIds.put("streamline-items", reviewJson.get("items").get(0).get("id").asLong());
        // V82: a belief, a part and a new answer of Boil it down on that review.
        String ground = "/api/streamline-reviews/" + ownerIds.get("streamline-reviews");
        ownerIds.put("streamline-beliefs", groundAnswer(ownerToken, ground + "/beliefs", Map.of("text", "Owner's belief"), "beliefs"));
        ownerIds.put("streamline-parts", groundAnswer(ownerToken, ground + "/parts", Map.of("name", "Owner's part"), "parts"));
        ownerIds.put("streamline-options", groundAnswer(ownerToken, ground + "/options", Map.of("text", "Owner's answer"), "options"));
        // V32: an applied batch on that review, for its undo.
        MockHttpServletResponse batch = mockMvc.perform(post("/api/streamline-reviews/" + ownerIds.get("streamline-reviews") + "/apply-batch")
                        .header("Authorization", "Bearer " + ownerToken).contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("stage", 1, "actions", List.of(Map.of("type", "UPDATE",
                                "itemId", ownerIds.get("streamline-items"), "update", Map.of("verdict", "NEEDED")))))))
                .andReturn().getResponse();
        assertThat(batch.getStatus()).as("apply streamline batch: " + batch.getContentAsString()).isEqualTo(200);
        ownerIds.put("streamline-batches", objectMapper.readTree(batch.getContentAsString()).get("batchId").asLong());
        // V45 (BR-45-06): a repeat rule is made only in stage 5 of a review, here a second review on the step.
        ownerIds.put("task-repeat-rules", repeatThroughReview(ownerToken, stepId, taskId));

        // V108: an import that can be undone, written directly instead of through a workbook.
        ownerIds.put("excel/imports", excelImportRepository.save(com.visionmapping.entity.ExcelImport.builder().userId(owner.getId())
                .fileName("plan.xlsx").importedAt(java.time.Instant.now()).recordCount(1).addedItems("{}").build()).getId());

        // No plain-user API creates these, so they are written directly.
        AiConversation conversation = aiConversationRepository.save(
                AiConversation.builder().user(owner).title("Private chat").build());
        AiMessage message = aiMessageRepository.save(AiMessage.builder()
                .user(owner).conversation(conversation).role(AiMessageRole.ASSISTANT).content("A private reply").build());
        CoachComment comment = coachCommentRepository.save(CoachComment.builder()
                .user(owner).targetType(CoachCommentTarget.GENERAL).body("Well done").build());
        ownerIds.put("ai/conversations", conversation.getId());
        ownerIds.put("ai/messages", message.getId());
        // V87: a phone that shows the owner's reminders.
        ownerIds.put("reminders/devices", pushDeviceRepository.save(com.visionmapping.entity.PushDevice.builder().user(owner)
                .endpoint("https://fcm.googleapis.com/fcm/send/sweep-" + System.nanoTime()).p256dh("key").auth("auth").label("Owner's phone")
                .build()).getId());
        // V83: a change the assistant waits to have approved, in the owner's conversation.
        ownerIds.put("assistant-calls", assistantToolCallRepository.save(com.visionmapping.entity.AssistantToolCall.builder()
                .userId(owner.getId()).conversationId(conversation.getId()).messageId(message.getId())
                .tool("update_task").toolGroup("PLAN_CHANGES").status(com.visionmapping.entity.AssistantToolCall.Status.PENDING)
                .pauseNumber(1).pendingInput("{}").startedAt(java.time.Instant.now()).build()).getId());
        ownerIds.put("coach-comments", comment.getId());
        // V11: a plan builder answer to rate and report outcomes on.
        AiUsageLog planAnswer = aiUsageLogRepository.save(AiUsageLog.builder().user(owner).feature("GOAL_BUILDER")
                .model("claude-opus-5-5").costUsd(java.math.BigDecimal.ZERO).outcome(AiOutcome.OK).suggestedItems(3).build());
        ownerIds.put("ai/plan/requests", planAnswer.getId());
        // V15: a page assistant answer to report card outcomes on.
        AiUsageLog pageAnswer = aiUsageLogRepository.save(AiUsageLog.builder().user(owner).feature("PAGE_ASSISTANT")
                .model("claude-opus-5-5").costUsd(java.math.BigDecimal.ZERO).outcome(AiOutcome.OK).suggestedItems(2).build());
        ownerIds.put("ai/pages/assistant/requests", pageAnswer.getId());
    }

    // ---------- 1. no token ----------

    @Test
    void everyNonPublicEndpointRefusesARequestWithoutAToken() throws Exception {
        List<String> problems = new ArrayList<>();
        for (Route route : routes()) {
            if (PUBLIC.contains(route.key())) {
                continue;
            }
            MockHttpServletResponse response = perform(route, fillWithPlaceholders(route.pattern()), null, "{}");
            if (response.getStatus() != 401) {
                problems.add(route.key() + " -> " + response.getStatus());
            }
        }
        assertThat(problems).as("endpoints that did not answer 401 without a token").isEmpty();
    }

    @Test
    void thePublicListOnlyNamesEndpointsThatExist() {
        Set<String> existing = new TreeSet<>();
        routes().forEach(route -> existing.add(route.key()));
        assertThat(existing).containsAll(PUBLIC);
    }

    // ---------- 2. role ----------

    @Test
    void aPlainUserIsRefusedEveryAdminAndCoachEndpoint() throws Exception {
        List<String> problems = new ArrayList<>();
        int checked = 0;
        for (Route route : routes()) {
            if (!route.pattern().startsWith("/api/admin/") && !route.pattern().startsWith("/api/coach/")) {
                continue;
            }
            checked++;
            MockHttpServletResponse response = perform(route, fillWithPlaceholders(route.pattern()), otherToken, "{}");
            if (response.getStatus() != 403) {
                problems.add(route.key() + " -> " + response.getStatus());
            }
        }
        assertThat(checked).as("admin and coach endpoints found").isGreaterThan(30);
        assertThat(problems).as("admin/coach endpoints that did not answer 403 to a plain user").isEmpty();
    }

    /**
     * SEC-01-04: a coach reads participants and never changes their data. The
     * only coach writes are these actions on the coach's own work. A new write
     * endpoint under /api/coach fails here until someone checks it changes no
     * participant data and adds it with a reason.
     */
    private static final Map<String, String> COACH_ACTIONS = Map.of(
            "POST /api/coach/participants/{id}/comments", "adds the coach's own comment",
            "PUT /api/coach/participants/{id}/pitch-rating", "the coach's rating, stored beside the pitch (v0.1 FR-11)",
            "POST /api/coach/participants/{id}/ai-summary", "creates the coach's summary",
            "POST /api/coach/participants/{id}/feedback-draft", "returns a draft and saves nothing",
            "POST /api/coach/cohorts/{cohortId}/ai-summary", "creates the coach's cohort summary",
            "PUT /api/coach/ai-summaries/{id}/rating", "rates the coach's own summary",
            "POST /api/coach/ai-alerts/{id}/acknowledge", "marks the coach's own alert as seen");

    @Test
    void coachWriteEndpointsAreOnlyTheKnownCoachActions() {
        Set<String> writes = new TreeSet<>();
        routes().stream()
                .filter(route -> route.pattern().startsWith("/api/coach/"))
                .filter(route -> route.method() != HttpMethod.GET)
                .forEach(route -> writes.add(route.key()));
        assertThat(writes).isEqualTo(new TreeSet<>(COACH_ACTIONS.keySet()));
    }

    // ---------- 3. another user's records ----------

    @Test
    void anotherUsersRecordAnswers404OnEveryEndpointThatTakesAnId() throws Exception {
        Map<String, String> snapshot = snapshotOwnerRecords();
        List<String> problems = new ArrayList<>();
        List<String> unknown = new ArrayList<>();
        int checked = 0;

        List<Route> withIds = routes().stream()
                .filter(route -> route.pattern().contains("{"))
                .filter(route -> !route.pattern().startsWith("/api/admin/") && !route.pattern().startsWith("/api/coach/"))
                .filter(route -> !NOT_A_RECORD_ID.containsKey(route.pattern()))
                // Deletes last: if one wrongly succeeded, the records the others
                // probe would be gone and they would pass for the wrong reason.
                .sorted(Comparator.comparing((Route route) -> route.method() == HttpMethod.DELETE).thenComparing(Route::key))
                .toList();

        for (Route route : withIds) {
            String path = fillWithOwnerIds(route.pattern());
            if (path == null) {
                unknown.add(route.key());
                continue;
            }
            checked++;
            if (route.method() == HttpMethod.PUT && route.pattern().equals("/api/habits/{id}")
                    || route.pattern().equals("/api/inner-blockers/{id}/habit")) {
                path += "?date=" + DATE;
            }
            if (route.method() == HttpMethod.DELETE && route.pattern().endsWith("/nothing-needed")) {
                path += "?row=PEOPLE";
            }
            int expected = ADMIN_ONLY_ACTIONS.containsKey(route.key()) ? 403 : 404;
            MockHttpServletResponse response = perform(route, path, otherToken, bodyFor(route));
            if (response.getStatus() != expected) {
                problems.add(route.key() + " -> " + response.getStatus() + " " + abbreviate(response.getContentAsString()));
            }
        }

        assertThat(unknown).as("endpoints with an ID this test cannot fill; add them to idFor or NOT_A_RECORD_ID").isEmpty();
        assertThat(checked).as("endpoints with a record ID checked").isGreaterThan(90);
        assertThat(problems).as("endpoints that did not answer 404 for another user's record").isEmpty();
        assertThat(snapshotOwnerRecords()).as("the owner's records after the sweep").isEqualTo(snapshot);
    }

    /** IDs inside a request body are checked too, not only IDs in the path. */
    @Test
    void anotherUsersRecordInARequestBodyAnswers404() throws Exception {
        Map<String, Map<String, Object>> attempts = new LinkedHashMap<>();
        attempts.put("/api/dreams", with(createBodies.get("dreams"), "visionAreaId", ownerIds.get("vision-areas")));
        attempts.put("/api/goals", with(createBodies.get("goals"), "dreamId", ownerIds.get("dreams")));
        attempts.put("/api/steps", with(createBodies.get("steps"), "goalId", ownerIds.get("goals")));
        attempts.put("/api/tasks", with(createBodies.get("tasks"), "stepId", ownerIds.get("steps")));
        attempts.put("/api/partners", with(createBodies.get("partners"), "relatedDreamId", ownerIds.get("dreams")));
        attempts.put("/api/communication-messages",
                with(createBodies.get("communication-messages"), "partnerId", ownerIds.get("partners")));
        attempts.put("/api/obstacles", with(createBodies.get("obstacles"), "relatedTaskId", ownerIds.get("tasks")));
        attempts.put("/api/progress-logs", with(createBodies.get("progress-logs"), "relatedTaskId", ownerIds.get("tasks")));
        attempts.put("/api/plan-comments", with(createBodies.get("plan-comments"), "recordId", ownerIds.get("steps")));
        attempts.put("/api/ideal-partner-profiles",
                with(createBodies.get("ideal-partner-profiles"), "stepId", ownerIds.get("steps")));
        attempts.put("/api/self-assessment-items", with(createBodies.get("self-assessment-items"), "dreamId", ownerIds.get("dreams")));
        attempts.put("/api/milestones", with(createBodies.get("milestones"), "dreamId", ownerIds.get("dreams")));
        attempts.put("/api/plan-shares", with(createBodies.get("plan-shares"), "dreamId", ownerIds.get("dreams")));
        attempts.put("/api/reviews", with(createBodies.get("reviews"), "relatedDreamId", ownerIds.get("dreams")));
        // V11: the all-at-once add and its undo check every id they carry.
        attempts.put("/api/ai/plan/add", Map.of("goals", List.of(Map.of("goal",
                with(createBodies.get("goals"), "dreamId", ownerIds.get("dreams")), "edited", false))));
        attempts.put("/api/ai/plan/undo", Map.of("goalIds", List.of(ownerIds.get("goals"))));
        // V11 Phase 7: a plan assistant message about another user's dream.
        attempts.put("/api/ai/chat", Map.of("message", "Hello", "dreamId", ownerIds.get("dreams"), "surface", "PLAN", "section", "GOALS"));
        // V15 (AH-NFR-07): the page assistant on another user's obstacle or message, before any AI check.
        attempts.put("/api/ai/pages/assistant/check", Map.of("page", "OBSTACLES", "area", "item", "itemId", ownerIds.get("obstacles")));
        attempts.put("/api/ai/pages/assistant/proposals",
                Map.of("page", "COMMUNICATION", "area", "message", "itemId", ownerIds.get("communication-messages")));
        attempts.put("/api/ai/chat/stream", Map.of("message", "Hello", "assistantPage", "OBSTACLES", "area", "item",
                "itemId", ownerIds.get("obstacles")));
        // V15 Phase 2: an obstacle helper on another user's obstacle.
        attempts.put("/api/ai/obstacles/help", Map.of("mode", "CLASSIFY", "obstacleId", ownerIds.get("obstacles")));
        // V40 (GA-NFR-03): the Get help assistant on another user's obstacle and helper, before any AI check.
        attempts.put("/api/v1/ai/get-help", Map.of("mode", "REQUEST_TASK", "flowKey", "sweep", "obstacleId", ownerIds.get("obstacles"),
                "helperId", ownerIds.get("helpers")));
        // V15 Phase 3: a Communication helper on another user's message.
        attempts.put("/api/ai/communication/help", Map.of("mode", "CHECK", "messageId", ownerIds.get("communication-messages")));
        // V15 Phase 5: Work Style tips about another user's partner.
        attempts.put("/api/ai/work-style/help", Map.of("mode", "PARTNER", "partnerId", ownerIds.get("partners")));

        List<String> problems = new ArrayList<>();
        for (Map.Entry<String, Map<String, Object>> attempt : attempts.entrySet()) {
            MockHttpServletResponse response = mockMvc.perform(post(attempt.getKey())
                            .header("Authorization", "Bearer " + otherToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(attempt.getValue())))
                    .andReturn().getResponse();
            if (response.getStatus() != 404) {
                problems.add("POST " + attempt.getKey() + " -> " + response.getStatus() + " "
                        + abbreviate(response.getContentAsString()));
            }
        }
        assertThat(problems).as("creates that accepted another user's record in the body").isEmpty();
    }

    // ---------- 4. fields a user must never set (SEC-01-06) ----------

    /**
     * Field names that would let a caller set who owns a record, their own role
     * or status, or values the server manages. No request body may have one,
     * unless it is listed below with the reason it means something else.
     */
    private static final Set<String> PRIVILEGED_FIELDS = Set.of(
            "id", "userId", "user", "ownerId", "passwordHash", "role", "userRole", "accountStatus", "userStatus",
            "createdAt", "updatedAt", "archived", "deleted", "cohortId", "coachId", "code");

    private static final Map<String, String> ALLOWED_PRIVILEGED_FIELDS = Map.of(
            "PartnerRequest.role", "the partner's job title, free text, not an app role",
            "StepUpVerifyRequest.code", "the six-digit code the person typed, checked against the stored hash (V20)",
            "GoogleExchangeRequest.code", "the one-time Google sign-in code, checked against the stored hash (V14)",
            "TwoFactorVerifyRequest.code", "the second-step code the person typed, checked against the authenticator or stored hash (V21)",
            "TotpConfirmRequest.code", "the first code from the person's own authenticator app, checked against the pending secret (V21)",
            "EmailSignInCodeRequest.code", "the 8-digit code from the sign-in email, checked against the stored keyed hash (V93)",
            "AdminRoleChangeRequest.role", "another person's new role, under /api/admin only, needing Manage users, a fresh code and the no-escalation check (V23 D-23-9)",
            "AdminUserCreateRequest.role", "the new account's role, under /api/admin only, needing Manage users and the no-escalation check; "
                    + "a privileged role needs a fresh code (V23 UM-FR-22)",
            "AdminUserCreateRequest.cohortId", "the new account's cohort, under /api/admin only, needing Manage users; archived cohorts refused (V23 UM-FR-22)",
            "AdminUserUpdateRequest.cohortId", "another person's cohort, under /api/admin only, needing Manage users and the no-escalation check (V23 UM-FR-27)");

    @Test
    void noRequestBodyLetsTheCallerSetPrivilegedFields() {
        List<String> problems = new ArrayList<>();
        Set<Class<?>> bodies = new TreeSet<>(Comparator.comparing(Class::getSimpleName));
        handlerMapping.getHandlerMethods().values().forEach(method -> {
            for (var parameter : method.getMethodParameters()) {
                if (parameter.hasParameterAnnotation(org.springframework.web.bind.annotation.RequestBody.class)) {
                    bodies.add(parameter.getParameterType());
                }
            }
        });
        for (Class<?> body : bodies) {
            assertThat(body.isRecord()).as(body.getName() + " should be a request DTO record, not an entity").isTrue();
            assertThat(body.getPackageName()).as(body.getName()).isEqualTo("com.visionmapping.dto.request");
            for (var component : body.getRecordComponents()) {
                String key = body.getSimpleName() + "." + component.getName();
                if (PRIVILEGED_FIELDS.contains(component.getName()) && !ALLOWED_PRIVILEGED_FIELDS.containsKey(key)) {
                    problems.add(key);
                }
            }
        }
        assertThat(bodies).as("request body types found").hasSizeGreaterThan(40);
        assertThat(problems).as("request bodies with a field the caller must not set").isEmpty();
    }

    // ---------- 5. every text field has a size limit (SEC-05-09) ----------

    /**
     * Every String, list or map in a request body must have @Size with a max,
     * or a @Pattern that cannot match long text (no *, + or open {n,}). Without
     * a limit, one request could store megabytes or make a slow hash of them.
     */
    @Test
    void everyTextListAndMapInARequestBodyHasAMaximumSize() throws Exception {
        List<String> unbounded = new ArrayList<>();
        for (Class<?> body : requestBodyTypes()) {
            for (var component : body.getRecordComponents()) {
                Class<?> type = component.getType();
                boolean sized = String.class.equals(type) || java.util.Collection.class.isAssignableFrom(type)
                        || Map.class.isAssignableFrom(type);
                if (!sized) {
                    continue;
                }
                var field = body.getDeclaredField(component.getName());
                jakarta.validation.constraints.Size size = field.getAnnotation(jakarta.validation.constraints.Size.class);
                jakarta.validation.constraints.Pattern pattern = field.getAnnotation(jakarta.validation.constraints.Pattern.class);
                boolean boundedPattern = String.class.equals(type) && pattern != null
                        && !pattern.regexp().matches(".*([*+]|\\{\\d+,}).*");
                if ((size == null || size.max() == Integer.MAX_VALUE) && !boundedPattern) {
                    unbounded.add(body.getSimpleName() + "." + component.getName());
                }
            }
        }
        assertThat(unbounded).as("request fields without a maximum size").isEmpty();
    }

    private Set<Class<?>> requestBodyTypes() {
        Set<Class<?>> bodies = new TreeSet<>(Comparator.comparing(Class::getSimpleName));
        handlerMapping.getHandlerMethods().values().forEach(method -> {
            for (var parameter : method.getMethodParameters()) {
                if (parameter.hasParameterAnnotation(org.springframework.web.bind.annotation.RequestBody.class)) {
                    bodies.add(parameter.getParameterType());
                }
            }
        });
        return bodies;
    }

    // ---------- route table ----------

    private record Route(HttpMethod method, String pattern) {
        String key() {
            return method.name() + " " + pattern;
        }
    }

    private List<Route> routes() {
        List<Route> routes = new ArrayList<>();
        for (RequestMappingInfo info : handlerMapping.getHandlerMethods().keySet()) {
            Set<RequestMethod> methods = info.getMethodsCondition().getMethods();
            for (String pattern : info.getPatternValues()) {
                if (!pattern.startsWith("/api/")) {
                    continue;
                }
                // V33 (D-33-2): a version 1 route is called on its old path, which the
                // legacy filter forwards, so every check here also covers the forwarding.
                String legacy = pattern.startsWith("/api/v1/") ? "/api/" + pattern.substring("/api/v1/".length()) : pattern;
                for (RequestMethod method : methods) {
                    routes.add(new Route(HttpMethod.valueOf(method.name()), legacy));
                }
            }
        }
        assertThat(routes).as("routes found").hasSizeGreaterThan(200);
        return routes;
    }

    // ---------- filling path variables ----------

    private String fillWithPlaceholders(String pattern) {
        return replaceVariables(pattern, name -> switch (name) {
            case "date" -> DATE;
            case "language" -> "en";
            case "token" -> "not-a-token";
            default -> "1";
        });
    }

    /** Null when a variable is not known. */
    private String fillWithOwnerIds(String pattern) {
        return replaceVariables(pattern, name -> {
            if (name.equals("date")) {
                return DATE;
            }
            // V27: a Streamline stage number, not a record.
            if (name.equals("stage")) {
                return "1";
            }
            // V107: the kind of entry stands before its ID.
            if ("kind".equals(name) && pattern.startsWith("/api/growth/entry-tasks/")) {
                return "SETBACK";
            }
            Long id = idFor(pattern, name);
            return id == null ? null : String.valueOf(id);
        });
    }

    /** V82: adds one Boil it down answer and gives its id, the last of that list in the review's ground. */
    private long groundAnswer(String token, String path, Map<String, Object> body, String list) throws Exception {
        MockHttpServletResponse response = mockMvc.perform(post(path).header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON).content(json(body)))
                .andReturn().getResponse();
        assertThat(response.getStatus()).as("add " + list + ": " + response.getContentAsString()).isEqualTo(200);
        tools.jackson.databind.JsonNode answers = objectMapper.readTree(response.getContentAsString()).get("ground").get(list);
        return answers.get(answers.size() - 1).get("id").asLong();
    }

    private Long idFor(String pattern, String variable) {
        return switch (variable) {
            case "visionAreaId" -> ownerIds.get("vision-areas");
            case "dreamId" -> ownerIds.get("dreams");
            case "goalId" -> ownerIds.get("goals");
            case "stepId" -> ownerIds.get("steps");
            case "taskId" -> ownerIds.get("tasks");
            case "linkId" -> ownerIds.get("goals/synergy-links");
            case "shareId" -> ownerIds.get("report-shares");
            case "challengeId" -> ownerIds.get("step-up");
            case "itemId" -> ownerIds.get("streamline-items");
            case "batchId" -> ownerIds.get("streamline-batches");
            case "beliefId" -> ownerIds.get("streamline-beliefs");
            case "partId" -> ownerIds.get("streamline-parts");
            case "optionId" -> ownerIds.get("streamline-options");
            case "reviewId" -> ownerIds.get("reviews");
            case "helperId" -> ownerIds.get("helpers");
            case "verseId" -> ownerIds.get("verses");
            case "obstacleId" -> ownerIds.get("obstacles");
            // V51 FR-51-04: a report series is named after its first report.
            case "seriesId" -> ownerIds.get("reports/saved");
            case "callId" -> ownerIds.get("assistant-calls");
            case "id" -> pattern.startsWith("/api/growth/entry-tasks/") ? ownerIds.get("growth/setbacks") : ownerIds.get(pattern.substring("/api/".length(), pattern.indexOf("/{id}")));
            default -> null;
        };
    }

    private static String replaceVariables(String pattern, java.util.function.Function<String, String> value) {
        Matcher matcher = PATH_VARIABLE.matcher(pattern);
        StringBuilder path = new StringBuilder();
        while (matcher.find()) {
            String replacement = value.apply(matcher.group(1));
            if (replacement == null) {
                return null;
            }
            matcher.appendReplacement(path, Matcher.quoteReplacement(replacement));
        }
        matcher.appendTail(path);
        return path.toString();
    }

    // ---------- bodies ----------

    /**
     * A body that passes validation, so the request reaches the ownership
     * check. An invalid body would be refused with 400 before it, and would
     * prove nothing about ownership.
     */
    private String bodyFor(Route route) throws Exception {
        String pattern = route.pattern();
        if (pattern.endsWith("/status")) {
            String resource = pattern.substring("/api/".length(), pattern.indexOf("/{id}"));
            return json(Map.of("status", switch (resource) {
                case "vision-areas", "dreams" -> "ACTIVE";
                case "partners" -> "CONTACTED";
                case "communication-messages" -> "SENT";
                case "issue-reports", "inner-blockers" -> "RESOLVED";
                default -> "IN_PROGRESS";
            }));
        }
        // V106: an answer, and its Undo, for another person's request. The Undo names the ids in the path.
        if (pattern.endsWith("/answer")) {
            return json(Map.of("answer", "WILL_HELP"));
        }
        if (pattern.endsWith("/answer/undo")) {
            return json(pattern.startsWith("/api/obstacles/")
                    ? Map.of("answer", "WILL_HELP", "obstacleId", ownerIds.get("obstacles"), "helperId", ownerIds.get("helpers"))
                    : Map.of("answer", "WILL_HELP", "messageId", ownerIds.get("communication-messages")));
        }
        // V102.1: showing or hiding another person's record.
        if (pattern.endsWith("/visibility")) {
            return json(Map.of("hidden", true));
        }
        // V134: another person's dream, and a gap of another person's top 3.
        if (pattern.endsWith("/top-gap")) {
            return json(Map.of("topGap", true));
        }
        if (pattern.endsWith("/{id}/money")) {
            return json(Map.of("currency", "USD", "moneyLeft", 5));
        }
        if (pattern.endsWith("/early-warnings")) {
            return json(Map.of("kind", "HOURS", "figures", "x", "hidden", true));
        }
        if (pattern.endsWith("/payment")) {
            return json(Map.of("paidCost", 5, "paidOn", "2026-01-01"));
        }
        // V136: a Khmer translation of another person's verse.
        if (pattern.endsWith("/khmer")) {
            return json(Map.of("action", "TRANSLATE"));
        }
        if (pattern.endsWith("/translation")) {
            return json(Map.of("ownWords", "x", "edited", true, "source", "a".repeat(64)));
        }
        if (pattern.endsWith("/about-work")) {
            return json(Map.of("aboutWork", true));
        }
        // V91 (FR-91-21): renaming another person's fingerprint or face device.
        if (pattern.startsWith("/api/account/biometric-devices/")) {
            return json(Map.of("name", "Not mine"));
        }
        // V84 (FR-84-10): Approve all on another user's conversation, with two of that user's cards.
        if (pattern.endsWith("/approvals/approve-all")) {
            return json(Map.of("callIds", List.of(ownerIds.get("assistant-calls"), ownerIds.get("assistant-calls") + 1)));
        }
        // V55 (NFR-55-05): a Focus that names another user's task.
        if (pattern.endsWith("/focus")) {
            return json(Map.of("items", List.of(Map.of("kind", "TASK", "id", ownerIds.get("tasks")))));
        }
        // V54 (FR-54-09): "Nothing needed for now" on another user's dream.
        if (pattern.endsWith("/nothing-needed")) {
            return json(Map.of("row", "PEOPLE"));
        }
        // V38.9: a task for a helper on another user's obstacle.
        if (pattern.endsWith("/action")) {
            return json(Map.of("kind", "TASK", "title", "Someone else's task", "owner", "Other", "priority", "LOW",
                    "date", LocalDate.now().plusDays(7).toString()));
        }
        // V68 GM-FR-05: closing another user's gap.
        if (pattern.endsWith("/closed")) {
            return json(Map.of("closed", true));
        }
        // V69 DC-FR-04: ticking another user's chain week action.
        if (pattern.endsWith("/chain-week-actions/{id}/done")) {
            return json(Map.of("done", true));
        }
        // V69 DC-FR-08: ticking "change made" on another user's criticism entry.
        if (pattern.endsWith("/change-made")) {
            return json(Map.of("made", true));
        }
        // V38.6: typing another user's dream, goal or step progress.
        if (pattern.endsWith("/progress")) {
            return json(Map.of("progressPercent", 50));
        }
        if (pattern.endsWith("/commitment")) {
            return json(Map.of("signedName", "Other", "startDate", LocalDate.now().toString(), "firstAction", "Start"));
        }
        if (pattern.endsWith("/cover") && route.method() == HttpMethod.PUT) {
            return json(Map.of("method", "ACCEPT", "note", "Someone else's reason"));
        }
        // V20: checking another person's "Verify it's you" code.
        if (pattern.endsWith("/verify")) {
            return json(Map.of("code", "123456"));
        }
        // V17 BL-FR-25 (BLC-20): splitting another user's task.
        if (pattern.endsWith("/split")) {
            String due = LocalDate.now().plusDays(7).toString();
            return json(Map.of("originalOutcome", "REPLACE", "rows", List.of(Map.of("title", "One", "dueDate", due),
                    Map.of("title", "Two", "dueDate", due))));
        }
        // V17 BL-FR-19, BL-FR-20 (BLC-20): a "find help" step from another user's step or obstacle.
        if (pattern.endsWith("/gap-step") || pattern.endsWith("/convert-to-step")) {
            return json(Map.of("goalId", ownerIds.get("goals"), "title", "Find help", "owner", "Other", "priority", "HIGH",
                    "targetDate", LocalDate.now().plusMonths(1).toString(), "createPartner", true));
        }
        if (pattern.endsWith("/synergy-links")) {
            return json(Map.of("relatedGoalId", ownerIds.get("goals")));
        }
        if (pattern.equals("/api/ai/plan/drafts/{dreamId}") && route.method() == HttpMethod.PUT) {
            return json(Map.of("stage", "GOALS", "content", Map.of("goals", List.of())));
        }
        // V113 (FR-113-07): Undo after Discard draft.
        if (pattern.equals("/api/ai/plan/drafts/{dreamId}/restore")) {
            return json(Map.of("draft", Map.of("stage", "GOALS", "content", Map.of("goals", List.of())), "aiRequestsUsed", 3));
        }
        if (pattern.endsWith("/clarified-field")) {
            return json(Map.of("field", "WHY_IMPORTANT", "value", "Someone else's answer"));
        }
        // V11 Phase 7: the plan assistant.
        if (pattern.endsWith("/assistant/section-check") || pattern.endsWith("/assistant/proposals")) {
            return json(Map.of("surface", "PLAN", "section", "STEPS"));
        }
        if (pattern.endsWith("/assistant/apply")) {
            return json(Map.of("kind", "EDIT", "itemRef", "goal:" + ownerIds.get("goals"), "field", "TITLE", "value", "Someone else's"));
        }
        if (pattern.endsWith("/draft-fix")) {
            return json(Map.of("itemKey", "g1", "kind", "GAP"));
        }
        if (pattern.endsWith("/draft-task-suggestions")) {
            return json(Map.of("stepTitle", "A new step"));
        }
        if (pattern.endsWith("/draft-step-suggestions")) {
            return json(Map.of("title", "A new goal"));
        }
        if (pattern.endsWith("/outcome")) {
            return json(Map.of("added", 1, "edited", 0));
        }
        if (pattern.endsWith("/rating")) {
            return json(Map.of("rating", 1));
        }
        // V27: Streamline review actions on another user's review.
        if (pattern.endsWith("/merge")) {
            return json(Map.of("targetItemId", ownerIds.get("streamline-items")));
        }
        // V82: Boil it down answers on another user's review.
        if (pattern.endsWith("/options/{optionId}/test")) {
            return json(Map.of("dueDate", LocalDate.now().plusDays(7).toString()));
        }
        if (pattern.endsWith("/beliefs/order")) {
            return json(Map.of("ids", List.of(ownerIds.get("streamline-beliefs"))));
        }
        if (pattern.endsWith("/beliefs") || pattern.endsWith("/beliefs/{beliefId}")
                || pattern.endsWith("/options") || pattern.endsWith("/options/{optionId}")) {
            return json(Map.of("text", "Someone else's text"));
        }
        if (pattern.endsWith("/parts") || pattern.endsWith("/parts/{partId}")) {
            return json(Map.of("name", "Someone else's part"));
        }
        if (pattern.endsWith("/not-needed")) {
            return json(Map.of("reason", "Someone else's reason"));
        }
        // V32 D-32-1: dismissing a saved suggestion card on another user's review.
        if (pattern.endsWith("/suggestions/dismiss")) {
            return json(Map.of("itemId", ownerIds.get("streamline-items"), "action", "QUESTION"));
        }
        // V32 D-32-4: applying a batch on another user's review.
        if (pattern.endsWith("/apply-batch")) {
            return json(Map.of("stage", 1, "actions", List.of(Map.of("type", "DELETE", "itemId", ownerIds.get("streamline-items")))));
        }
        if (pattern.endsWith("/repeat")) {
            return json(Map.of("cadence", "WEEKLY"));
        }
        if (pattern.endsWith("/target")) {
            return json(Map.of("targetCycleDays", 3));
        }
        if (pattern.endsWith("/move-to-inner-blocker")) {
            return json(Map.of("blocker", "Giving up too soon", "practice", "Never miss twice"));
        }
        if (pattern.endsWith("/inner-blockers/{id}/habit")) {
            return json(Map.of("name", "Never miss twice"));
        }
        if (pattern.endsWith("/inner-blocker-checkins")) {
            return json(Map.of("checkins", List.of(Map.of("innerBlockerId", ownerIds.get("inner-blockers"), "answer", "YES"))));
        }
        if (pattern.endsWith("/items/bulk")) {
            return json(Map.of("itemIds", List.of(ownerIds.get("streamline-items")), "verdict", "NOT_NEEDED"));
        }
        if (route.method() == HttpMethod.PUT && pattern.endsWith("/{id}")) {
            String resource = pattern.substring("/api/".length(), pattern.indexOf("/{id}"));
            Map<String, Object> body = createBodies.get(resource);
            if (body != null) {
                return json(body);
            }
        }
        return "{}";
    }

    // ---------- helpers ----------

    private MockHttpServletResponse perform(Route route, String path, String token, String body) throws Exception {
        MockHttpServletRequestBuilder builder = request(route.method(), path)
                .contentType(MediaType.APPLICATION_JSON)
                .content(body);
        if (token != null) {
            builder.header("Authorization", "Bearer " + token);
        }
        return mockMvc.perform(builder).andReturn().getResponse();
    }

    /** The owner's own view of each record that has a GET, to prove nothing changed. */
    private Map<String, String> snapshotOwnerRecords() throws Exception {
        Map<String, String> snapshot = new LinkedHashMap<>();
        for (String resource : List.of("vision-areas", "dreams", "goals", "steps", "tasks", "partners",
                "communication-messages", "reviews", "obstacles", "progress-logs", "gratitude-entries",
                "ideal-partner-profiles", "issue-reports", "helpers", "ai/conversations", "plan-comments")) {
            MockHttpServletResponse response = perform(new Route(HttpMethod.GET, "/api/" + resource + "/{id}"),
                    "/api/" + resource + "/" + ownerIds.get(resource), ownerToken, "{}");
            assertThat(response.getStatus()).as("owner reads own " + resource).isEqualTo(200);
            snapshot.put(resource, response.getContentAsString());
        }
        return snapshot;
    }

    private long create(String resource, Map<String, Object> body) throws Exception {
        long id = postAndId("/api/" + resource, ownerToken, body);
        ownerIds.put(resource, id);
        createBodies.put(resource, body);
        return id;
    }

    /** V45 (BR-45-06): makes a task repeat the only way left, through stage 5 of a review on its step. */
    private long repeatThroughReview(String token, long stepId, long taskId) throws Exception {
        long reviewId = postAndId("/api/streamline-reviews", token, Map.of("stepId", stepId));
        for (int stage = 1; stage <= 4; stage++) {
            MockHttpServletResponse skipped = mockMvc.perform(post("/api/streamline-reviews/" + reviewId + "/stages/" + stage + "/not-needed")
                            .header("Authorization", "Bearer " + token).contentType(MediaType.APPLICATION_JSON)
                            .content(json(Map.of("reason", "Checked already, nothing to change"))))
                    .andReturn().getResponse();
            assertThat(skipped.getStatus()).as("skip stage " + stage + ": " + skipped.getContentAsString()).isEqualTo(200);
        }
        tools.jackson.databind.JsonNode review = objectMapper.readTree(mockMvc.perform(
                org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get("/api/streamline-reviews/" + reviewId)
                        .header("Authorization", "Bearer " + token)).andReturn().getResponse().getContentAsString());
        long itemId = 0;
        for (tools.jackson.databind.JsonNode item : review.get("items")) {
            if (item.get("taskId").asLong() == taskId) {
                itemId = item.get("id").asLong();
            }
        }
        postAndId("/api/streamline-reviews/" + reviewId + "/items/" + itemId + "/repeat", token, Map.of("cadence", "WEEKLY"));
        tools.jackson.databind.JsonNode rules = objectMapper.readTree(mockMvc.perform(
                org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get("/api/task-repeat-rules")
                        .header("Authorization", "Bearer " + token)).andReturn().getResponse().getContentAsString());
        return rules.get(0).get("id").asLong();
    }

    private long postAndId(String path, String token, Map<String, Object> body) throws Exception {
        return postAndId(path, token, body, "id");
    }

    private long postAndId(String path, String token, Map<String, Object> body, String idField) throws Exception {
        MockHttpServletResponse response = mockMvc.perform(post(path)
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(body)))
                .andReturn().getResponse();
        assertThat(response.getStatus()).as("create " + path + ": " + response.getContentAsString()).isBetween(200, 201);
        return objectMapper.readTree(response.getContentAsString()).get(idField).asLong();
    }

    private String register(String email) throws Exception {
        String body = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("fullName", "Sweep User", "email", email, "password", "Steady-Harbor-Lamp-42"))))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(body).get("token").asString();
    }

    private static Map<String, Object> with(Map<String, Object> body, String key, Object value) {
        Map<String, Object> copy = new HashMap<>(body);
        copy.put(key, value);
        return copy;
    }

    private String json(Object value) throws Exception {
        return objectMapper.writeValueAsString(value);
    }

    private static String abbreviate(String text) {
        return text.length() > 120 ? text.substring(0, 120) + "..." : text;
    }
}
