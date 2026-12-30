import type { MouseEvent, ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import type { MoveKind } from '../../api/planMoveApi';
import { ICON_SIZE } from '../../design/sizes';
import { tr } from '../../i18n/translate';
import { mapAddress, showState } from '../../utils/mapAddress';
import { Button } from '../common/Button';
import { useInPlace } from '../in-place/InPlaceContext';

type Brother = { id: number; title: string };

/** Read with the title, so that a person who cannot see the change hears where they are. */
export const RECORD_PLACE_ID = 'record-place';

type WayKind = MoveKind | 'dream' | 'area';

function placeText(kind: WayKind, position: number, count: number) {
  switch (kind) {
    case 'area': return tr('Vision area {position} of {count}', { position, count });
    case 'dream': return tr('Dream {position} of {count}', { position, count });
    case 'task': return tr('Task {position} of {count}', { position, count });
    case 'step': return tr('Step {position} of {count}', { position, count });
    default: return tr('Goal {position} of {count}', { position, count });
  }
}

/**
 * V115 (FR-115-15, FR-115-17): the way on from a record: the one before and the one after it in the order of the plan,
 * and its place on the map. In the drawer the next record takes the place of this one; on its own page it opens as a page.
 */
export function RecordWay({ kind, id, code, brothers, dreamId, link, inDrawer, children }: Readonly<{
  kind: WayKind;
  id: number;
  code: string;
  /** Everything under the same parent, this one too, in the order of the plan. */
  brothers: Brother[];
  dreamId?: number;
  /** V142: the way to the map of a dream, or to the dreams of an area, which are not one row of a map. */
  link?: ReactNode;
  inDrawer: boolean;
  /** The eye, at the end of the row. */
  children?: ReactNode;
}>) {
  const inPlace = useInPlace();
  const navigate = useNavigate();
  const at = brothers.findIndex((brother) => brother.id === id);

  const onMap = dreamId === undefined || kind === 'dream' || kind === 'area' ? null : mapAddress(dreamId, kind, id);

  function go(to: Brother) {
    if (inDrawer && inPlace) inPlace.show(kind, to.id, code);
    else void navigate(`/${kind}s/${to.id}`);
  }

  function showOnMap(event: MouseEvent) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !onMap) return;
    event.preventDefault();
    // A new time with each press, so that a second one shows the row again.
    void navigate(onMap, { state: showState() });
  }

  const button = (label: string, to: Brother | undefined, icon: 'before' | 'after') => (
    <Button type="button" variant="text" disabled={!to} aria-label={to ? `${label}: ${to.title}` : label} title={to?.title}
      onClick={() => to && go(to)}>
      {icon === 'before' && <ChevronLeft size={ICON_SIZE.control} aria-hidden />}
      {label}
      {icon === 'after' && <ChevronRight size={ICON_SIZE.control} aria-hidden />}
    </Button>
  );

  return (
    <div className="record-way">
      {at >= 0 && (
        <nav className="record-way-steps" aria-label={tr('Previous and next')}>
          {button(tr('Previous'), brothers[at - 1], 'before')}
          <span id={RECORD_PLACE_ID} className="record-way-place">{placeText(kind, at + 1, brothers.length)}</span>
          {button(tr('Next'), brothers[at + 1], 'after')}
        </nav>
      )}
      <div className="record-way-end">
        {link}
        {onMap && (
          <Link className="record-way-map" to={onMap} onClick={showOnMap}>{tr('Show on the map')}</Link>
        )}
        {children}
      </div>
    </div>
  );
}
