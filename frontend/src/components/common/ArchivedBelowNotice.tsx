import { useEffect, useState } from 'react';
import Link from '@mui/material/Link';
import { Link as RouterLink } from 'react-router';
import { getRestoreImpact } from '../../api/archiveApi';
import { useArchive } from '../../context/ArchiveContext';
import { useStoredState } from '../../hooks/useStoredState';
import { tr } from '../../i18n/translate';
import type { PlanKind } from '../../utils/archiveTexts';
import { sentenceCounts, totalOf, type Counts } from '../../utils/plural';
import { Button } from './Button';

type Props = {
  token: string;
  kind: Exclude<PlanKind, 'TASK' | 'VISION_AREA'>;
  id: number;
  /** The dream it belongs to, whose map shows the archived records. */
  dreamId: number;
  /** Loads the page again after a restore. */
  onChanged: () => unknown;
};

function text(kind: Props['kind'], below: Counts) {
  const records = sentenceCounts(below);
  const one = totalOf(below) === 1;
  return {
    DREAM: one ? tr('{records} under this dream is still archived.', { records }) : tr('{records} under this dream are still archived.', { records }),
    GOAL: one ? tr('{records} under this goal is still archived.', { records }) : tr('{records} under this goal are still archived.', { records }),
    STEP: one ? tr('{records} under this step is still archived.', { records }) : tr('{records} under this step are still archived.', { records }),
  }[kind];
}

/**
 * V102 (FR-102-08, AC-102-06): an active record with archived records under it,
 * left behind by a Restore before V102, says so until it is answered or closed.
 * Records the person archived on their own are not mentioned.
 */
export function ArchivedBelowNotice({ token, kind, id, dreamId, onChanged }: Readonly<Props>) {
  const { restoreNow } = useArchive();
  const [answered, setAnswered] = useStoredState(`vms-archived-below-${kind}-${id}`, false);
  const [below, setBelow] = useState<Counts | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (answered) {
      return undefined;
    }
    let current = true;
    getRestoreImpact(token, kind, id)
      .then((impact) => { if (current) setBelow(impact.staysBelow); })
      // Only an offer: without the numbers there is nothing to offer.
      .catch(() => { if (current) setBelow(null); });
    return () => { current = false; };
  }, [answered, id, kind, token]);

  if (answered || !below || totalOf(below) === 0) {
    return null;
  }

  async function restoreAll() {
    try {
      await restoreNow(token, { items: [{ kind, id }], includeBelow: true }, onChanged);
      setAnswered(true);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : tr('Unable to restore.'));
    }
  }

  return (
    <div className="record-banner record-banner--offer" role="status">
      <span>{error || text(kind, below)}</span>
      <Link component={RouterLink} to={`/dreams/${dreamId}?archived=1`} onClick={() => setAnswered(true)}>{tr('Look at them')}</Link>
      <Button type="button" variant="secondary" onClick={() => void restoreAll()}>{tr('Restore all')}</Button>
      <Button type="button" variant="text" onClick={() => setAnswered(true)}>{tr('Leave them archived')}</Button>
    </div>
  );
}
