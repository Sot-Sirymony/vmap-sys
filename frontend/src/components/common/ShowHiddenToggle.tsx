import Checkbox from '@mui/material/Checkbox';
import { tr } from '../../i18n/translate';

export type HiddenFilter = {
  shown: boolean;
  toggle: () => void;
  /** How many records the list leaves out while the box is off. */
  count: number;
};

/** V102.1 (FR-102.1-15): "Show hidden", beside "Show archived". */
export function ShowHiddenToggle({ shown, toggle }: Readonly<Omit<HiddenFilter, 'count'>>) {
  return (
    <label className="checkbox-field">
      <Checkbox checked={shown} onChange={toggle} />
      {tr('Show hidden')}
    </label>
  );
}

/** FR-102.1-17: "3 hidden. Show", where a list leaves records out. */
export function HiddenNote({ shown, toggle, count }: Readonly<HiddenFilter>) {
  if (shown || count === 0) return null;
  return (
    <p className="hidden-note">
      {tr(count === 1 ? '1 hidden.' : '{count} hidden.', { count })}{' '}
      <button type="button" className="hidden-show" onClick={toggle}>{tr('Show')}</button>
    </p>
  );
}
