import { useCallback, useState } from 'react';
import { archivePlanComment, createPlanComment, listPlanComments, restorePlanComment, type PlanComment, type PlanCommentPlace } from '../../api/planCommentApi';
import { useToast } from '../../context/ToastContext';
import { tr } from '../../i18n/translate';
import { failureText } from '../../utils/formErrors';

const UNDO_MS = 10_000;

/** V138 (FR-138-01 to FR-138-03), V139: the person's own comments on one dream, goal or step. */
export function useOwnComments(token: string, place: PlanCommentPlace | null, recordId: number) {
  const { showToast } = useToast();
  const [found, setFound] = useState<PlanComment[]>([]);

  const load = useCallback(async () => {
    if (place) setFound(await listPlanComments(token, place, recordId).catch(() => []));
  }, [token, place, recordId]);

  async function add(body: string) {
    if (!place) return;
    await createPlanComment(token, { place, recordId, body });
    await load();
  }

  /** Removed with one press; Undo brings it back. */
  async function remove(comment: PlanComment) {
    const failed = (caught: unknown) => showToast(failureText(caught, tr('Could not save. Please try again.')), { kind: 'error' });
    const bringBack = () => restorePlanComment(token, comment.id).then(load).catch(failed);
    try {
      await archivePlanComment(token, comment.id);
      await load();
      showToast(tr('Comment removed.'), { duration: UNDO_MS, key: `comment-${comment.id}`, action: { label: tr('Undo'), onClick: () => void bringBack() } });
    } catch (caught) {
      failed(caught);
    }
  }

  // Those of the record before are not shown while the next ones load.
  return { comments: found.filter((comment) => comment.place === place && comment.recordId === recordId), load, add, remove };
}
