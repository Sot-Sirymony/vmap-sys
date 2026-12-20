import { useMemo, useState, type ReactNode } from 'react';
import { Ban } from 'lucide-react';
import Box from '@mui/material/Box';
import Link from '@mui/material/Link';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import { Button } from '../common/Button';
import { useI18n } from '../../i18n/I18nContext';
import type { TimelineKind, TimelineMarker, TimelineRow, UndatedRow } from '../../utils/timeline';
import { weekEndDay } from './timeline/timelineScale';
import { KIND_LABEL, shortDay } from './timeline/timelineText';
import { ICON_SIZE } from '../../design/sizes';

/** What both views need from the timeline that hosts them. */
type SharedProps = {
  rows: TimelineRow[];
  kindLabel: (kind: TimelineKind) => string;
  statusLabel: (row: TimelineRow) => string;
  formatDay: (day: number) => string;
  onOpen: (row: TimelineRow) => void;
  /** Optional per-row actions (add, edit, archive, restore). */
  renderActions?: (row: TimelineRow) => ReactNode;
};

/**
 * TL-FR-47: the same rows as a plain table, for screen readers and for
 * copying. Every row is listed whether or not its branch is folded.
 */
export function TimelineTable({ rows, kindLabel, statusLabel, formatDay, onOpen, renderActions, caption }: SharedProps & { caption: string }) {
  const { t } = useI18n();
  const workedOut = (why: unknown) => (why ? ` (${t('worked out')})` : '');
  return (
    <TableContainer sx={{ border: 1, borderColor: 'divider', borderRadius: 'var(--style-radius-control)', maxHeight: '70vh' }}>
      <Table size="small" stickyHeader>
        <caption style={{ captionSide: 'top', textAlign: 'left', padding: '8px 12px' }}>{caption}</caption>
        <TableHead>
          <TableRow>
            <TableCell>{t('Level')}</TableCell>
            <TableCell>{t('Code')}</TableCell>
            <TableCell>{t('Title')}</TableCell>
            <TableCell>{t('Start')}</TableCell>
            <TableCell>{t('End')}</TableCell>
            <TableCell>{t('Status')}</TableCell>
            <TableCell align="right">{t('Progress')}</TableCell>
            <TableCell>{t('Owner')}</TableCell>
            {renderActions && <TableCell aria-label={t('Actions')} />}
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.key} hover>
              <TableCell>{kindLabel(row.kind)}</TableCell>
              <TableCell sx={{ whiteSpace: 'nowrap' }}>{row.code}</TableCell>
              <TableCell sx={{ pl: 2 + row.depth * 2 }}>
                <Link component="button" type="button" onClick={() => onOpen(row)} sx={{ textAlign: 'left' }}>{row.title}</Link>
                {row.archived ? ` ${t('(archived)')}` : ''}
              </TableCell>
              <TableCell sx={{ whiteSpace: 'nowrap' }}>{formatDay(row.start)}{workedOut(row.startWorkedOut)}</TableCell>
              <TableCell sx={{ whiteSpace: 'nowrap' }}>{formatDay(row.end)}{workedOut(row.endWorkedOut)}</TableCell>
              <TableCell>
                {statusLabel(row)}
                {row.overdueDays > 0 ? ` · ${t('Overdue by {days} day(s)', { days: row.overdueDays })}` : ''}
                {row.blockerReason ? ` · ${t('Blocked because')}: ${row.blockerReason}` : ''}
              </TableCell>
              <TableCell align="right">{row.progress}%</TableCell>
              <TableCell>{row.owner ?? ''}</TableCell>
              {renderActions && <TableCell padding="none">{renderActions(row)}</TableCell>}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

type AgendaGroup = 'late' | 'earlier' | 'week' | 'next' | 'later';
type AgendaEntry = { key: string; day: number; row?: TimelineRow; marker?: TimelineMarker };

const GROUP_TITLE: Record<Exclude<AgendaGroup, 'earlier'>, string> = {
  late: 'Late',
  week: 'This week',
  next: 'Next week',
  later: 'Later',
};

/**
 * V49 (FR-49-14): on a phone, the timeline as a list grouped by when things
 * are due: Late first, then This week, Next week and Later, then Undated.
 * Each row says its date in words ("Due Fri, Dec 20 · 2 days late"); a tap
 * opens the record drawer, where its dates can be changed. Past items that
 * are not late (completed, or a worked-out date) are folded behind one button.
 */
export function TimelineAgenda({
  rows, markers, markerText, today, statusLabel, onOpen, renderActions, undated = [],
}: Omit<SharedProps, 'kindLabel' | 'formatDay'> & { markers: TimelineMarker[]; markerText: (marker: TimelineMarker) => string; today: number; undated?: UndatedRow[] }) {
  const { t } = useI18n();
  const [showEarlier, setShowEarlier] = useState(false);
  const weekEnd = weekEndDay(today);

  const groups = useMemo(() => {
    const result: Record<AgendaGroup, AgendaEntry[]> = { late: [], earlier: [], week: [], next: [], later: [] };
    const place = (entry: AgendaEntry, late: boolean) => {
      if (late) result.late.push(entry);
      else if (entry.day < today) result.earlier.push(entry);
      else if (entry.day <= weekEnd) result.week.push(entry);
      else if (entry.day <= weekEnd + 7) result.next.push(entry);
      else result.later.push(entry);
    };
    for (const row of rows) place({ key: row.key, day: row.end, row }, row.overdueDays > 0);
    for (const marker of markers) place({ key: marker.key, day: marker.day, marker }, false);
    for (const list of Object.values(result)) list.sort((a, b) => a.day - b.day || a.key.localeCompare(b.key));
    return result;
  }, [rows, markers, today, weekEnd]);

  const nothing = rows.length === 0 && markers.length === 0 && undated.length === 0;
  if (nothing) {
    return <Typography variant="body2" color="text.secondary">{t('Nothing with a date yet.')}</Typography>;
  }

  const whenText = (row: TimelineRow) => {
    const date = shortDay(row.end);
    const parts = [row.kind === 'task' ? t('Due {date}', { date }) : t('Ends {date}', { date })];
    if (row.overdueDays > 0) parts.push(t('{days} day(s) late', { days: row.overdueDays }));
    return parts.join(' · ');
  };

  const entryItem = (entry: AgendaEntry) => (
    <Box component="li" key={entry.key} sx={{ display: 'flex', gap: 1.5, px: 1.5, py: 1, borderTop: 1, borderColor: 'divider', minWidth: 0 }}>
      {entry.row ? (
        <Box sx={{ minWidth: 0, display: 'grid', gap: 0.25 }}>
          <Link component="button" type="button" onClick={() => onOpen(entry.row!)} sx={{ textAlign: 'left', fontSize: 'var(--font-body-sm)', overflowWrap: 'anywhere' }}>
            {t(KIND_LABEL[entry.row.kind])} {entry.row.code} · {entry.row.title}
          </Link>
          <Typography variant="caption" sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
            <Box component="span" sx={entry.row.overdueDays > 0 ? { color: 'error.main', fontWeight: 600 } : undefined}>{whenText(entry.row)}</Box>
            <Box component="span" sx={{ color: 'text.secondary' }}>{statusLabel(entry.row)} · {entry.row.progress}%</Box>
            {entry.row.blocked && (
              <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5 }}>
                <Ban size={ICON_SIZE.inline} aria-hidden="true" />{t('Blocked')}
              </Box>
            )}
          </Typography>
        </Box>
      ) : (
        <Typography variant="body2" sx={{ overflowWrap: 'anywhere' }}>{entry.marker ? markerText(entry.marker) : ''}</Typography>
      )}
      {entry.row && renderActions && <Box sx={{ ml: 'auto', flex: 'none' }}>{renderActions(entry.row)}</Box>}
    </Box>
  );

  const section = (key: string, title: string, children: ReactNode) => (
    <Box component="section" key={key} aria-label={title} sx={{ border: 1, borderColor: 'divider', borderRadius: 'var(--style-radius-control)', overflow: 'hidden' }}>
      <Typography component="h3" variant="subtitle2" sx={{ px: 1.5, py: 1, bgcolor: 'action.hover' }}>{title}</Typography>
      <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>{children}</Box>
    </Box>
  );

  return (
    <Box sx={{ display: 'grid', gap: 2 }}>
      {(['late', 'week', 'next', 'later'] as const).map((group) => (groups[group].length > 0
        ? section(group, `${t(GROUP_TITLE[group])} (${groups[group].length})`, groups[group].map(entryItem))
        : null))}
      {undated.length > 0 && section('undated', `${t('Undated')} (${undated.length})`, undated.map((item) => (
        <Box component="li" key={item.key} sx={{ px: 1.5, py: 1, borderTop: 1, borderColor: 'divider' }}>
          <Link component="button" type="button" onClick={() => onOpen(item as unknown as TimelineRow)} sx={{ textAlign: 'left', fontSize: 'var(--font-body-sm)', overflowWrap: 'anywhere' }}>
            {t(KIND_LABEL[item.kind])} {item.code} · {item.title}
          </Link>
        </Box>
      )))}
      {groups.earlier.length > 0 && (
        <Button variant="secondary" onClick={() => setShowEarlier((value) => !value)}>
          {showEarlier ? t('Hide earlier') : t('Show earlier ({count})', { count: groups.earlier.length })}
        </Button>
      )}
      {showEarlier && groups.earlier.length > 0 && section('earlier', t('Earlier'), groups.earlier.map(entryItem))}
    </Box>
  );
}
