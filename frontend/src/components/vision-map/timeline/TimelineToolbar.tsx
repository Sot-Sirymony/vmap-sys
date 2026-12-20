import { useState, type ReactNode, type RefObject } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, MoreHorizontal, MoveHorizontal, TriangleAlert, X } from 'lucide-react';
import IconButton from '@mui/material/IconButton';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Divider from '@mui/material/Divider';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import { useI18n } from '../../../i18n/I18nContext';
import type { TimelineMarkerType } from '../../../utils/timeline';
import { QUICK_LABELS } from '../tree/TreeToolbar';
import type { QuickFilter } from '../tree/treeModel';
import { MARKER_INFO } from './TimelineLegend';
import { ZOOMS, ZOOM_LABELS, type TimelineZoom } from './timelineScale';
import { ICON_SIZE } from '../../../design/sizes';

export type TimelineFold = 'expandAll' | 'collapseAll';

type Props = {
  isPhone: boolean;
  readOnly: boolean;
  zoom: TimelineZoom;
  onZoom: (zoom: TimelineZoom) => void;
  onStep: (direction: -1 | 1) => void;
  onToday: () => void;
  asTable: boolean;
  onAsTableChange: (asTable: boolean) => void;
  quick: QuickFilter[];
  onToggleQuick: (filter: QuickFilter) => void;
  quickRef: RefObject<HTMLDivElement | null>;
  /** Move dates is offered (a laptop, with somewhere to save). */
  canMoveDates: boolean;
  moveDates: boolean;
  onToggleMoveDates: () => void;
  onFold: (fold: TimelineFold) => void;
  markerTypes: TimelineMarkerType[];
  hiddenMarkers: TimelineMarkerType[];
  onToggleMarker: (type: TimelineMarkerType) => void;
  busyOn: boolean;
  onToggleBusy: () => void;
  legendOpen: boolean;
  onToggleLegend: () => void;
  printable: boolean;
  keysOpen: boolean;
  onToggleKeys: () => void;
  problemCount: number;
  problemsOpen: boolean;
  onToggleProblems: () => void;
};

/**
 * V49 (FR-49-02): one calm row. ‹ Today ›, Zoom, Calendar / Table, the quick
 * filters shared with the Tree (FR-49-04), Move dates, Fold and ⋯ View
 * options; everything used less often lives in View options. On a phone only
 * the quick filters, Date problems and View options remain.
 */
export function TimelineToolbar(props: Props) {
  const { t } = useI18n();
  const { isPhone, readOnly, zoom, onZoom, onStep, onToday, asTable, onAsTableChange, quick, onToggleQuick, quickRef, canMoveDates, moveDates,
    onToggleMoveDates, onFold, markerTypes, hiddenMarkers, onToggleMarker, busyOn, onToggleBusy, legendOpen, onToggleLegend, printable,
    keysOpen, onToggleKeys, problemCount, problemsOpen, onToggleProblems } = props;
  const [zoomMenu, setZoomMenu] = useState<HTMLElement | null>(null);
  const [foldMenu, setFoldMenu] = useState<HTMLElement | null>(null);
  const [viewMenu, setViewMenu] = useState<HTMLElement | null>(null);
  const calendar = !isPhone && !asTable;
  const closeView = (action: () => void) => () => { setViewMenu(null); action(); };

  return (
    <div className="map-toolbar vm-timeline__toolbar" role="toolbar" aria-label={t('Timeline tools')}>
      {calendar && (
        <span className="vm-timeline__nav">
          <IconButton size="small" aria-label={t('Previous period')} title={t('Previous period')} onClick={() => onStep(-1)}>
            <ChevronLeft size={ICON_SIZE.control} aria-hidden="true" />
          </IconButton>
          <button type="button" className="map-tool" onClick={onToday}>{t('Today')}</button>
          <IconButton size="small" aria-label={t('Next period')} title={t('Next period')} onClick={() => onStep(1)}>
            <ChevronRight size={ICON_SIZE.control} aria-hidden="true" />
          </IconButton>
        </span>
      )}
      {calendar && (
        <>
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
      {!isPhone && (
        <ToggleButtonGroup size="small" exclusive value={asTable ? 'table' : 'calendar'} aria-label={t('Show as')}
          onChange={(_, next: 'calendar' | 'table' | null) => { if (next) onAsTableChange(next === 'table'); }}>
          <ToggleButton value="calendar">{t('Calendar')}</ToggleButton>
          <ToggleButton value="table">{t('Table')}</ToggleButton>
        </ToggleButtonGroup>
      )}
      <div className="map-quick" role="group" aria-label={t('Quick filters')} ref={quickRef}>
        {(Object.keys(QUICK_LABELS) as QuickFilter[]).map((filter) => (
          <button key={filter} type="button" className={`map-quick-filter${quick.includes(filter) ? ' map-quick-filter--on' : ''}`}
            aria-pressed={quick.includes(filter)} onClick={() => onToggleQuick(filter)}>
            {t(QUICK_LABELS[filter])}
          </button>
        ))}
      </div>
      {problemCount > 0 && (
        <button type="button" className={`map-tool${problemsOpen ? ' map-tool--on' : ''}`} aria-expanded={problemsOpen}
          aria-controls="vm-date-problems" onClick={onToggleProblems}>
          <TriangleAlert size={ICON_SIZE.control} aria-hidden="true" /> {t('Date problems ({count})', { count: problemCount })}
        </button>
      )}
      {calendar && canMoveDates && !readOnly && (
        <button type="button" className={`map-tool${moveDates ? ' map-tool--on' : ''}`} aria-pressed={moveDates} onClick={onToggleMoveDates}>
          <MoveHorizontal size={ICON_SIZE.control} aria-hidden="true" /> {t('Move dates')}
        </button>
      )}
      {calendar && (
        <>
          <ToolButton label={t('Fold')} icon={<ChevronDown size={ICON_SIZE.control} />} onClick={setFoldMenu} />
          <Menu anchorEl={foldMenu} open={Boolean(foldMenu)} onClose={() => setFoldMenu(null)}>
            <MenuItem onClick={() => { setFoldMenu(null); onFold('expandAll'); }}>{t('Expand all')}</MenuItem>
            <MenuItem onClick={() => { setFoldMenu(null); onFold('collapseAll'); }}>{t('Collapse all')}</MenuItem>
          </Menu>
        </>
      )}
      <IconButton size="small" aria-label={t('View options')} aria-haspopup="menu" onClick={(event) => setViewMenu(event.currentTarget)}>
        <MoreHorizontal size={ICON_SIZE.nav} aria-hidden="true" />
      </IconButton>
      <Menu anchorEl={viewMenu} open={Boolean(viewMenu)} onClose={() => setViewMenu(null)}>
        {markerTypes.map((type) => (
          <MenuItem key={type} role="menuitemcheckbox" aria-checked={!hiddenMarkers.includes(type)} onClick={() => onToggleMarker(type)}>
            <span className="map-menu-check" aria-hidden="true">{hiddenMarkers.includes(type) ? '' : '✓'}</span>
            {t(MARKER_INFO[type].label)}
          </MenuItem>
        ))}
        {calendar && (
          <MenuItem role="menuitemcheckbox" aria-checked={busyOn} onClick={onToggleBusy}>
            <span className="map-menu-check" aria-hidden="true">{busyOn ? '✓' : ''}</span>
            {t('Busy band (Quarter and Year)')}
          </MenuItem>
        )}
        {(markerTypes.length > 0 || calendar) && <Divider />}
        <MenuItem onClick={closeView(onToggleLegend)}>{legendOpen ? t('Hide legend') : t('Legend')}</MenuItem>
        {calendar && <MenuItem onClick={closeView(onToggleKeys)}>{keysOpen ? t('Hide keys') : t('Keys')}</MenuItem>}
        {printable && <MenuItem onClick={closeView(() => window.print())}>{t('Print')}</MenuItem>}
      </Menu>
    </div>
  );
}

function ToolButton({ label, icon, onClick }: { label: string; icon: ReactNode; onClick: (anchor: HTMLElement) => void }) {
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
  ['↑ ↓', 'Move between bars'],
  ['→ ←', 'Open or close a row'],
  ['Page Up / Page Down', 'Move the calendar'],
  ['Shift + ← →', 'Move a bar a day (Move dates on)'],
];

/** FR-49-16: the Timeline's keys, opened from View options → Keys. */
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
