import type { ReactNode } from 'react';
import { CheckCircle2, Lightbulb } from 'lucide-react';
import Checkbox from '@mui/material/Checkbox';
import FormControl from '@mui/material/FormControl';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import { useThemeSettings } from '../../../context/ThemeModeContext';
import { tr } from '../../../i18n/translate';
import { statusColor, type StatusToken } from '../../../theme';
import { progressToneLegend } from '../../../utils/progressTone';
import { StatusBadge } from '../../common/StatusBadge';
import { tintColors } from '../../common/TintedChip';
import type { Attention } from './treeModel';
import type { RowFeedback } from './useTreeMutations';
import { ICON_SIZE } from '../../../design/sizes';

export const WORK_STATUSES = [
  { value: 'NOT_STARTED', label: tr('Not Started') },
  { value: 'IN_PROGRESS', label: tr('In Progress') },
  { value: 'WAITING', label: tr('Waiting') },
  { value: 'BLOCKED', label: tr('Blocked') },
  { value: 'COMPLETED', label: tr('Completed') },
  { value: 'PAUSED', label: tr('Paused') },
];

export const DREAM_STATUSES = [
  { value: 'IDEA', label: tr('Idea') },
  { value: 'ACTIVE', label: tr('Active') },
  { value: 'PAUSED', label: tr('Paused') },
  { value: 'COMPLETED', label: tr('Completed') },
];

/**
 * The row's quick status. Its colours are the status badge's, so a Blocked
 * dropdown looks like a Blocked badge; an archived row shows the badge only.
 */
export function RowStatus({ value, dreamRow, title, archived, onChange }: {
  value: string;
  dreamRow: boolean;
  title: string;
  archived: boolean;
  onChange: (status: string) => void;
}) {
  const { settings, resolvedMode } = useThemeSettings();
  if (archived) {
    return <span className="map-status map-status--badge"><StatusBadge status={value} /></span>;
  }
  const hue = (status: string) => statusColor(status as StatusToken, resolvedMode, settings.highContrast);
  const tint = tintColors(hue(value));
  return (
    <FormControl size="small" className="map-status">
      <Select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        SelectDisplayProps={{ 'aria-label': tr('Status of {title}', { title }) }}
        sx={{
          bgcolor: tint.background,
          color: tint.text,
          fontWeight: 600,
          '& .MuiOutlinedInput-notchedOutline': { borderColor: tint.border },
          '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: tint.text },
          '& .MuiSelect-icon': { color: tint.text },
        }}
      >
        {(dreamRow ? DREAM_STATUSES : WORK_STATUSES).map((option) => (
          <MenuItem value={option.value} key={option.value}>
            <span className="status-dot" style={{ backgroundColor: hue(option.value) }} aria-hidden="true" />
            {option.label}
          </MenuItem>
        ))}
      </Select>
    </FormControl>
  );
}

/** V29 AR-FR-07, FR-47-08: the row's tick box, shown in Select mode or on hover and focus. */
export function SelectBox({ title, checked, onChange }: { title: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <Checkbox
      size="small"
      className="map-select"
      checked={checked}
      onClick={(event) => event.stopPropagation()}
      onKeyDown={(event) => event.stopPropagation()}
      onChange={(event) => onChange(event.target.checked)}
      slotProps={{ input: { 'aria-label': tr('Select {title}', { title }) } }}
      sx={{ p: 0.5 }}
    />
  );
}

/**
 * FR-47-06: "Late" and "Blocked" as words (never colour only) on the row
 * itself, and how many late or blocked tasks sit under a goal or step.
 */
export function AttentionMarkers({ late, blocked, below }: { late: boolean; blocked: boolean; below?: Attention }) {
  const chips: ReactNode[] = [];
  if (late) chips.push(<span key="late" className="map-marker map-marker--late">{tr('Late')}</span>);
  if (blocked) chips.push(<span key="blocked" className="map-marker map-marker--blocked">{tr('Blocked')}</span>);
  if (below && below.late > 0) {
    chips.push(<span key="below-late" className="map-marker map-marker--soft">{tr('{count} late', { count: below.late })}</span>);
  }
  if (below && below.blocked > 0) {
    chips.push(<span key="below-blocked" className="map-marker map-marker--soft">{tr('{count} blocked', { count: below.blocked })}</span>);
  }
  return chips.length > 0 ? <span className="map-markers">{chips}</span> : null;
}

/** FR-47-13: "Saved" for a moment, or what went wrong and Try again, on the row. */
export function RowFeedbackLine({ feedback, onDismiss }: { feedback?: RowFeedback; onDismiss: () => void }) {
  if (!feedback) return null;
  if (feedback.kind === 'saved') {
    return (
      <span className="map-saved" aria-hidden="true">
        <CheckCircle2 size={ICON_SIZE.inline} /> {tr('Saved')}
      </span>
    );
  }
  return (
    <p className="map-row-error" role="alert">
      <span>{feedback.message}</span>
      {feedback.retry && (
        <button type="button" className="map-link-button" onClick={() => { onDismiss(); feedback.retry?.(); }}>
          {tr('Try again')}
        </button>
      )}
      <button type="button" className="map-link-button" onClick={onDismiss}>{tr('Dismiss')}</button>
    </p>
  );
}

/** FR-47-03: the part of a title that Find matched, marked. */
export function Highlight({ text, find }: { text: string; find: string }) {
  const query = find.trim().toLowerCase();
  const at = query ? text.toLowerCase().indexOf(query) : -1;
  if (at === -1) return <>{text}</>;
  return (
    <>
      {text.slice(0, at)}
      <mark className="map-find-mark">{text.slice(at, at + query.length)}</mark>
      {text.slice(at + query.length)}
    </>
  );
}

/**
 * Guided-flow coaching on an empty branch, naming the next method step.
 * `emphasis` is the call to act for a complex step with no tasks (BR-7).
 * FR-47-09: the add link sits inside it.
 */
export function MapNudge({ children, emphasis = false, action }: { children: ReactNode; emphasis?: boolean; action?: ReactNode }) {
  return (
    <div className={`map-nudge${emphasis ? ' map-nudge--strong' : ''}`}>
      <Lightbulb size={ICON_SIZE.inline} aria-hidden="true" />
      <span>{children}</span>
      {action}
    </div>
  );
}

/** What the progress colours mean. The colour always sits next to its number. */
export function ProgressLegend() {
  return (
    <ul className="progress-legend" aria-label={tr('Progress colours')}>
      {progressToneLegend().map((item) => (
        <li key={item.tone}>
          <span className={`progress-legend-dot progress-dot--${item.tone}`} aria-hidden="true" />
          {item.label} <span className="progress-legend-range">{item.range}</span>
        </li>
      ))}
    </ul>
  );
}

/** V29 AR-FR-09: why an archived row was archived, when "Show archived" is on. */
export function ArchivedReason({ archived, reason }: { archived: boolean; reason?: string | null }) {
  return archived && reason ? <p className="map-meta map-archive-reason">{tr('Archived: {reason}', { reason })}</p> : null;
}

/** FR-47-05: the plan in one line on the dream row; each part turns its quick filter on. */
export function DreamSummary({ counts, hasTasks, onShow }: {
  counts: Attention;
  hasTasks: boolean;
  onShow: (filter: 'attention' | 'week') => void;
}) {
  const parts: { label: string; filter: 'attention' | 'week' }[] = [];
  if (counts.late > 0) parts.push({ label: tr('{count} late', { count: counts.late }), filter: 'attention' });
  if (counts.blocked > 0) parts.push({ label: tr('{count} blocked', { count: counts.blocked }), filter: 'attention' });
  if (counts.week > 0) parts.push({ label: tr('{count} due this week', { count: counts.week }), filter: 'week' });
  if (parts.length === 0) {
    return hasTasks ? <p className="map-summary">{tr('All on track')}</p> : null;
  }
  return (
    <p className="map-summary">
      {parts.map((part, position) => (
        <span key={part.label}>
          {position > 0 && <span aria-hidden="true"> · </span>}
          <button type="button" className="map-link-button" onClick={() => onShow(part.filter)}
            aria-label={tr('{label}: show them', { label: part.label })}>
            {part.label}
          </button>
        </span>
      ))}
    </p>
  );
}

/** The row's title: double-click (or Enter on the row) renames it in place. */
export function RowTitle({ title, find, archived, editing, value, onStart, onChange, onSave, onCancel, onOpen }: {
  title: string;
  find: string;
  archived: boolean;
  editing: boolean;
  value: string;
  onStart: () => void;
  onChange: (value: string) => void;
  onSave: () => void;
  onCancel: () => void;
  /** V85 (FR-85-16): set on a phone, where a tap on the title opens the record. */
  onOpen?: () => void;
}) {
  if (onOpen && !editing) {
    return (
      <button type="button" className={`map-title map-title-open${archived ? ' map-title--archived' : ''}`} onClick={onOpen}>
        <Highlight text={title} find={find} />
      </button>
    );
  }
  if (archived) return <span className="map-title map-title--archived"><Highlight text={title} find={find} /></span>;
  if (!editing) {
    return <span className="map-title" onDoubleClick={onStart}><Highlight text={title} find={find} /></span>;
  }
  return (
    <input
      className="map-title-edit"
      value={value}
      // Focus moves here because the person asked to rename this row.
      ref={(element) => element?.focus()}
      aria-label={tr('Rename')}
      onChange={(event) => onChange(event.target.value)}
      onBlur={onSave}
      onKeyDown={(event) => {
        if (event.key === 'Enter') {
          event.preventDefault();
          onSave();
        }
        if (event.key === 'Escape') onCancel();
      }}
    />
  );
}
