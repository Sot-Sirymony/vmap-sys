import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';
import { useSidebarVisibility } from '../../hooks/useSidebarVisibility';

type SidebarContextValue = {
  /** Whether the desktop sidebar is at full width (icon-only rail when false). Kept on this device. */
  open: boolean;
  /** V126: whether the person hid the desktop sidebar. Kept on their account. */
  hidden: boolean;
  /** Whether the mobile overlay drawer is open. */
  mobileOpen: boolean;
  isMobile: boolean;
  /** The header button: shows or hides the desktop sidebar, or opens or closes the mobile drawer. */
  toggle: () => void;
  /** V126 (FR-126-06): switches the desktop sidebar between full width and the icon rail. */
  toggleRail: () => void;
  closeMobile: () => void;
};

const SidebarContext = createContext<SidebarContextValue | null>(null);

// V77 (FR-77-26): the rail's open or closed state is remembered on this device.
const COLLAPSED_KEY = 'vms.sidebar.collapsed';

function readStoredOpen(): boolean | null {
  try {
    const raw = localStorage.getItem(COLLAPSED_KEY);
    return raw === null ? null : raw !== 'true';
  } catch {
    return null;
  }
}

function storeOpen(open: boolean) {
  try {
    localStorage.setItem(COLLAPSED_KEY, String(!open));
  } catch {
    // Without storage the choice lasts for this visit.
  }
}

export function SidebarStateProvider({ children }: { children: ReactNode }) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  // Small laptops (13-14 inch screens are often 1280-1366px wide) start with
  // the icon-only rail so the page keeps its room. Once the person opens or
  // closes the rail, their choice wins, and V77 remembers it on this device.
  const isNarrowDesktop = useMediaQuery('(max-width: 1279.95px)');
  const [userOpen, setUserOpen] = useState<boolean | null>(readStoredOpen);
  const open = userOpen ?? !isNarrowDesktop;
  const [mobileOpen, setMobileOpen] = useState(false);
  const { hidden, setHidden } = useSidebarVisibility();

  const value = useMemo<SidebarContextValue>(() => ({
    open,
    hidden,
    mobileOpen,
    isMobile,
    toggle: () => {
      // V126 (FR-126-18): a phone opens and closes its drawer, and saves nothing.
      if (isMobile) {
        setMobileOpen((current) => !current);
      } else {
        setHidden(!hidden);
      }
    },
    toggleRail: () => {
      setUserOpen(!open);
      storeOpen(!open);
    },
    closeMobile: () => setMobileOpen(false),
  }), [open, hidden, setHidden, mobileOpen, isMobile]);

  return <SidebarContext.Provider value={value}>{children}</SidebarContext.Provider>;
}

/** For parts that also work outside the app's frame, where there is no sidebar to act on. */
export function useOptionalSidebarState() {
  return useContext(SidebarContext);
}

export function useSidebarState() {
  const context = useContext(SidebarContext);
  if (!context) {
    throw new Error('useSidebarState must be used within a SidebarStateProvider');
  }
  return context;
}
