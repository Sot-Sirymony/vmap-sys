package com.visionmapping.service;

import com.visionmapping.dto.request.DeleteAccountRequest;
import com.visionmapping.dto.response.AccountExportResponse;
import com.visionmapping.entity.AppUser;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.mapper.VisionMappingMapper;
import com.visionmapping.repository.AiConsentEventRepository;
import com.visionmapping.repository.AiMessageRepository;
import com.visionmapping.repository.AttitudeCheckInRepository;
import com.visionmapping.repository.ChainAssessmentRepository;
import com.visionmapping.repository.CommunicationMessageRepository;
import com.visionmapping.repository.DreamRepository;
import com.visionmapping.repository.FearEntryRepository;
import com.visionmapping.repository.GoalRepository;
import com.visionmapping.repository.GoalSynergyLinkRepository;
import com.visionmapping.repository.GratitudeEntryRepository;
import com.visionmapping.repository.HabitCheckRepository;
import com.visionmapping.repository.HabitRepository;
import com.visionmapping.repository.IdealPartnerProfileRepository;
import com.visionmapping.repository.IssueReportRepository;
import com.visionmapping.repository.MilestoneRepository;
import com.visionmapping.repository.ModuleCompletionRepository;
import com.visionmapping.repository.ObstacleRepository;
import com.visionmapping.repository.PartnerRepository;
import com.visionmapping.repository.PlanShareRepository;
import com.visionmapping.repository.ProgressLogRepository;
import com.visionmapping.repository.ReviewRepository;
import com.visionmapping.repository.SelfAssessmentItemRepository;
import com.visionmapping.repository.SelfAssessmentSnapshotRepository;
import com.visionmapping.repository.TaskItemRepository;
import com.visionmapping.repository.VisionAreaRepository;
import com.visionmapping.repository.VisionStepRepository;
import com.visionmapping.security.audit.SecurityAudit;
import com.visionmapping.security.audit.SecurityEventType;
import com.visionmapping.service.notice.AccountNotice;
import com.visionmapping.service.notice.AccountNotices;
import com.visionmapping.service.stepup.StepUpAction;
import com.visionmapping.service.stepup.StepUpService;
import com.visionmapping.util.UserScope;
import jakarta.persistence.EntityManager;
import java.util.List;
import com.visionmapping.service.money.DreamMoneyService;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * NFR-09: everything a user has can leave with them, or be erased. Deletion is
 * the one permanent delete with no archive step, because the user asked for
 * their data to be gone. It needs their password and runs in one transaction,
 * so it either removes everything or nothing.
 */
@Service
@Transactional
@RequiredArgsConstructor
public class AccountService {

    /**
     * AI-NFR-14: the usage log keeps no conversation text and its cost still
     * counts against the month's budget, so a deleted account only loses its
     * link to these rows.
     */
    static final List<String> USER_TABLES_ANONYMISED = List.of("ai_usage_logs", "plan_builder_finished_plans",
            // V31 (DC-FR-64): rule check counts, no text.
            "plan_check_events", "ai_owner_strips",
            // V40 (GA-NFR-04): Get help assistant counts, no text.
            "get_help_ai_events");

    /** Children before parents. A test fails if a table with a user_id is missing here. */
    static final List<String> USER_TABLES_IN_DELETE_ORDER = List.of(
            // V138: comments on dreams, goals and steps, so before those.
            "plan_comments",
            // V134: My situation; its rows point at partners and helpers, so before them.
            // V134: what steps cost and the money for a dream, so before steps and dreams.
            "step_costs", "dream_money", "hidden_early_warnings",
            "situation_entries", "situation_custom_fields", "current_situations",
            // Their sealed contents go with them (ON DELETE CASCADE).
            "situation_files",
            // V118: the save numbers of the last 24 hours, no text.
            "saved_requests",
            // V87: which reminders were sent, no text.
            "reminder_sends", "reminder_links", "push_devices",
            // V92 (FR-92-26): the behaviour check; blocks point at profiles, so first.
            "behaviour_blocks", "behaviour_profiles", "behaviour_consent_events", "behaviour_enrolments",
            // V19: a saved report's downloads and share links, then the reports, which reference areas and
            // dreams (ON DELETE SET NULL) and each other, so first.
            // V42: follow-up links point at tasks, steps and sources, so first.
            "follow_up_events",
            "follow_up_actions",
            // V44: contact logs (their points go with them).
            "contact_logs",
            // V48: snoozed rows of Follow-ups due.
            "follow_up_snoozes",
            // V54: "Nothing needed for now" choices on the Plan checklist.
            "plan_nothing_needed",
            // V55: the day's Focus items on Today.
            "daily_focus",
            // V66: the personal growth records. Daily Log days point at steps, passion checks at dreams, setbacks
            // and gaps at goals, and verses at vision areas (and reviews at verses, ON DELETE SET NULL).
            "daily_entries",
            "passion_checks",
            "setback_attempts",
            "goal_gaps",
            "chain_plans",
            "chain_full_checks",
            "profile_assessments",
            "criticism_entries",
            "character_entries",
            "relationship_entries",
            // V67: the monthly vision check and Focus next month.
            "monthly_checks",
            // V68: partner stage history (points at partners) and first module opens.
            "partner_status_changes",
            "module_opens",
            "chain_week_actions",
            "report_exports",
            "report_share_links",
            "report_coach_shares",
            // V134 (FR-134-34)
            "situation_coach_shares",
            "management_reports",
            "plan_builder_drafts",
            // V108: the ids of an Excel import that can still be undone.
            "excel_imports",
            "client_error_logs",
            "self_assessment_snapshots",
            "self_assessment_items",
            // V83: the assistant's tool log points at conversations, so first; then its permissions.
            // V90: batches of plan changes (their rows go with them, ON DELETE CASCADE) and the ids of repeated requests.
            "plan_batches",
            "connector_requests",
            "assistant_tool_calls",
            "assistant_permissions",
            "ai_messages",
            "ai_conversations",
            "ai_consent_events",
            "ai_safety_alerts",
            "coach_comments",
            "plan_shares",
            "password_reset_tokens",
            // V93 (BRD V93.0.0): email sign-in requests and the browsers that used them.
            "email_sign_in_requests",
            "email_sign_in_browsers",
            // V23 (UM-FR-24): invitations an admin sent this account.
            "user_invitations",
            // V21 (TF-FR-42): two-factor settings, recovery codes, challenges and devices.
            "sign_in_challenges",
            "trusted_devices",
            "two_factor_recovery_codes",
            "two_factor_settings",
            // V72: connected apps. The change log and allow requests point at connections, so first; tokens go
            // with their connections (ON DELETE CASCADE).
            "connector_changes",
            "connector_previews",
            // V73: one-time download links (their files end within 10 minutes and are swept).
            "connector_downloads",
            "oauth_authorization_requests",
            "oauth_grants",
            "connector_pilot_users",
            // V14 (GA-FR-32): Google links and any open hand-off codes.
            "oauth_handoffs",
            "external_identities",
            // V91: one-time passkey challenges (they point at sessions, so first) and saved devices.
            "webauthn_challenges",
            "user_passkeys",
            "step_up_challenges",
            "auth_sessions",
            "issue_reports",
            "module_completions",
            "chain_assessments",
            "milestones",
            "attitude_checkins",
            // V34: inner blockers reference habits, dreams and reviews; their answers go first.
            "inner_blocker_checkins",
            "inner_blockers",
            "habits",
            "fear_entries",
            "gratitude_entries",
            // V27: Streamline reviews (their items go with them, ON DELETE CASCADE), repeat rules and status
            // history, which reference tasks and steps, so before them.
            // V32: saved suggestions reference reviews, so before them.
            "streamline_suggestion_sets",
            // V32 phase 2: applied batches (their entries go with them, ON DELETE CASCADE).
            "streamline_apply_batches",
            // V32 phase 4: nudges sent and dismissed suggestions.
            "streamline_nudges",
            "streamline_candidate_dismissals",
            // V45: 90-day results reference reviews, so before them.
            "streamline_review_results",
            "streamline_reviews",
            // V31 v1 step 3: review rhythms reference dreams.
            "dream_review_rhythms",
            "task_repeat_rules",
            "task_status_changes",
            "progress_logs",
            "communication_messages",
            "obstacles",
            // V38: helpers reference partners (ON DELETE SET NULL); their obstacle links go with them.
            "helpers",
            "ideal_partner_profiles",
            "goal_synergy_links",
            "partners",
            "reviews",
            "verses",
            "task_items",
            "vision_steps",
            "goals",
            "dreams",
            "vision_areas");

    private final UserScope userScope;
    private final InnerBlockerService innerBlockerService;
    private final InnerBlockerCheckinService innerBlockerCheckinService;
    private final HelperService helperService;
    private final CoachCommentService coachCommentService;
    private final PasswordEncoder passwordEncoder;
    private final JdbcTemplate jdbcTemplate;
    private final EntityManager entityManager;
    private final VisionMappingMapper mapper;
    private final VisionAreaRepository visionAreaRepository;
    private final DreamRepository dreamRepository;
    private final GoalRepository goalRepository;
    private final VisionStepRepository visionStepRepository;
    private final TaskItemRepository taskItemRepository;
    private final PartnerRepository partnerRepository;
    private final CommunicationMessageRepository communicationMessageRepository;
    private final ReviewRepository reviewRepository;
    private final ObstacleRepository obstacleRepository;
    private final ProgressLogRepository progressLogRepository;
    private final GratitudeEntryRepository gratitudeEntryRepository;
    private final GrowthExportService growthExportService;
    private final FearEntryRepository fearEntryRepository;
    private final AttitudeCheckInRepository attitudeCheckInRepository;
    private final HabitRepository habitRepository;
    private final HabitCheckRepository habitCheckRepository;
    private final ChainAssessmentRepository chainAssessmentRepository;
    private final ModuleCompletionRepository moduleCompletionRepository;
    private final MilestoneRepository milestoneRepository;
    private final IdealPartnerProfileRepository idealPartnerProfileRepository;
    private final IssueReportRepository issueReportRepository;
    private final GoalSynergyLinkRepository goalSynergyLinkRepository;
    private final PlanShareRepository planShareRepository;
    private final AiConsentEventRepository aiConsentEventRepository;
    private final AiMessageRepository aiMessageRepository;
    private final SelfAssessmentItemRepository selfAssessmentItemRepository;
    private final SelfAssessmentSnapshotRepository selfAssessmentSnapshotRepository;
    private final StepUpService stepUpService;
    private final SignInMethodsService signInMethodsService;
    private final com.visionmapping.service.twofactor.TwoFactorService twoFactorService;
    private final AccountNotices accountNotices;
    private final com.visionmapping.service.behaviour.BehaviourConsentService behaviourConsentService;
    private final CurrentSituationService currentSituationService;
    private final SituationFileService situationFileService;
    private final DreamMoneyService dreamMoneyService;
    private final PlanCommentService planCommentService;

    /**
     * The password hash is deliberately never part of this. Archived records are.
     * V20 SV-FR-03: it hands over everything at once, so it needs an email code
     * (not read-only, because using the code is a write).
     */
    @Transactional
    @SecurityAudit(value = SecurityEventType.ACCOUNT_EXPORTED)
    public AccountExportResponse exportData() {
        stepUpService.requireFromRequest(StepUpAction.EXPORT_DATA);
        AppUser user = userScope.currentUser();
        Long userId = user.getId();
        // V20 SV-FR-28: a notice to the account email once the download is made.
        accountNotices.changed(AccountNotice.Kind.DATA_EXPORTED, user);
        return AccountExportResponse.builder()
                .account(new AccountExportResponse.Account(user.getFullName(), user.getEmail(), user.getReminderEmail(),
                        user.getAiConsentAt(), user.getCohort() == null ? null : user.getCohort().getName(),
                        user.isShareJournalsWithCoach(), user.getCreatedAt()))
                .coachComments(coachCommentService.mine())
                .visionAreas(visionAreaRepository.findByUser_Id(userId).stream().map(mapper::toResponse).toList())
                .dreams(dreamRepository.findByUser_Id(userId).stream().map(mapper::toResponse).toList())
                .goals(goalRepository.findByUser_Id(userId).stream().map(mapper::toResponse).toList())
                .steps(visionStepRepository.findByUser_Id(userId).stream().map(mapper::toResponse).toList())
                .tasks(taskItemRepository.findByUser_Id(userId).stream().map(mapper::toResponse).toList())
                .partners(partnerRepository.findByUser_Id(userId).stream().map(mapper::toResponse).toList())
                .communicationMessages(communicationMessageRepository.findByUser_Id(userId).stream().map(mapper::toResponse).toList())
                .reviews(reviewRepository.findByUser_Id(userId).stream().map(mapper::toResponse).toList())
                .obstacles(obstacleRepository.findByUser_Id(userId).stream().map(mapper::toResponse).toList())
                .progressLogs(progressLogRepository.findByUser_Id(userId).stream().map(mapper::toResponse).toList())
                .gratitudeEntries(gratitudeEntryRepository.findByUser_Id(userId).stream().map(mapper::toResponse).toList())
                .fearEntries(fearEntryRepository.findByUser_Id(userId).stream().map(mapper::toResponse).toList())
                .attitudeCheckIns(attitudeCheckInRepository.findByUser_IdOrderByCheckInDateAsc(userId).stream()
                        .map(mapper::toResponse).toList())
                .habits(habitRepository.findByUser_Id(userId).stream()
                        .map(habit -> new AccountExportResponse.Habit(habit.getName(), habit.isArchived(),
                                habitCheckRepository.findDatesByHabitId(habit.getId())))
                        .toList())
                .assessments(chainAssessmentRepository.findByUser_IdOrderByTakenOnAsc(userId).stream()
                        .map(assessment -> new AccountExportResponse.Assessment(assessment.getTakenOn(),
                                assessment.getSettlingScore(), assessment.getFearScore(), assessment.getCriticismScore(),
                                assessment.getVisionScore(), assessment.getKnowledgeScore(), assessment.getResourcesScore(),
                                assessment.getPrioritiesScore(), assessment.getPersistenceScore()))
                        .toList())
                .moduleCompletions(moduleCompletionRepository.findByUser_Id(userId).stream()
                        .map(completion -> new AccountExportResponse.ModuleCompletion(completion.getModuleNumber(),
                                completion.getCompletedAt(), completion.getRowsJson(), completion.getCoachRating(),
                                completion.getCoachFeedback(), completion.getCoachRatedAt(), completion.getActionDoneAt(),
                                completion.getActionNote()))
                        .toList())
                .milestones(milestoneRepository.findByUser_Id(userId).stream()
                        .map(milestone -> new AccountExportResponse.Milestone(milestone.getDream().getId(), milestone.getTitle(),
                                milestone.getAchievedOn(), milestone.getNote(), milestone.isArchived()))
                        .toList())
                .idealPartnerProfiles(idealPartnerProfileRepository.findByUser_Id(userId).stream().map(mapper::toResponse).toList())
                .issueReports(issueReportRepository.findByUser_Id(userId).stream().map(mapper::toResponse).toList())
                .goalSynergyLinks(goalSynergyLinkRepository.findByUser_Id(userId).stream()
                        .map(link -> new AccountExportResponse.GoalSynergyLink(link.getGoal().getId(),
                                link.getRelatedGoal().getId(), link.getNote()))
                        .toList())
                .aiConsentEvents(aiConsentEventRepository.findByUser_IdOrderByCreatedAtAsc(userId).stream()
                        .map(event -> new AccountExportResponse.AiConsentEvent(event.getAction(), event.getCreatedAt()))
                        .toList())
                .aiMessages(aiMessageRepository.findByUser_IdOrderByIdAsc(userId).stream()
                        .map(message -> new AccountExportResponse.AiMessage(message.getConversation().getId(),
                                message.getConversation().getTitle(), message.getRole(), message.getContent(),
                                message.getCreatedAt()))
                        .toList())
                .planShares(planShareRepository.findByUser_IdOrderByCreatedAtDesc(userId).stream()
                        .map(share -> new AccountExportResponse.PlanShare(share.getDream().getId(),
                                share.getPartner() == null ? null : share.getPartner().getId(), share.getMessage(),
                                share.getCreatedAt(), share.getExpiresAt(), share.getRevokedAt(), share.getViewCount()))
                        .toList())
                .selfAssessmentItems(selfAssessmentItemRepository.findByUser_Id(userId).stream().map(mapper::toResponse).toList())
                .selfAssessmentSnapshots(selfAssessmentSnapshotRepository.findByUser_IdOrderByTakenOnAsc(userId).stream()
                        .map(snapshot -> new AccountExportResponse.SelfAssessmentSnapshot(snapshot.getDream().getId(),
                                snapshot.getTakenOn(), snapshot.getItemsJson()))
                        .toList())
                .linkedAccounts(signInMethodsService.linkedAccounts(userId))
                .twoFactor(twoFactorService.exportFor(userId))
                .innerBlockers(innerBlockerService.forExport(userId))
                .innerBlockerCheckins(innerBlockerCheckinService.forExport(userId))
                .helpers(helperService.forExport(userId))
                .growth(growthExportService.export(userId))
                .behaviourCheck(behaviourConsentService.forExport(userId))
                .currentSituation(currentSituationService.forUser(userId))
                .situationFiles(situationFileService.forExport(userId))
                .planComments(planCommentService.forExport(userId))
                .stepCosts(dreamMoneyService.stepsForExport(userId))
                .dreamMoney(dreamMoneyService.moneyForExport(userId).stream()
                        .map(money -> new AccountExportResponse.DreamMoney(money.getDreamId(), money.getCurrency(), money.getMoneyLeft(),
                                money.getMoneyMonthly(), money.getGivenOn()))
                        .toList())
                .build();
    }

    @SecurityAudit(value = SecurityEventType.ACCOUNT_DELETED)
    public void deleteAccount(DeleteAccountRequest request) {
        // V20 SV-FR-02: a fresh email code first, never covered by the verified window.
        stepUpService.requireFromRequest(StepUpAction.DELETE_ACCOUNT);
        AppUser user = userScope.currentUser();
        // V14 (GA-FR-32, D-14-3): an account created with Google has no password
        // anyone knows; the fresh email code above is its proof.
        if (user.isPasswordSet()) {
            String password = request.password();
            if (password == null || password.isBlank() || !passwordEncoder.matches(password, user.getPasswordHash())) {
                throw new BusinessRuleException("That password is not correct.");
            }
        }
        // V20 SV-FR-30: a last notice to the deleted account's email, sent only after the deletion is committed.
        accountNotices.changed(AccountNotice.Kind.ACCOUNT_DELETED, user);
        erase(user.getId());
    }

    /**
     * Erases the account and everything it owns, in the caller's transaction, so
     * any failure erases nothing. Shared by self-deletion and, in V23 (UM-FR-37),
     * an admin's permanent delete. The caller sends any notice first.
     */
    public void erase(Long userId) {
        entityManager.flush();
        entityManager.clear();
        for (String table : USER_TABLES_ANONYMISED) {
            jdbcTemplate.update("UPDATE " + table + " SET user_id = NULL WHERE user_id = ?", userId);
        }
        for (String table : USER_TABLES_IN_DELETE_ORDER) {
            jdbcTemplate.update("DELETE FROM " + table + " WHERE user_id = ?", userId);
        }
        jdbcTemplate.update("DELETE FROM app_users WHERE id = ?", userId);
    }
}
