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
  allDreams: string;
  area: string;
  onNewDream: () => void;
};

/** FR-122-02: the title opens the list of dreams. */
export function DreamTitle({ dream, find, picker }: Readonly<{ dream: Dream; find: string; picker: DreamPicker }>) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  return (
    <>
      <button type="button" className={`map-title map-title-open map-dream-title${dream.archived ? ' map-title--archived' : ''}`}
        aria-haspopup="menu" aria-expanded={anchor !== null} aria-label={tr('{title}: choose another dream', { title: dream.title })}
        onClick={(event) => setAnchor(event.currentTarget)}>
        <Highlight text={dream.title} find={find} />
        <ChevronDown size={ICON_SIZE.nav} aria-hidden="true" />
      </button>
      <Menu anchorEl={anchor} open={anchor !== null} onClose={() => setAnchor(null)}
        slotProps={{ list: { 'aria-label': tr('Choose another dream') }, paper: { className: 'map-dream-list' } }}>
        {picker.options.map((option) => (
          <MenuItem key={option.id} role="menuitemradio" aria-checked={option.id === dream.id} selected={option.id === dream.id}
            onClick={() => {
              setAnchor(null);
              if (option.id !== dream.id) picker.onPick(option.id);
            }}>
            {option.label}
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}

function countsText({ goals, steps, tasks, done }: PlanCounts): string {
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
