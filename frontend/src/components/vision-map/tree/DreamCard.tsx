import { useState, type ReactNode } from 'react';
import { ChevronDown, Plus } from 'lucide-react';
import Link from '@mui/material/Link';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import { Link as RouterLink } from 'react-router';
import { ICON_SIZE } from '../../../design/sizes';
import { tr } from '../../../i18n/translate';
import { visionAreaDotColor } from '../../../theme';
import type { Dream } from '../../../types/vision';
import { safeHttpUrl } from '../../../utils/safeUrl';
import { Button } from '../../common/Button';
import { DreamsIcon } from '../../common/concept-icons';
import { Highlight } from './TreeRowParts';
import type { PlanCounts } from './treeModel';

/** What the page of a dream gives to its card: the other dreams and the way out of this one. */
export type DreamPicker = {
  options: { id: number; label: string }[];
  onPick: (id: number) => void;
  /** V124: to the Timeline of all dreams; undefined on the Map. */
  onAll?: () => void;
  allDreams: string;
  area: string;
  onNewDream: () => void;
};

type TitleMenuProps = {
  title: string;
  archived?: boolean;
  find?: string;
  /** The dream that is shown; null on all dreams. */
  current: number | null;
  picker: Pick<DreamPicker, 'options' | 'onPick' | 'onAll'>;
};

/** FR-122-02: the title opens the list of dreams. V124 (FR-124-03): on the Timeline "All dreams" stands first in it. */
export function TitleMenu({ title, archived = false, find = '', current, picker }: Readonly<TitleMenuProps>) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const item = (key: number | 'all', label: string, on: boolean, pick: () => void) => (
    <MenuItem key={key} role="menuitemradio" aria-checked={on} selected={on}
      onClick={() => {
        setAnchor(null);
        if (!on) pick();
      }}>
      {label}
    </MenuItem>
  );
  return (
    <>
      <button type="button" className={`map-title map-title-open map-dream-title${archived ? ' map-title--archived' : ''}`}
        aria-haspopup="menu" aria-expanded={anchor !== null} aria-label={tr('{title}: choose another dream', { title })}
        onClick={(event) => setAnchor(event.currentTarget)}>
        <Highlight text={title} find={find} />
        <ChevronDown size={ICON_SIZE.nav} aria-hidden="true" />
      </button>
      <Menu anchorEl={anchor} open={anchor !== null} onClose={() => setAnchor(null)}
        slotProps={{ list: { 'aria-label': tr('Choose another dream') }, paper: { className: 'map-dream-list' } }}>
        {picker.onAll && item('all', tr('All dreams'), current === null, picker.onAll)}
        {picker.options.map((option) => item(option.id, option.label, option.id === current, () => picker.onPick(option.id)))}
      </Menu>
    </>
  );
}

export function countsText({ goals, steps, tasks, done }: PlanCounts): string {
  return [
    goals === 1 ? tr('1 goal') : tr('{count} goals', { count: goals }),
    steps === 1 ? tr('1 step') : tr('{count} steps', { count: steps }),
    tr('{done} of {total} tasks done', { done, total: tasks }),
  ].join(' · ');
}

type Props = {
  dream: Dream;
  areaName: string;
  counts: PlanCounts;
  picker?: DreamPicker;
  /** Undefined on an archived dream, which takes no new goals. */
  onAddGoal?: () => void;
  /** Opens the sheet with the rest, on a phone. */
  onOpenDetails?: () => void;
  /** The fold arrow, or the select box in Select. */
  lead: ReactNode;
  title: ReactNode;
  chips: ReactNode;
  values: ReactNode;
  status: ReactNode;
  progress: ReactNode;
  menu: ReactNode;
  /** What needs attention, blockers and the archive reason. */
  attention: ReactNode;
  /** Errors of a change on the dream. */
  notes: ReactNode;
};

/** V122 (FR-122-01 to FR-122-05): one card in place of the dream picker, the path and the dream row. */
export function DreamCard({
  dream, areaName, counts, picker, onAddGoal, onOpenDetails, lead, title, chips, values, status, progress, menu, attention, notes,
}: Readonly<Props>) {
  const image = safeHttpUrl(dream.imageUrl);
  const [imageFailed, setImageFailed] = useState(false);
  const area = <><span className="area-dot" style={{ backgroundColor: visionAreaDotColor(dream.visionAreaId) }} aria-hidden="true" /> {areaName}</>;
  return (
    <>
      <p className="map-card-path">
        {picker && (
          <>
            <Link component={RouterLink} to={picker.allDreams}>{tr('All dreams')}</Link>
            <span aria-hidden="true">/</span>
          </>
        )}
        {picker ? <Link component={RouterLink} to={picker.area} className="map-area">{area}</Link> : <span className="map-area">{area}</span>}
        <span className="map-code">{dream.code}</span>
        {onOpenDetails && <button type="button" className="map-link-button map-dream-details" onClick={onOpenDetails}>{tr('Dream details')}</button>}
      </p>
      <div className="map-card-head">
        {lead}
        <span className="map-level-icon map-level-icon--dream" aria-hidden="true">
          {image && !imageFailed
            ? <img className="map-thumb" src={image} alt="" loading="lazy" onError={() => setImageFailed(true)} />
            : <DreamsIcon size={ICON_SIZE.bar} />}
        </span>
        <div className="map-line">
          {title}
          {chips}
        </div>
        {onAddGoal && !onOpenDetails && (
          <Button startIcon={<Plus size={ICON_SIZE.control} aria-hidden="true" />} onClick={onAddGoal}>{tr('Add goal')}</Button>
        )}
        {menu}
      </div>
      <div className="map-card-values">
        {status}
        {values}
        {progress}
      </div>
      {dream.successDefinition && <p className="map-meta map-card-success">{tr('Success looks like: {text}', { text: dream.successDefinition })}</p>}
      <div className="map-card-facts">
        <span className="map-card-counts">{countsText(counts)}</span>
        {attention}
        {onAddGoal && onOpenDetails && (
          <Button startIcon={<Plus size={ICON_SIZE.control} aria-hidden="true" />} onClick={onAddGoal}>{tr('Add goal')}</Button>
        )}
      </div>
      {notes}
    </>
  );
}
