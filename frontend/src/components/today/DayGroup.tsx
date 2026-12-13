import { useId, useState, type ReactNode } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';

/**
 * V52 (FR-52-04, NFR-52-03): one headed region of Your day (Late, Due today,
 * Done today). An empty group is not shown. Done today starts folded.
 */
export function DayGroup({ id, title, count, collapsible = false, children }: Readonly<{
  id: string; title: string; count: number; collapsible?: boolean; children: ReactNode;
}>) {
  const headingId = useId();
  const [open, setOpen] = useState(!collapsible);
  if (count === 0) return null;
  const label = `${title} (${count})`;
  return (
    <Box component="section" id={id} aria-labelledby={headingId} sx={{ scrollMarginTop: 72, mt: 1.5 }}>
      <Typography id={headingId} variant="subtitle2" component="h3" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
        {collapsible ? (
          <Box component="button" type="button" onClick={() => setOpen((value) => !value)} aria-expanded={open}
            sx={{ all: 'unset', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 0.5, minHeight: 44,
              '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main' } }}>
            {open ? <ChevronDown size={16} aria-hidden /> : <ChevronRight size={16} aria-hidden />}
            {label}
          </Box>
        ) : label}
      </Typography>
      {open && <Box component="ul" sx={{ m: 0, p: 0 }}>{children}</Box>}
    </Box>
  );
}
