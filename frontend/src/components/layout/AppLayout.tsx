import { lazy, Suspense, useEffect } from 'react';
import { LessonBarSlot } from '../modules/LessonBarSlot';
import { InPlaceProvider } from '../in-place/InPlaceProvider';
import { Outlet, useLocation } from 'react-router';
import Box from '@mui/material/Box';
import { Loading } from '../common/Loading';
import { PageErrorBoundary } from '../common/PageErrorBoundary';
import { ErrorCatcher } from '../common/ErrorCatcher';
import { PartErrorBoundary } from '../common/PartErrorBoundary';
import { DreamCoachLauncher } from '../ai/DreamCoachLauncher';
import { TwoFactorRequirementGate } from '../security/TwoFactorRequirementGate';
import { BehaviourGate } from '../security/BehaviourGate';
import { BottomNav } from './BottomNav';
import { GlobalShortcuts } from './GlobalShortcuts';
import { Header } from './Header';
import { ReleaseWatcher } from './ReleaseWatcher';
import { Sidebar } from './Sidebar';
import { SidebarStateProvider } from './sidebar-context';
import { CommandPaletteProvider } from './command-palette-context';
import { BannerProvider } from '../../context/BannerContext';
import { SystemBanner } from './SystemBanner';
import { useToast } from '../../context/ToastContext';
import { NextActionPromptProvider } from '../../context/NextActionPromptContext';
import { useOfflineBanner } from '../../hooks/useOfflineBanner';
import { useReachBanner } from '../../hooks/useReachBanner';
import { SaveNews } from './SaveNews';
import { useNavAttentionLoader } from '../../hooks/useNavAttention';
import { useFirstZone } from '../../hooks/usePersonZone';
import { useAuth } from '../../context/AuthContext';
import { BiometricSignInOffer } from '../security/BiometricSignInOffer';
import { ResumeDreamOffer } from '../move/ResumeDreamOffer';
import { useInterfaceStyle } from '../../hooks/useInterfaceStyle';
import './AppLayout.css';

// BRD V146: the landscapes are loaded only by people who use Serenity.
const SerenityBackdrop = lazy(() => import('../serenity/SerenityBackdrop').then((module) => ({ default: module.SerenityBackdrop })));

/** The scene behind every page; if it fails, the page is as it was without it. */
function Backdrop() {
  const { style } = useInterfaceStyle();
  if (style !== 'serenity') return null;
  return <ErrorCatcher place="part-draw" fallback={() => null}><Suspense fallback={null}><SerenityBackdrop /></Suspense></ErrorCatcher>;
}

/** BRD 41 §5.3: watches for system-level conditions that need a banner. */
function SystemBannerWatchers() {
  useReachBanner();
  useOfflineBanner();
  return null;
}

/** V77 (FR-77-15): one loader for the sidebar's signals, shared by the sidebar, rail and bottom bar. */
function NavAttentionLoader() {
  const { token } = useAuth();
  useNavAttentionLoader(token);
  return null;
}

export function AppLayout() {
  const { restoring, token } = useAuth();
  // V111 (FR-111-02): the first zone comes from the browser, before the first page asks for a day.
  const savingZone = useFirstZone(token, restoring);
  const { pageChanged } = useToast();
  const { pathname } = useLocation();
  // V100 (D-100-5): Undo belongs to the page it was pressed on.
  useEffect(pageChanged, [pageChanged, pathname]);
  return (
    <BannerProvider>
    <NextActionPromptProvider>
    <InPlaceProvider>
    <SidebarStateProvider>
      {/* FR-48.3: above both the shortcut listener and the sidebar, because in
          the Modern style each of them can open the palette. */}
      <CommandPaletteProvider>
        <Backdrop />
        <GlobalShortcuts />
        <SystemBannerWatchers />
        {/* V118: a save that takes long, or that was done before. */}
        <SaveNews />
        <NavAttentionLoader />
        {/* V100 (FR-100-08): loads a new release at a change of page. */}
        <ReleaseWatcher />
        {/* V91 (FR-91-24): the one-time offer after a password sign-in. */}
        <BiometricSignInOffer />
        {/* V112 (FR-112-33): the offer to move dates after a pause. */}
        <ResumeDreamOffer />
        <Box sx={{ display: 'flex', minHeight: '100vh' }}>
          <Sidebar />
          <Box sx={{ flexGrow: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
            <SystemBanner />
            <Header />
            <Box component="main" className="page-shell" sx={{ flexGrow: 1 }}>
              {/* V100 (BR-100-1): the menu and top bar stay while a page loads, and when it fails. */}
              {/* V107 (FR-107-32): a lesson being done on this page. */}
              <LessonBarSlot />
              <PageErrorBoundary>
                {/* V100 (FR-100-17): no page before the session is renewed; its questions would be refused. */}
                {restoring || savingZone ? <Loading /> : <Suspense fallback={<Loading />}><Outlet /></Suspense>}
              </PageErrorBoundary>
            </Box>
          </Box>
        </Box>
        <BottomNav />
        {/* V21 (D-21-2): admins and coaches without two-step sign-in. */}
        <TwoFactorRequirementGate />
        {/* V92 (AN-F05): the behaviour check, for people who agreed. */}
        <BehaviourGate />
        {/* V9 (AI-FR-01): the assistant on every screen. */}
        <PartErrorBoundary><DreamCoachLauncher /></PartErrorBoundary>
      </CommandPaletteProvider>
    </SidebarStateProvider>
    </InPlaceProvider>
    </NextActionPromptProvider>
    </BannerProvider>
  );
}
