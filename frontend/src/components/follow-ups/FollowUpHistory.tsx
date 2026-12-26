import { useState } from 'react';
import { History } from 'lucide-react';
import { tr } from '../../i18n/translate';
import type { FollowUp } from '../../types/vision';
import { Button } from '../common/Button';
import { Modal } from '../common/Modal';
import { RelativeDate } from '../common/RelativeDate';
import { StatusBadge } from '../common/StatusBadge';
import { ICON_SIZE } from '../../design/sizes';
import { PlaceLink } from '../in-place/PlaceLink';

/**
 * V44 (FR-05) — every action a source has had, newest first, with its status:
 * "Actions (3)" opens the list. The rows come from the one follow-up list the
 * page already loaded, so this adds no request.
 */
export function FollowUpHistoryButton({ followUps, sourceName }: { followUps: FollowUp[]; sourceName: string }) {
  const [open, setOpen] = useState(false);
  if (followUps.length === 0) {
    return null;
  }
  const openCount = followUps.filter((row) => row.open).length;
  return (
    <>
      <Button type="button" variant="text" startIcon={<History size={ICON_SIZE.inline} />} onClick={() => setOpen(true)}
        aria-label={tr('Actions for {name}: {count} in all, {open} open', { name: sourceName, count: followUps.length, open: openCount })}>
        {tr('Actions ({count})', { count: followUps.length })}
      </Button>
      {open && (
        <Modal title={tr('Actions for {name}', { name: sourceName })} onClose={() => setOpen(false)}>
          <ol className="follow-up-history">
            {followUps.map((row) => (
              <li key={row.id}>
                <PlaceLink to={row.kind === 'TASK' ? `/tasks/${row.recordId}` : `/steps/${row.recordId}`} onClick={() => setOpen(false)}>{row.title}</PlaceLink>
                <span className="follow-up-history-meta">
                  {row.kind === 'TASK' ? tr('Task') : tr('Step')} · <StatusBadge status={row.status} />
                  {row.date && <> · <RelativeDate date={row.date} completed={row.status === 'COMPLETED'} /></>}
                  {row.recordArchived && ` · ${tr('Archived')}`}
                </span>
              </li>
            ))}
          </ol>
        </Modal>
      )}
    </>
  );
}

/** Groups follow-ups by their source, for "Actions (n)" on lists. Key: "OBSTACLE:12" or "OBSTACLE_HELPER:5:12". */
export function followUpsBySource(rows: FollowUp[]): Map<string, FollowUp[]> {
  const map = new Map<string, FollowUp[]>();
  for (const row of rows) {
    const key = row.parentId ? `${row.sourceType}:${row.sourceId}:${row.parentId}` : `${row.sourceType}:${row.sourceId}`;
    map.set(key, [...(map.get(key) ?? []), row]);
  }
  return map;
}
