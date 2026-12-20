import { useId, useState, type ReactNode } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { ICON_SIZE } from '../../design/sizes';

/**
 * V52 (FR-52-04, NFR-52-03): one headed region of Your day. An empty group is
 * not shown. Done today starts folded; V55 (BR-55-08) folds In progress and
 * Coming up too, with a disclosure button that says the count ("3 in
 * progress"). Focus adds its own line and Change button in `extra`.
 */
export function DayGroup({ id, title, count, collapsible = false, label, extra, children }: Readonly<{
  id: string; title: string; count: number; collapsible?: boolean;
  /** V55: the heading text instead of "{title} ({count})". */
  label?: string;
  /** V55: shown beside the heading, e.g. Focus's "1 of 3 done" and Change. */
  extra?: ReactNode;
  children: ReactNode;
}>) {
  const headingId = useId();
  const [open, setOpen] = useState(!collapsible);
  if (count === 0 && !extra) return null;
  const text = label ?? `${title} (${count})`;
  return (
    <Box component="section" id={id} aria-labelledby={headingId} sx={{ scrollMarginTop: 72, mt: 1.5 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
        <Typography id={headingId} variant="subtitle2" component="h3" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
          {collapsible ? (
            <Box component="button" type="button" onClick={() => setOpen((value) => !value)} aria-expanded={open}
              sx={{ all: 'unset', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 0.5, minHeight: 44,
                '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main' } }}>
              {open ? <ChevronDown size={ICON_SIZE.control} aria-hidden /> : <ChevronRight size={ICON_SIZE.control} aria-hidden />}
              {text}
            </Box>
          ) : text}
        </Typography>
        {extra}
      </Box>
      {open && <Box component="ul" sx={{ m: 0, p: 0 }}>{children}</Box>}
    </Box>
  );
}
