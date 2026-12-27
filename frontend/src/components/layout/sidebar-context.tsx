import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';
import { useSidebarVisibility } from '../../hooks/useSidebarVisibility';

type SidebarContextValue = {
  /** Whether the desktop sidebar is at full width (icon-only rail when false). Kept on the account. */
  open: boolean;
  /** Whether the mobile overlay drawer is open. */
  mobileOpen: boolean;
  isMobile: boolean;
  /** The header button: full width or icons on a computer, or opens or closes the mobile drawer. */
  toggle: () => void;
  closeMobile: () => void;
  /** V117 (FR-117-10): Customise sidebar is open. The menu, the account menu and Search open it. */
  customising: boolean;
  setCustomising: (open: boolean) => void;
};

const SidebarContext = createContext<SidebarContextValue | null>(null);

// V77 (FR-77-26) kept the choice on the device; V126.1 keeps it on the account and only reads this as a fallback.
const COLLAPSED_KEY = 'vms.sidebar.collapsed';

function readStoredOpen(): boolean | null {
  try {
    const raw = localStorage.getItem(COLLAPSED_KEY);
    return raw === null ? null : raw !== 'true';
  } catch {
    return null;
  }
}

export function SidebarStateProvider({ children }: { children: ReactNode }) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  // Small laptops (13-14 inch screens are often 1280-1366px wide) start with
  // the icon-only rail so the page keeps its room. Once the person collapses or
  // expands it, their choice wins (V126.1: kept on their account).
  const isNarrowDesktop = useMediaQuery('(max-width: 1279.95px)');
  const [deviceOpen] = useState<boolean | null>(readStoredOpen);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [customising, setCustomising] = useState(false);
  const { hidden, setHidden } = useSidebarVisibility();
  const open = hidden === undefined ? deviceOpen ?? !isNarrowDesktop : !hidden;

  const value = useMemo<SidebarContextValue>(() => ({
    open,
    mobileOpen,
    isMobile,
    toggle: () => {
      // V126 (FR-126-18): a phone opens and closes its drawer, and saves nothing.
      if (isMobile) {
        setMobileOpen((current) => !current);
      } else {
        setHidden(open);
      }
    },
    closeMobile: () => setMobileOpen(false),
    customising,
    setCustomising,
  }), [open, setHidden, mobileOpen, isMobile, customising]);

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
