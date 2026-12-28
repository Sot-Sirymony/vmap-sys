import { tr } from '../../i18n/translate';
import { useStillSaving } from '../../utils/slowSaves';

/**
 * V118 (FR-118-14, NFR-118-04): "Still saving…" beside a button whose save has no answer after five seconds. The region
 * is always there, so a screen reader says the words once when they come.
 */
export function StillSaving({ running }: Readonly<{ running: boolean }>) {
  const slow = useStillSaving(running);
  return <span role="status" className="still-saving">{slow ? tr('Still saving…') : ''}</span>;
}
