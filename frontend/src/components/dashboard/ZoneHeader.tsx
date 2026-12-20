import type { ReactNode } from 'react';
import Box from '@mui/material/Box';

type ZoneHeaderProps = {
  label: string;
  /** Optional right-aligned action, e.g. a "Customize" link. */
  action?: ReactNode;
  id?: string;
};

/**
 * BRD 25 §3 — a zone label (Today, Plan health, Insights). Zones are not boxed;
 * they start with this overline and 32px of space. Khmer is never upper-cased
 * or letter-spaced.
 */
export function ZoneHeader({ label, action, id }: ZoneHeaderProps) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 2 }}>
      <Box
        component="h2"
        id={id}
        sx={{
          m: 0,
          // V77.1 (FR-77.1-18): a sentence-case label, 13px bold, no letter-spacing.
          fontSize: 'var(--font-meta)',
          lineHeight: 1.4,
          fontWeight: 700,
          color: 'var(--text-secondary)',
        }}
      >
        {label}
      </Box>
      {action}
    </Box>
  );
}
