import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router';
import { AppLayout } from './components/layout/AppLayout';
import { Loading } from './components/common/Loading';
import { LanguageSync } from './components/layout/LanguageSync';
import { PageNavigation } from './components/layout/PageNavigation';
import { ProtectedRoute } from './components/layout/ProtectedRoute';
import { StartOnToday } from './components/today/StartOnToday';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';

// The authenticated pages are code-split: each becomes its own chunk loaded on
// navigation, instead of everything shipping in one bundle. This is what keeps
// Recharts (used only by the dashboard) out of the initial download — the login
// screen no longer pays to download the charting library. The pages use named
// exports, so each import maps its name onto the default lazy() expects.
const DashboardPage = lazy(() => import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const RecordDetailPage = lazy(() => import('./pages/RecordDetailPage').then((m) => ({ default: m.RecordDetailPage })));
const TodayPage = lazy(() => import('./pages/TodayPage').then((m) => ({ default: m.TodayPage })));
const JournalPage = lazy(() => import('./pages/JournalPage').then((m) => ({ default: m.JournalPage })));
const StrengthsPage = lazy(() => import('./pages/StrengthsPage').then((m) => ({ default: m.StrengthsPage })));
const AssessmentPage = lazy(() => import('./pages/AssessmentPage').then((m) => ({ default: m.AssessmentPage })));
const ModulesPage = lazy(() => import('./pages/ModulesPage').then((m) => ({ default: m.ModulesPage })));
const ModuleDetailPage = lazy(() => import('./pages/ModuleDetailPage').then((m) => ({ default: m.ModuleDetailPage })));
const PlanPage = lazy(() => import('./pages/PlanPage').then((m) => ({ default: m.PlanPage })));
const AccountSettingsPage = lazy(() => import('./pages/AccountSettingsPage').then((m) => ({ default: m.AccountSettingsPage })));
const ModuleContentPage = lazy(() => import('./pages/ModuleContentPage').then((m) => ({ default: m.ModuleContentPage })));
const CoachPage = lazy(() => import('./pages/CoachPage').then((m) => ({ default: m.CoachPage })));
const CoachParticipantPage = lazy(() => import('./pages/CoachParticipantPage').then((m) => ({ default: m.CoachParticipantPage })));
const CoachSharedReportPage = lazy(() => import('./pages/CoachSharedReportPage').then((m) => ({ default: m.CoachSharedReportPage })));
const CohortsPage = lazy(() => import('./pages/CohortsPage').then((m) => ({ default: m.CohortsPage })));
const GrowthMetricsPage = lazy(() => import('./pages/GrowthMetricsPage').then((m) => ({ default: m.GrowthMetricsPage })));
const SecurityLogPage = lazy(() => import('./pages/SecurityLogPage').then((m) => ({ default: m.SecurityLogPage })));
const InterfaceTextPage = lazy(() => import('./pages/InterfaceTextPage').then((m) => ({ default: m.InterfaceTextPage })));
const UndatedStepsPage = lazy(() => import('./pages/UndatedStepsPage').then((m) => ({ default: m.UndatedStepsPage })));
const VisionAreasPage = lazy(() => import('./pages/VisionAreasPage').then((m) => ({ default: m.VisionAreasPage })));
const DreamsPage = lazy(() => import('./pages/DreamsPage').then((m) => ({ default: m.DreamsPage })));
const PlanBuilderPage = lazy(() => import('./pages/PlanBuilderPage').then((m) => ({ default: m.PlanBuilderPage })));
const DreamCoachStartPage = lazy(() => import('./pages/DreamCoachStartPage').then((m) => ({ default: m.DreamCoachStartPage })));
const DreamDetailPage = lazy(() => import('./pages/DreamDetailPage').then((m) => ({ default: m.DreamDetailPage })));
const VisionTimelinePage = lazy(() => import('./pages/VisionTimelinePage').then((m) => ({ default: m.VisionTimelinePage })));
// V18 (BRD 18.0.0): the Management Report under the Vision Map.
const ManagementReportPage = lazy(() => import('./pages/ManagementReportPage').then((m) => ({ default: m.ManagementReportPage })));
const SavedReportsPage = lazy(() => import('./pages/SavedReportsPage').then((m) => ({ default: m.SavedReportsPage })));
const SavedReportPage = lazy(() => import('./pages/SavedReportPage').then((m) => ({ default: m.SavedReportPage })));
const GoalsPage = lazy(() => import('./pages/GoalsPage').then((m) => ({ default: m.GoalsPage })));
const StepsPage = lazy(() => import('./pages/StepsPage').then((m) => ({ default: m.StepsPage })));
const TasksBoardPage = lazy(() => import('./pages/TasksBoardPage').then((m) => ({ default: m.TasksBoardPage })));
// V80 (FR-80-11, FR-80-13): /partners and /helpers are the two sections of Who can help.
const WhoCanHelpPage = lazy(() => import('./pages/WhoCanHelpPage').then((m) => ({ default: m.WhoCanHelpPage })));
const HelpersCategoryRedirect = lazy(() => import('./pages/HelpersPage').then((m) => ({ default: m.HelpersCategoryRedirect })));
const PartnerDetailPage = lazy(() => import('./pages/PartnerDetailPage').then((m) => ({ default: m.PartnerDetailPage })));
const WorkStylePage = lazy(() => import('./pages/WorkStylePage').then((m) => ({ default: m.WorkStylePage })));
const ObstaclesPage = lazy(() => import('./pages/ObstaclesPage').then((m) => ({ default: m.ObstaclesPage })));
const CommunicationBuilderPage = lazy(() => import('./pages/CommunicationBuilderPage').then((m) => ({ default: m.CommunicationBuilderPage })));
const ReviewsPage = lazy(() => import('./pages/ReviewsPage').then((m) => ({ default: m.ReviewsPage })));
const ReviewsHistoryPage = lazy(() => import('./pages/ReviewsHistoryPage').then((m) => ({ default: m.ReviewsHistoryPage })));
const StreamlineListPage = lazy(() => import('./pages/StreamlineListPage').then((m) => ({ default: m.StreamlineListPage })));
const StreamlineStartPage = lazy(() => import('./pages/StreamlineListPage').then((m) => ({ default: m.StreamlineStartPage })));
const StreamlineReviewPage = lazy(() => import('./pages/StreamlineReviewPage').then((m) => ({ default: m.StreamlineReviewPage })));
const InsightsPage = lazy(() => import('./pages/InsightsPage').then((m) => ({ default: m.InsightsPage })));
const IssueReportsPage = lazy(() => import('./pages/IssueReportsPage').then((m) => ({ default: m.IssueReportsPage })));
const ImportExportPage = lazy(() => import('./pages/ImportExportPage').then((m) => ({ default: m.ImportExportPage })));
const AppearanceSettingsPage = lazy(() => import('./pages/AppearanceSettingsPage').then((m) => ({ default: m.AppearanceSettingsPage })));
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage').then((m) => ({ default: m.ForgotPasswordPage })));
const ResetPasswordPage = lazy(() => import('./pages/ResetPasswordPage').then((m) => ({ default: m.ResetPasswordPage })));
const OAuthGoogleStartPage = lazy(() => import('./pages/OAuthGoogleStartPage').then((m) => ({ default: m.OAuthGoogleStartPage })));
const OAuthGoogleErrorPage = lazy(() => import('./pages/OAuthGoogleErrorPage').then((m) => ({ default: m.OAuthGoogleErrorPage })));
const OAuthGoogleCallbackPage = lazy(() => import('./pages/OAuthGoogleCallbackPage').then((m) => ({ default: m.OAuthGoogleCallbackPage })));
const TwoFactorChallengePage = lazy(() => import('./pages/TwoFactorChallengePage').then((m) => ({ default: m.TwoFactorChallengePage })));
const EmailFirstQuestionPage = lazy(() => import('./pages/EmailFirstQuestionPage').then((m) => ({ default: m.EmailFirstQuestionPage })));
const EmailSignInPage = lazy(() => import('./pages/EmailSignInPage').then((m) => ({ default: m.EmailSignInPage })));
const EmailSignInLinkPage = lazy(() => import('./pages/EmailSignInLinkPage').then((m) => ({ default: m.EmailSignInLinkPage })));
const AccountLinkingPage = lazy(() => import('./pages/AccountLinkingPage').then((m) => ({ default: m.AccountLinkingPage })));
const DreamCoachPage = lazy(() => import('./pages/DreamCoachPage').then((m) => ({ default: m.DreamCoachPage })));
const AiSettingsPage = lazy(() => import('./pages/AiSettingsPage').then((m) => ({ default: m.AiSettingsPage })));
const SharedPlanPage = lazy(() => import('./pages/SharedPlanPage').then((m) => ({ default: m.SharedPlanPage })));
const SharedReportPage = lazy(() => import('./pages/SharedReportPage').then((m) => ({ default: m.SharedReportPage })));
const ReminderLinkPage = lazy(() => import('./pages/ReminderLinkPage').then((m) => ({ default: m.ReminderLinkPage })));
const TwoFactorAdminPage = lazy(() => import('./pages/TwoFactorAdminPage').then((m) => ({ default: m.TwoFactorAdminPage })));
const UsersPage = lazy(() => import('./pages/UsersPage').then((m) => ({ default: m.UsersPage })));
const RolesPage = lazy(() => import('./pages/RolesPage').then((m) => ({ default: m.RolesPage })));
const ConnectPage = lazy(() => import('./pages/ConnectPage').then((m) => ({ default: m.ConnectPage })));
const ConnectClaudeHelpPage = lazy(() => import('./pages/ConnectClaudeHelpPage').then((m) => ({ default: m.ConnectClaudeHelpPage })));
const SecurityAccessPage = lazy(() => import('./pages/SecurityAccessPage').then((m) => ({ default: m.SecurityAccessPage })));
const AcceptInvitationPage = lazy(() => import('./pages/AcceptInvitationPage').then((m) => ({ default: m.AcceptInvitationPage })));
const SecuritySettingsPage = lazy(() => import('./pages/SecuritySettingsPage').then((m) => ({ default: m.SecuritySettingsPage })));
// V66 (BRD 66): the personal growth tools.
const DailyLogPage = lazy(() => import('./pages/DailyLogPage').then((m) => ({ default: m.DailyLogPage })));
const VersesPage = lazy(() => import('./pages/VersesPage').then((m) => ({ default: m.VersesPage })));
const ProfileAssessmentPage = lazy(() => import('./pages/ProfileAssessmentPage').then((m) => ({ default: m.ProfileAssessmentPage })));
const ChainPlansPage = lazy(() => import('./pages/ChainPlansPage').then((m) => ({ default: m.ChainPlansPage })));
const PassionCheckPage = lazy(() => import('./pages/PassionCheckPage').then((m) => ({ default: m.PassionCheckPage })));
const SetbacksPage = lazy(() => import('./pages/SetbacksPage').then((m) => ({ default: m.SetbacksPage })));
const CriticismLogPage = lazy(() => import('./pages/CriticismLogPage').then((m) => ({ default: m.CriticismLogPage })));
const CharacterLogPage = lazy(() => import('./pages/CharacterLogPage').then((m) => ({ default: m.CharacterLogPage })));
const RelationshipLogPage = lazy(() => import('./pages/RelationshipLogPage').then((m) => ({ default: m.RelationshipLogPage })));
const BuildMyPlanPage = lazy(() => import('./pages/BuildMyPlanPage').then((m) => ({ default: m.BuildMyPlanPage })));

export function App() {
  return (
    <Suspense fallback={<Loading />}>
      <PageNavigation />
      <LanguageSync />
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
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
          <Route element={<AppLayout />}>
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
            <Route path="/strengths" element={<StrengthsPage />} />
            <Route path="/modules" element={<ModulesPage />} />
            <Route path="/modules/:moduleNumber" element={<ModuleDetailPage />} />
            <Route path="/plan" element={<PlanPage />} />
            <Route path="/vision-areas" element={<VisionAreasPage />} />
            <Route path="/dreams" element={<DreamsPage />} />
            <Route path="/dreams/:dreamId" element={<DreamDetailPage />} />
            <Route path="/dreams/:dreamId/build" element={<PlanBuilderPage />} />
            {/* V31 v1: the Dream Coach's area and dream stages, before the dream exists. */}
            <Route path="/plan/new" element={<DreamCoachStartPage />} />
            <Route path="/vision-map" element={<DreamDetailPage />} />
            <Route path="/vision-map/timeline" element={<VisionTimelinePage />} />
            <Route path="/vision-map/report" element={<ManagementReportPage />} />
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
            {/* V27: the Streamline review (BRD 27). */}
            <Route path="/streamline" element={<StreamlineListPage />} />
            <Route path="/streamline/new" element={<StreamlineStartPage />} />
            <Route path="/streamline/:id" element={<StreamlineReviewPage />} />
            <Route path="/insights" element={<InsightsPage />} />
            <Route path="/issue-reports" element={<IssueReportsPage />} />
            <Route path="/import-export" element={<ImportExportPage />} />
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
            <Route path="/dream-coach" element={<DreamCoachPage />} />
            <Route path="/coach" element={<CoachPage />} />
            <Route path="/coach/participants/:userId" element={<CoachParticipantPage />} />
            {/* V19 RM-FR-50 */}
            <Route path="/coach/participants/:userId/reports/:reportId" element={<CoachSharedReportPage />} />
            <Route path="/coach/participants/:userId/streamline/:reviewId" element={<StreamlineReviewPage coach />} />
            <Route path="/settings/account" element={<AccountSettingsPage />} />
            <Route path="/settings/security" element={<SecuritySettingsPage />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
