import { useId, useState, type ReactNode } from 'react';
import Box from '@mui/material/Box';
import { ChevronRight } from 'lucide-react';
import { ICON_SIZE } from '../../design/sizes';
import { useIsPhone } from '../../hooks/useScreenSize';

type MobileCollapseProps = {
  /** The button text on phones, e.g. "Show the progress trend", or a card's name. */
  label: string;
  /** V89 (FR-89-13): the card's one-line answer, shown after its name. */
  summary?: string;
  /** V89 (FR-89-14): remembers under this name that the card is open, for this visit. */
  name?: string;
  children: ReactNode;
};

const STORE_KEY = 'vms.v89.openCards';

function openCards(): string[] {
  try {
    const stored: unknown = JSON.parse(sessionStorage.getItem(STORE_KEY) ?? '[]');
    return Array.isArray(stored) ? stored.filter((item): item is string => typeof item === 'string') : [];
  } catch {
    return [];
  }
}

function rememberCard(name: string, open: boolean) {
  try {
    const others = openCards().filter((item) => item !== name);
    sessionStorage.setItem(STORE_KEY, JSON.stringify(open ? [...others, name] : others));
  } catch {
    // Storage unavailable: the card still opens, it is just not remembered.
  }
}

/**
 * BRD 25 §10 — on phones, secondary insight cards sit behind one tap so the
 * screen stays in decision order; from 600px up the children render as they
 * are and this component adds nothing.
 */
export function MobileCollapse({ label, summary, name, children }: Readonly<MobileCollapseProps>) {
  const phone = useIsPhone();
  const [open, setOpen] = useState(() => (name ? openCards().includes(name) : false));
  const regionId = useId();
  if (!phone) {
    return <>{children}</>;
  }
  function toggle() {
    if (name) rememberCard(name, !open);
    setOpen(!open);
  }
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 1.5, minWidth: 0 }}>
      <Box
        component="button"
        type="button"
        aria-expanded={open}
        aria-controls={regionId}
        onClick={toggle}
        sx={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, width: '100%', minHeight: 48, px: 2, py: 1,
          border: 'var(--style-card-border)', borderRadius: 'var(--style-radius-card)', bgcolor: 'var(--style-card-bg)', color: 'var(--text-primary)',
          font: 'inherit', fontWeight: 600, textAlign: 'left', cursor: 'pointer',
          '&:active': { transform: 'scale(var(--style-press-scale))' },
          transition: 'transform var(--motion-fast) var(--motion-ease)',
          '& svg': { flex: 'none', transition: 'transform var(--motion-base) var(--motion-ease)', transform: open ? 'rotate(90deg)' : 'none' },
        }}
      >
        <Box component="span" sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
          {summary ? (
            <>{label}: <Box component="span" sx={{ fontWeight: 400, fontSize: 'var(--font-body-sm)', color: 'var(--text-secondary)' }}>{summary}</Box></>
          ) : label}
        </Box>
        <ChevronRight size={ICON_SIZE.nav} aria-hidden="true" />
      </Box>
      <Box id={regionId} hidden={!open}>{open && children}</Box>
    </Box>
  );
}
