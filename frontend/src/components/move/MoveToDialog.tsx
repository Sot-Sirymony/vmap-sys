import { useId, useState } from 'react';
import useMediaQuery from '@mui/material/useMediaQuery';
import { tr } from '../../i18n/translate';
import { BottomSheet } from '../common/BottomSheet';
import { Modal } from '../common/Modal';
import { moveSections, parentTitle, type MoveGroup, type MoveItem, type MovePlan, type MoveTarget } from './moveTargets';
import './MoveToDialog.css';

const WORDS = {
  goal: { find: 'Find a dream', now: 'Now under the dream "{title}"' },
  step: { find: 'Find a goal', now: 'Now under the goal "{title}"' },
  task: { find: 'Find a step', now: 'Now under the step "{title}"' },
};

/** V115 (FR-115-01 to FR-115-03): Move to… for a goal, step or task, on every screen: a window, or a sheet on a phone. */
export function MoveToDialog({ item, plan, onPick, onClose }: Readonly<{
  item: MoveItem;
  plan: MovePlan;
  onPick: (target: MoveTarget) => void;
  onClose: () => void;
}>) {
  const phone = useMediaQuery('(max-width:600px)');
  const [find, setFind] = useState('');
  const findId = useId();
  const sections = moveSections(item, plan, find);
  const nowhere = sections.length === 0 && moveSections(item, plan).length === 0;

  const group = ({ key, title, targets }: MoveGroup, name: string) => (
    <div key={key} role="group" aria-label={title ?? name} className="move-group">
      {title && <h4 className="move-group__title">{title}</h4>}
      {targets.map((target) => (
        <button key={target.id} type="button" className="phone-sheet-choice" onClick={() => onPick(target)}>
          {target.title}{target.hidden && <span className="phone-sheet-now">{tr('Hidden')}</span>}
        </button>
      ))}
    </div>
  );

  const content = (
    <div className="move-to">
      <p className="phone-sheet-subject">{item.title}</p>
      <p className="move-now">{tr(WORDS[item.kind].now, { title: parentTitle(item, plan) })}</p>
      {nowhere ? (
        <p className="map-meta">{tr('There is nowhere else to move it. Completed and archived places are not offered.')}</p>
      ) : (
        <>
          <label className="move-find" htmlFor={findId}>{tr(WORDS[item.kind].find)}</label>
          <input id={findId} type="search" className="move-find__box" value={find} data-autofocus={phone ? undefined : ''}
            onChange={(event) => setFind(event.target.value)} />
          <div role="status">{sections.length === 0 && <p className="map-meta">{tr('Nothing matches')}</p>}</div>
          {sections.map((section) => {
            const name = section.key === 'here' ? tr('In this dream') : tr('Other dreams');
            return (
              <section key={section.key} aria-label={name}>
                <h3 className="phone-sheet-heading">{name}</h3>
                {section.groups.map((each) => group(each, name))}
              </section>
            );
          })}
        </>
      )}
    </div>
  );
  return phone
    ? <BottomSheet open title={tr('Move to…')} onClose={onClose}>{content}</BottomSheet>
    : <Modal title={tr('Move to…')} onClose={onClose}>{content}</Modal>;
}
