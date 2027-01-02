import { Suspense, useEffect } from 'react';
import { matchPath, Navigate, Route, Routes, useLocation } from 'react-router';
import { lazyPart } from './components/common/lazyPart';
import { ASKED_FOR_DASHBOARD } from './utils/tabMemory';
import { Loading } from './components/common/Loading';
import { PageErrorBoundary } from './components/common/PageErrorBoundary';
import { LanguageSync } from './components/layout/LanguageSync';
import { PageNavigation } from './components/layout/PageNavigation';
import { ProtectedRoute } from './components/layout/ProtectedRoute';
import { useAuth } from './context/AuthContext';
import { usePageTiming } from './utils/pageTiming';
import { useFailureCare } from './hooks/useFailureCare';
import { useKhmerMissing } from './hooks/useKhmerMissing';
import { useI18n } from './i18n/I18nContext';
import { useLoadAhead } from './hooks/useLoadAhead';
import { currentLanguage } from './i18n/translate';
import { AuthLayout } from './layouts/AuthLayout';
import { LoginPage } from './pages/LoginPage';

// The authenticated pages are code-split: each becomes its own chunk loaded on
// navigation, instead of everything shipping in one bundle. This is what keeps
// Recharts (used only by the dashboard) out of the initial download — the login
// screen no longer pays to download the charting library. The pages use named
// exports, so each import maps its name onto the default lazy() expects. V100: lazyPart()
// is lazy() that can load a file again after a failure.
// V100 (NFR-100-01): the menu and top bar too; the sign-in page does not need them.
// Only for someone signed in, so the sign-in page does not carry it (NFR-100-01).
// V100 (NFR-100-01): most visits to the sign-in page never create an account.
const RegisterPage = lazyPart(() => import('./pages/RegisterPage').then((m) => ({ default: m.RegisterPage })));
const StartOnToday = lazyPart(() => import('./components/today/StartOnToday').then((m) => ({ default: m.StartOnToday })));
const AppFrame = lazyPart(() => import('./components/layout/AppFrame').then((m) => ({ default: m.AppFrame })), { early: 'first' });
const DashboardPage = lazyPart(() => import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage })), { early: true });
const RecordDetailPage = lazyPart(() => import('./pages/RecordDetailPage').then((m) => ({ default: m.RecordDetailPage })), { early: true });
const TodayPage = lazyPart(() => import('./pages/TodayPage').then((m) => ({ default: m.TodayPage })), { early: 'first' });
const JournalPage = lazyPart(() => import('./pages/JournalPage').then((m) => ({ default: m.JournalPage })));
const MySituationPage = lazyPart(() => import('./pages/MySituationPage').then((m) => ({ default: m.MySituationPage })));
const StrengthsPage = lazyPart(() => import('./pages/StrengthsPage').then((m) => ({ default: m.StrengthsPage })));
const AssessmentPage = lazyPart(() => import('./pages/AssessmentPage').then((m) => ({ default: m.AssessmentPage })));
const ModulesPage = lazyPart(() => import('./pages/ModulesPage').then((m) => ({ default: m.ModulesPage })));
const ModuleDetailPage = lazyPart(() => import('./pages/ModuleDetailPage').then((m) => ({ default: m.ModuleDetailPage })));
const PlanPage = lazyPart(() => import('./pages/PlanPage').then((m) => ({ default: m.PlanPage })));
const AccountSettingsPage = lazyPart(() => import('./pages/AccountSettingsPage').then((m) => ({ default: m.AccountSettingsPage })));
const ModuleContentPage = lazyPart(() => import('./pages/ModuleContentPage').then((m) => ({ default: m.ModuleContentPage })));
const CoachPage = lazyPart(() => import('./pages/CoachPage').then((m) => ({ default: m.CoachPage })));
const CoachParticipantPage = lazyPart(() => import('./pages/CoachParticipantPage').then((m) => ({ default: m.CoachParticipantPage })));
const CoachSharedReportPage = lazyPart(() => import('./pages/CoachSharedReportPage').then((m) => ({ default: m.CoachSharedReportPage })));
const CohortsPage = lazyPart(() => import('./pages/CohortsPage').then((m) => ({ default: m.CohortsPage })));
const GrowthMetricsPage = lazyPart(() => import('./pages/GrowthMetricsPage').then((m) => ({ default: m.GrowthMetricsPage })));
const SecurityLogPage = lazyPart(() => import('./pages/SecurityLogPage').then((m) => ({ default: m.SecurityLogPage })));
const InterfaceTextPage = lazyPart(() => import('./pages/InterfaceTextPage').then((m) => ({ default: m.InterfaceTextPage })));
const UndatedStepsPage = lazyPart(() => import('./pages/UndatedStepsPage').then((m) => ({ default: m.UndatedStepsPage })));
const VisionAreasPage = lazyPart(() => import('./pages/VisionAreasPage').then((m) => ({ default: m.VisionAreasPage })));
const DreamsPage = lazyPart(() => import('./pages/DreamsPage').then((m) => ({ default: m.DreamsPage })), { early: true });
const PlanBuilderPage = lazyPart(() => import('./pages/PlanBuilderPage').then((m) => ({ default: m.PlanBuilderPage })));
const DreamCoachStartPage = lazyPart(() => import('./pages/DreamCoachStartPage').then((m) => ({ default: m.DreamCoachStartPage })));
const DreamDetailPage = lazyPart(() => import('./pages/DreamDetailPage').then((m) => ({ default: m.DreamDetailPage })), { early: true });
const VisionTimelinePage = lazyPart(() => import('./pages/VisionTimelinePage').then((m) => ({ default: m.VisionTimelinePage })));
// V128 (BRD 128.0.0): the Roadmap under the Vision Map.
const VisionRoadmapPage = lazyPart(() => import('./pages/VisionRoadmapPage').then((m) => ({ default: m.VisionRoadmapPage })));
// V18 (BRD 18.0.0): the Management Report under the Vision Map.
const ManagementReportPage = lazyPart(() => import('./pages/ManagementReportPage').then((m) => ({ default: m.ManagementReportPage })));
const SavedReportsPage = lazyPart(() => import('./pages/SavedReportsPage').then((m) => ({ default: m.SavedReportsPage })));
const SavedReportPage = lazyPart(() => import('./pages/SavedReportPage').then((m) => ({ default: m.SavedReportPage })));
const GoalsPage = lazyPart(() => import('./pages/GoalsPage').then((m) => ({ default: m.GoalsPage })), { early: true });
const StepsPage = lazyPart(() => import('./pages/StepsPage').then((m) => ({ default: m.StepsPage })), { early: true });
const TasksBoardPage = lazyPart(() => import('./pages/TasksBoardPage').then((m) => ({ default: m.TasksBoardPage })), { early: true });
// V80 (FR-80-11, FR-80-13): /partners and /helpers are the two sections of Who can help.
const WhoCanHelpPage = lazyPart(() => import('./pages/WhoCanHelpPage').then((m) => ({ default: m.WhoCanHelpPage })));
const HelpersCategoryRedirect = lazyPart(() => import('./pages/HelpersPage').then((m) => ({ default: m.HelpersCategoryRedirect })));
const PartnerDetailPage = lazyPart(() => import('./pages/PartnerDetailPage').then((m) => ({ default: m.PartnerDetailPage })));
const WorkStylePage = lazyPart(() => import('./pages/WorkStylePage').then((m) => ({ default: m.WorkStylePage })));
const ObstaclesPage = lazyPart(() => import('./pages/ObstaclesPage').then((m) => ({ default: m.ObstaclesPage })));
const CommunicationBuilderPage = lazyPart(() => import('./pages/CommunicationBuilderPage').then((m) => ({ default: m.CommunicationBuilderPage })));
const ReviewsPage = lazyPart(() => import('./pages/ReviewsPage').then((m) => ({ default: m.ReviewsPage })));
const ReviewsHistoryPage = lazyPart(() => import('./pages/ReviewsHistoryPage').then((m) => ({ default: m.ReviewsHistoryPage })));
const StreamlineListPage = lazyPart(() => import('./pages/StreamlineListPage').then((m) => ({ default: m.StreamlineListPage })));
const StreamlineStartPage = lazyPart(() => import('./pages/StreamlineListPage').then((m) => ({ default: m.StreamlineStartPage })));
const StreamlineReviewPage = lazyPart(() => import('./pages/StreamlineReviewPage').then((m) => ({ default: m.StreamlineReviewPage })));
const InsightsPage = lazyPart(() => import('./pages/InsightsPage').then((m) => ({ default: m.InsightsPage })));
const IssueReportsPage = lazyPart(() => import('./pages/IssueReportsPage').then((m) => ({ default: m.IssueReportsPage })));
const ReviewReadPage = lazyPart(() => import('./pages/ReviewReadPage').then((m) => ({ default: m.ReviewReadPage })));
const SharedByMePage = lazyPart(() => import('./pages/SharedByMePage').then((m) => ({ default: m.SharedByMePage })));
const ImportExportPage = lazyPart(() => import('./pages/ImportExportPage').then((m) => ({ default: m.ImportExportPage })));
const AppearanceSettingsPage = lazyPart(() => import('./pages/AppearanceSettingsPage').then((m) => ({ default: m.AppearanceSettingsPage })));
const ForgotPasswordPage = lazyPart(() => import('./pages/ForgotPasswordPage').then((m) => ({ default: m.ForgotPasswordPage })));
const ResetPasswordPage = lazyPart(() => import('./pages/ResetPasswordPage').then((m) => ({ default: m.ResetPasswordPage })));
const OAuthGoogleStartPage = lazyPart(() => import('./pages/OAuthGoogleStartPage').then((m) => ({ default: m.OAuthGoogleStartPage })));
const OAuthGoogleErrorPage = lazyPart(() => import('./pages/OAuthGoogleErrorPage').then((m) => ({ default: m.OAuthGoogleErrorPage })));
const OAuthGoogleCallbackPage = lazyPart(() => import('./pages/OAuthGoogleCallbackPage').then((m) => ({ default: m.OAuthGoogleCallbackPage })));
const TwoFactorChallengePage = lazyPart(() => import('./pages/TwoFactorChallengePage').then((m) => ({ default: m.TwoFactorChallengePage })));
const EmailFirstQuestionPage = lazyPart(() => import('./pages/EmailFirstQuestionPage').then((m) => ({ default: m.EmailFirstQuestionPage })));
const EmailSignInPage = lazyPart(() => import('./pages/EmailSignInPage').then((m) => ({ default: m.EmailSignInPage })));
const EmailSignInLinkPage = lazyPart(() => import('./pages/EmailSignInLinkPage').then((m) => ({ default: m.EmailSignInLinkPage })));
const AccountLinkingPage = lazyPart(() => import('./pages/AccountLinkingPage').then((m) => ({ default: m.AccountLinkingPage })));
const DreamCoachPage = lazyPart(() => import('./pages/DreamCoachPage').then((m) => ({ default: m.DreamCoachPage })));
const BibleSettingsPage = lazyPart(() => import('./pages/BibleSettingsPage').then((m) => ({ default: m.BibleSettingsPage })));
const AiSettingsPage = lazyPart(() => import('./pages/AiSettingsPage').then((m) => ({ default: m.AiSettingsPage })));
const SharedPlanPage = lazyPart(() => import('./pages/SharedPlanPage').then((m) => ({ default: m.SharedPlanPage })));
const SharedReportPage = lazyPart(() => import('./pages/SharedReportPage').then((m) => ({ default: m.SharedReportPage })));
const ReminderLinkPage = lazyPart(() => import('./pages/ReminderLinkPage').then((m) => ({ default: m.ReminderLinkPage })));
const TwoFactorAdminPage = lazyPart(() => import('./pages/TwoFactorAdminPage').then((m) => ({ default: m.TwoFactorAdminPage })));
const UsersPage = lazyPart(() => import('./pages/UsersPage').then((m) => ({ default: m.UsersPage })));
const RolesPage = lazyPart(() => import('./pages/RolesPage').then((m) => ({ default: m.RolesPage })));
const ConnectPage = lazyPart(() => import('./pages/ConnectPage').then((m) => ({ default: m.ConnectPage })));
const ConnectClaudeHelpPage = lazyPart(() => import('./pages/ConnectClaudeHelpPage').then((m) => ({ default: m.ConnectClaudeHelpPage })));
const SecurityAccessPage = lazyPart(() => import('./pages/SecurityAccessPage').then((m) => ({ default: m.SecurityAccessPage })));
const AcceptInvitationPage = lazyPart(() => import('./pages/AcceptInvitationPage').then((m) => ({ default: m.AcceptInvitationPage })));
const SecuritySettingsPage = lazyPart(() => import('./pages/SecuritySettingsPage').then((m) => ({ default: m.SecuritySettingsPage })));
// V66 (BRD 66): the personal growth tools.
const DailyLogPage = lazyPart(() => import('./pages/DailyLogPage').then((m) => ({ default: m.DailyLogPage })));
const VersesPage = lazyPart(() => import('./pages/VersesPage').then((m) => ({ default: m.VersesPage })));
const ProfileAssessmentPage = lazyPart(() => import('./pages/ProfileAssessmentPage').then((m) => ({ default: m.ProfileAssessmentPage })));
const ChainPlansPage = lazyPart(() => import('./pages/ChainPlansPage').then((m) => ({ default: m.ChainPlansPage })));
const PassionCheckPage = lazyPart(() => import('./pages/PassionCheckPage').then((m) => ({ default: m.PassionCheckPage })));
const SetbacksPage = lazyPart(() => import('./pages/SetbacksPage').then((m) => ({ default: m.SetbacksPage })));
const CriticismLogPage = lazyPart(() => import('./pages/CriticismLogPage').then((m) => ({ default: m.CriticismLogPage })));
const CharacterLogPage = lazyPart(() => import('./pages/CharacterLogPage').then((m) => ({ default: m.CharacterLogPage })));
const RelationshipLogPage = lazyPart(() => import('./pages/RelationshipLogPage').then((m) => ({ default: m.RelationshipLogPage })));
const NotFoundPage = lazyPart(() => import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage })));
const BuildMyPlanPage = lazyPart(() => import('./pages/BuildMyPlanPage').then((m) => ({ default: m.BuildMyPlanPage })));

/** V100 (FR-100-16): fetched in advance once a signed-in person's first page is there. */
const LOAD_AHEAD = [TodayPage, TasksBoardPage, DreamDetailPage];

/**
 * V100 (FR-100-17): the pages most often opened by their address. Their file is
 * fetched while the session is renewed, instead of after it.
 */
const OPENED_BY_ADDRESS = [
  ['/', DashboardPage], ['/today', TodayPage], ['/tasks', TasksBoardPage], ['/goals', GoalsPage], ['/steps', StepsPage],
  ['/dreams', DreamsPage], ['/vision-map', DreamDetailPage], ['/:kind/:recordId', RecordDetailPage],
] as const;

export function App() {
  useFailureCare();
  useKhmerMissing();
  // V114 (FR-114-02): the language switch draws the open page again, wherever its texts come from.
  useI18n();
  const { isAuthenticated, restoring, token } = useAuth();
  const { pathname } = useLocation();
  // V130 (FR-130-04): the speed of the first page of a visit.
  usePageTiming(token, isAuthenticated || restoring, pathname);
  // V158 (FR-158-07): in Khmer a page brings its texts, which are fetched only when it is opened.
  useLoadAhead(isAuthenticated && currentLanguage() !== 'km', LOAD_AHEAD);
  useEffect(() => {
    if (restoring) void OPENED_BY_ADDRESS.find(([path]) => matchPath(path, pathname))?.[1].preload();
    // Only for the address the app was opened with.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    // V100 (FR-100-01): for the pages without the menu; AppLayout has its own around the page.
    <PageErrorBoundary frame={(message) => <AuthLayout>{message}</AuthLayout>}>
    <Suspense fallback={<Loading />}>
      <PageNavigation />
      <LanguageSync />
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<Suspense fallback={<Loading />}><RegisterPage /></Suspense>} />
        {/* Public: recovery is for users who cannot sign in. */}
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        {/* Public: V23 (UM-FR-24) a person an admin added chooses their password. */}
        <Route path="/invitation" element={<AcceptInvitationPage />} />
        {/* Public: the Google OAuth flow happens while signed out. */}
        <Route path="/oauth/google" element={<OAuthGoogleStartPage />} />
        <Route path="/oauth/google/callback" element={<OAuthGoogleCallbackPage />} />
        <Route path="/oauth/google/error" element={<OAuthGoogleErrorPage />} />
        <Route path="/oauth/google/link" element={<AccountLinkingPage />} />
        {/* V21: the second step of signing in, before a session exists. */}
        <Route path="/sign-in/two-factor" element={<TwoFactorChallengePage />} />
        {/* V93 (FR-93-35): the owner's question after a first email sign-in, before a session exists. */}
        {/* V93: email sign-in (FR-93-21, FR-93-25); public, the link or code is the key. */}
        <Route path="/sign-in/email" element={<EmailSignInPage />} />
        <Route path="/sign-in/email/link" element={<EmailSignInLinkPage />} />
        <Route path="/sign-in/email/first" element={<EmailFirstQuestionPage />} />
        {/* Public: V9 (v0.1 FR-10) a partner opens a shared plan without an account. */}
        <Route path="/shared/:token" element={<SharedPlanPage />} />
        {/* Public: V19 RM-FR-47 a reviewer opens a shared final report without an account. */}
        <Route path="/shared-report/:token" element={<SharedReportPage />} />
        {/* Public: V87 (FR-87-12) the page behind a reminder's Done, Move to tomorrow and Turn off links. */}
        <Route path="/reminder" element={<ReminderLinkPage />} />
        <Route element={<ProtectedRoute />}>
          {/* V72 (FR-72-04): "Allow Claude?" stands alone, without the app's menus. */}
          <Route path="/connect" element={<ConnectPage />} />
        </Route>
        {/* V100 (FR-100-17): the menu and title show while the session is renewed; AppLayout holds the page back until then. */}
        <Route element={<ProtectedRoute frameFirst />}>
          <Route element={<AppFrame />}>
            <Route path="/connect/claude" element={<ConnectClaudeHelpPage />} />
            {/* V55 (FR-55-13): Start on Today opens Today first, once per session. */}
            <Route index element={<StartOnToday><DashboardPage /></StartOnToday>} />
            <Route path="/today" element={<TodayPage />} />
            <Route path="/daily-log" element={<DailyLogPage />} />
            <Route path="/verses" element={<VersesPage />} />
            <Route path="/profile-assessment" element={<ProfileAssessmentPage />} />
            <Route path="/chain-plans" element={<ChainPlansPage />} />
            <Route path="/passion-check" element={<PassionCheckPage />} />
            <Route path="/setbacks" element={<SetbacksPage />} />
            <Route path="/criticism-log" element={<CriticismLogPage />} />
            <Route path="/character-log" element={<CharacterLogPage />} />
            <Route path="/relationship-log" element={<RelationshipLogPage />} />
            <Route path="/build-my-plan" element={<BuildMyPlanPage />} />
            <Route path="/journal" element={<JournalPage />} />
            <Route path="/assessment" element={<AssessmentPage />} />
            <Route path="/my-situation" element={<MySituationPage />} />
            <Route path="/strengths" element={<StrengthsPage />} />
            <Route path="/modules" element={<ModulesPage />} />
            <Route path="/modules/:moduleNumber" element={<ModuleDetailPage />} />
            <Route path="/plan" element={<PlanPage />} />
            <Route path="/vision-areas" element={<VisionAreasPage />} />
            <Route path="/dreams" element={<DreamsPage />} />
            <Route path="/dreams/:dreamId" element={<DreamDetailPage />} />
            <Route path="/dreams/:dreamId/build" element={<PlanBuilderPage />} />
            {/* V31 v1: Start a dream, its area and dream stages, before the dream exists. */}
            <Route path="/plan/new" element={<DreamCoachStartPage />} />
            <Route path="/vision-map" element={<DreamDetailPage />} />
            <Route path="/vision-map/timeline" element={<VisionTimelinePage />} />
            <Route path="/vision-map/roadmap" element={<VisionRoadmapPage />} />
            <Route path="/vision-map/report" element={<ManagementReportPage />} />
            {/* V118 (FR-118-25): the address in reminders sent before V118. */}
            <Route path="/reports" element={<Navigate to="/vision-map/reports" replace />} />
            <Route path="/vision-map/reports" element={<SavedReportsPage />} />
            <Route path="/vision-map/reports/:id" element={<SavedReportPage />} />
            <Route path="/goals" element={<GoalsPage />} />
            <Route path="/goals/:recordId" element={<RecordDetailPage kind="goal" />} />
            <Route path="/steps/undated" element={<UndatedStepsPage />} />
            <Route path="/steps" element={<StepsPage />} />
            <Route path="/steps/:recordId" element={<RecordDetailPage kind="step" />} />
            <Route path="/tasks" element={<TasksBoardPage />} />
            <Route path="/tasks/:recordId" element={<RecordDetailPage kind="task" />} />
            <Route path="/who-can-help" element={<WhoCanHelpPage section="people" />} />
            <Route path="/partners" element={<WhoCanHelpPage section="people" />} />
            <Route path="/partners/:partnerId" element={<PartnerDetailPage />} />
            <Route path="/work-style" element={<WorkStylePage />} />
            <Route path="/obstacles" element={<ObstaclesPage />} />
            {/* V38.1 (D-38.1-2, D-38.1-5): one Helpers page; the old category addresses open it filtered. */}
            <Route path="/helpers" element={<WhoCanHelpPage section="resources" />} />
            <Route path="/helpers/:category" element={<HelpersCategoryRedirect />} />
            <Route path="/communication" element={<CommunicationBuilderPage />} />
            <Route path="/reviews" element={<ReviewsPage />} />
            {/* V81 (FR-81-24, D-81-6): every past review; /reviews without a type opens it. */}
            <Route path="/reviews/history" element={<ReviewsHistoryPage />} />
            <Route path="/reviews/:reviewId" element={<ReviewReadPage />} />
            {/* V27: the Streamline review (BRD 27). */}
            <Route path="/streamline" element={<StreamlineListPage />} />
            <Route path="/streamline/new" element={<StreamlineStartPage />} />
            <Route path="/streamline/:id" element={<StreamlineReviewPage />} />
            <Route path="/insights" element={<InsightsPage />} />
            <Route path="/issue-reports" element={<IssueReportsPage />} />
            <Route path="/import-export" element={<ImportExportPage />} />
            <Route path="/shared-by-me" element={<SharedByMePage />} />
            {/* FR-39.5 */}
            <Route path="/settings/appearance" element={<AppearanceSettingsPage />} />
            <Route path="/settings/module-content" element={<ModuleContentPage />} />
            <Route path="/settings/interface-text" element={<InterfaceTextPage />} />
            {/* V9: coaches and cohorts */}
            <Route path="/settings/cohorts" element={<CohortsPage />} />
            <Route path="/settings/security-log" element={<SecurityLogPage />} />
            <Route path="/settings/growth-metrics" element={<GrowthMetricsPage />} />
            {/* V23: users and roles */}
            <Route path="/settings/users" element={<UsersPage />} />
            <Route path="/settings/roles" element={<RolesPage />} />
            {/* V24: sign-in methods (Security access) */}
            <Route path="/settings/security-access" element={<SecurityAccessPage />} />
            <Route path="/settings/two-factor" element={<TwoFactorAdminPage />} />
            <Route path="/settings/ai" element={<AiSettingsPage />} />
            <Route path="/settings/bible" element={<BibleSettingsPage />} />
            <Route path="/dream-coach" element={<DreamCoachPage />} />
            <Route path="/coach" element={<CoachPage />} />
            <Route path="/coach/participants/:userId" element={<CoachParticipantPage />} />
            {/* V19 RM-FR-50 */}
            <Route path="/coach/participants/:userId/reports/:reportId" element={<CoachSharedReportPage />} />
            <Route path="/coach/participants/:userId/streamline/:reviewId" element={<StreamlineReviewPage coach />} />
            <Route path="/settings/account" element={<AccountSettingsPage />} />
            <Route path="/settings/security" element={<SecuritySettingsPage />} />
            {/* V102 (FR-102-22): the Dashboard's own name leads to it; any other unknown address says so. */}
            <Route path="/dashboard" element={<Navigate to="/" replace state={ASKED_FOR_DASHBOARD} />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Route>
      </Routes>
    </Suspense>
    </PageErrorBoundary>
  );
}
