import { useState, type ReactNode } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, MoveHorizontal, TriangleAlert, X } from 'lucide-react';
import IconButton from '@mui/material/IconButton';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import { useI18n } from '../../../i18n/I18nContext';
import type { TimelineFold } from '../../../utils/timeline';
import { FOLD_LABELS } from '../tree/TreeToolbar';
import { ZOOMS, ZOOM_LABELS, type TimelineZoom } from './timelineScale';
import { ICON_SIZE } from '../../../design/sizes';

type Props = {
  /** The calendar is showing; the Table keeps only what works on it. */
  calendar: boolean;
  zoom: TimelineZoom;
  onZoom: (zoom: TimelineZoom) => void;
  onStep: (direction: -1 | 1) => void;
  onToday: () => void;
  /** "Dec 23, 2026 – Jan 5, 2027"; empty until the calendar has a width. */
  daysInView: string;
  asTable: boolean;
  onAsTableChange: (asTable: boolean) => void;
  /** Move dates is offered (a computer, with somewhere to save). */
  canMoveDates: boolean;
  moveDates: boolean;
  onToggleMoveDates: () => void;
  onFold: (fold: TimelineFold) => void;
  problemCount: number;
  problemsOpen: boolean;
  onToggleProblems: () => void;
};

/** FR-49-08: opens the list of dates that do not fit. */
export function DateProblemsButton({ count, open, onToggle }: Readonly<{ count: number; open: boolean; onToggle: () => void }>) {
  const { t } = useI18n();
  if (count === 0) return null;
  return (
    <button type="button" className={`map-tool${open ? ' map-tool--on' : ''}`} aria-expanded={open} aria-controls="vm-date-problems" onClick={onToggle}>
      <TriangleAlert size={ICON_SIZE.control} aria-hidden="true" /> {t('Date problems ({count})', { count })}
    </button>
  );
}

/**
 * V124 (FR-124-08): the one row of calendar tools at the top of the calendar:
 * where it stands, how much it shows, Calendar or Table, Date problems, Move
 * dates and Fold.
 */
export function TimelineToolbar({
  calendar, zoom, onZoom, onStep, onToday, daysInView, asTable, onAsTableChange, canMoveDates, moveDates, onToggleMoveDates, onFold,
  problemCount, problemsOpen, onToggleProblems,
}: Readonly<Props>) {
  const { t } = useI18n();
  const [zoomMenu, setZoomMenu] = useState<HTMLElement | null>(null);
  const [foldMenu, setFoldMenu] = useState<HTMLElement | null>(null);

  return (
    <div className="map-toolbar vm-timeline__toolbar vm-calendar-tools" role="toolbar" aria-label={t('Timeline tools')}>
      {calendar && (
        <>
          <span className="vm-timeline__nav">
            <IconButton size="small" aria-label={t('Previous period')} title={t('Previous period')} onClick={() => onStep(-1)}>
              <ChevronLeft size={ICON_SIZE.control} aria-hidden="true" />
            </IconButton>
            <button type="button" className="map-tool" onClick={onToday}>{t('Today')}</button>
            <IconButton size="small" aria-label={t('Next period')} title={t('Next period')} onClick={() => onStep(1)}>
              <ChevronRight size={ICON_SIZE.control} aria-hidden="true" />
            </IconButton>
          </span>
          <span className="vm-days-in-view">{daysInView}</span>
          <ToolButton label={t('Zoom: {zoom}', { zoom: t(ZOOM_LABELS[zoom]) })} icon={<ChevronDown size={ICON_SIZE.control} />} onClick={setZoomMenu} />
          <Menu anchorEl={zoomMenu} open={Boolean(zoomMenu)} onClose={() => setZoomMenu(null)}>
            {ZOOMS.map((option) => (
              <MenuItem key={option} role="menuitemradio" aria-checked={option === zoom} selected={option === zoom}
                onClick={() => { setZoomMenu(null); onZoom(option); }}>
                {t(ZOOM_LABELS[option])}
              </MenuItem>
            ))}
          </Menu>
        </>
      )}
      <ToggleButtonGroup size="small" exclusive value={asTable ? 'table' : 'calendar'} aria-label={t('Show as')}
        onChange={(_, next: 'calendar' | 'table' | null) => { if (next) onAsTableChange(next === 'table'); }}>
        <ToggleButton value="calendar">{t('Calendar')}</ToggleButton>
        <ToggleButton value="table">{t('Table')}</ToggleButton>
      </ToggleButtonGroup>
      <DateProblemsButton count={problemCount} open={problemsOpen} onToggle={onToggleProblems} />
      {calendar && canMoveDates && (
        <button type="button" className={`map-tool${moveDates ? ' map-tool--on' : ''}`} aria-pressed={moveDates} onClick={onToggleMoveDates}>
          <MoveHorizontal size={ICON_SIZE.control} aria-hidden="true" /> {t('Move dates')}
        </button>
      )}
      {calendar && (
        <>
          <ToolButton label={t('Fold')} icon={<ChevronDown size={ICON_SIZE.control} />} onClick={setFoldMenu} />
          <Menu anchorEl={foldMenu} open={Boolean(foldMenu)} onClose={() => setFoldMenu(null)}>
            {(Object.keys(FOLD_LABELS) as TimelineFold[]).map((choice) => (
              <MenuItem key={choice} onClick={() => { setFoldMenu(null); onFold(choice); }}>{t(FOLD_LABELS[choice])}</MenuItem>
            ))}
          </Menu>
        </>
      )}
    </div>
  );
}

function ToolButton({ label, icon, onClick }: Readonly<{ label: string; icon: ReactNode; onClick: (anchor: HTMLElement) => void }>) {
  return (
    <button type="button" className="map-tool" aria-haspopup="menu" onClick={(event) => onClick(event.currentTarget)}>
      {label} {icon}
    </button>
  );
}

/**
 * FR-49-09: while Move dates is on, one line says how it works, with Done.
 * The status role announces the change of mode.
 */
export function MoveDatesBar({ onDone }: { onDone: () => void }) {
  const { t } = useI18n();
  return (
    <div className="vm-move-bar" role="status">
      <MoveHorizontal size={ICON_SIZE.control} aria-hidden="true" />
      <span>{t('Moving dates: drag a bar to move it, or its end to change the date. Shift + ← → moves a focused bar a day; Enter saves; Esc cancels.')}</span>
      <button type="button" className="map-tool" onClick={onDone}>{t('Done')}</button>
    </div>
  );
}

const KEYS: [string, string][] = [
  ['T', 'Go to today'],
  ['+ / -', 'Zoom in or out'],
  ['M', 'Move dates on or off'],
  ['F', 'Go to the quick filters'],
  ['/', 'Find in plan'],
  ['↑ ↓', 'Move between bars'],
  ['→ ←', 'Open or close a row'],
  ['Page Up / Page Down', 'Move the calendar'],
  ['Shift + ← →', 'Move a bar a day (Move dates on)'],
];

/** FR-49-16: the Timeline's keys, opened from View → Keys. */
export function TimelineKeys({ onClose }: { onClose: () => void }) {
  const { t } = useI18n();
  return (
    <section className="map-help" aria-label={t('Timeline keys')}>
      <div className="map-help-head">
        <h3>{t('Keys')}</h3>
        <IconButton size="small" aria-label={t('Close keys')} onClick={onClose}><X size={ICON_SIZE.control} /></IconButton>
      </div>
      <dl className="map-help-keys">
        {KEYS.map(([key, meaning]) => (
          <div key={key}>
            <dt><kbd>{key}</kbd></dt>
            <dd>{t(meaning)}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
