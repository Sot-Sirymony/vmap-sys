import { tr } from '../../i18n/translate';
import { isInView, kindWord } from '../../utils/visibility';
import { VisibilityControl, type VisibilityTarget } from './VisibilityControl';

/** V102.1 (FR-102.1-19): the address of a hidden record still opens it, with a note and the way to show it. */
export function HiddenBanner(target: Readonly<VisibilityTarget>) {
  if (isInView(target.record)) return null;
  return (
    <div className="hidden-banner" role="note">
      <span>{tr('This {kind} is hidden.', { kind: kindWord(target.kind) })}</span>
      <VisibilityControl {...target} />
    </div>
  );
}
