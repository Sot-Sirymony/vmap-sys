import { useDeferredValue, useId, useState, type ReactNode } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { ICON_SIZE } from '../../design/sizes';
import { saveFold, savedFolds } from './todayModel';

/** More rows than fit on a screen below the top of Today. */
const ROWS_AT_FIRST = 10;

/**
 * The rows of a group. A long list shows its first rows with the page and the
 * others right after, so a day with many late items opens as fast as another.
 */
function Rows({ atOnce, children }: Readonly<{ atOnce: boolean; children: ReactNode }>) {
  const whole = useDeferredValue(true, atOnce);
  return whole || !Array.isArray(children) ? children : children.slice(0, ROWS_AT_FIRST);
}

/**
 * V52 (FR-52-04, NFR-52-03): one headed region of Your day. An empty group is
 * not shown. Focus adds its own line and Change button in `extra`.
 *
 * BRD 131 (FR-131-16, D-131-7): every group folds, and the choice is kept on
 * this device for the day. Done today, In progress and Coming up start closed
 * (`startsClosed`); the others start open. A fold never changes a count.
 */
export function DayGroup({ id, date, title, count, icon, startsClosed = false, forceOpen = false, label, extra, children }: Readonly<{
  id: string; date: string; title: string; count: number;
  icon?: ReactNode;
  startsClosed?: boolean;
  /** An indicator's filter, or the row just added, shows the group whatever its fold. */
  forceOpen?: boolean;
  /** V55: the heading text instead of "{title} ({count})". */
  label?: string;
  /** V55: shown beside the heading, e.g. Focus's "1 of 3 done" and Change. */
  extra?: ReactNode;
  children: ReactNode;
}>) {
  const headingId = useId();
  const [open, setOpen] = useState(() => savedFolds(date)[id] ?? !startsClosed);
  if (count === 0 && !extra) return null;
  const shown = open || forceOpen;
  const Chevron = shown ? ChevronDown : ChevronRight;
  const toggle = () => {
    setOpen(!shown);
    saveFold(date, id, !shown);
  };
  return (
    <Box component="section" id={id} className="today-group" aria-labelledby={headingId} sx={{ scrollMarginTop: 72 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
        <Typography id={headingId} variant="subtitle2" component="h3" sx={{ flex: extra ? '0 1 auto' : '1 1 auto' }}>
          <button type="button" className="today-group__toggle" onClick={toggle} aria-expanded={shown}>
            {icon && <span className="today-group__icon" aria-hidden="true">{icon}</span>}
            {label ?? (
              <>
                {title}
                {' '}
                <span className="sr-only">{`(${count})`}</span>
                <span className="today-group__count" aria-hidden="true">{count}</span>
              </>
            )}
            <Chevron className="today-group__chevron" size={ICON_SIZE.control} aria-hidden />
          </button>
        </Typography>
        {extra}
      </Box>
      {shown && <Box component="ul" sx={{ m: 0, p: 0 }}><Rows atOnce={forceOpen}>{children}</Rows></Box>}
    </Box>
  );
}
