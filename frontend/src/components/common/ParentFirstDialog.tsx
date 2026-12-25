import { tr } from '../../i18n/translate';
import type { ChainKind } from '../../utils/planChain';
import { Button } from './Button';
import { Modal } from './Modal';

/** One sentence for each record that waits for another. */
function sentence(wanted: ChainKind, missing: ChainKind) {
  if (missing === 'area') return tr('A dream belongs to a vision area. Create a vision area first.');
  if (missing === 'dream') {
    if (wanted === 'goal') return tr('A goal belongs to a dream. Start with your dream.');
    return wanted === 'step'
      ? tr('A step belongs to a goal, and a goal to a dream. Start with your dream.')
      : tr('A task belongs to a step of a dream. Start with your dream.');
  }
  if (missing === 'goal') {
    return wanted === 'step' ? tr('A step belongs to a goal. Create a goal first.') : tr('A task belongs to a step, and a step to a goal. Create a goal first.');
  }
  return tr('A task belongs to a step. Create a step first.');
}

/** The button that leads to the missing record. */
export function parentFirstLabel(missing: ChainKind) {
  if (missing === 'area') return tr('Create a vision area');
  if (missing === 'dream') return tr('Start my first dream');
  return missing === 'goal' ? tr('Create a goal') : tr('Create a step');
}

/** V99 (FR-99-21): what is needed first, and the button that leads there. */
export function ParentFirstDialog({ wanted, missing, onGo, onClose }: Readonly<{
  wanted: ChainKind;
  missing: ChainKind;
  onGo: () => void;
  onClose: () => void;
}>) {
  return (
    <Modal title={tr('One thing first')} onClose={onClose} footer={(
      <div className="row-actions">
        <Button type="button" onClick={onGo}>{parentFirstLabel(missing)}</Button>
        <Button type="button" variant="secondary" onClick={onClose}>{tr('Cancel')}</Button>
      </div>
    )}>
      <p>{sentence(wanted, missing)}</p>
      <p className="field-hint">{tr('After that, the form you wanted opens.')}</p>
    </Modal>
  );
}
