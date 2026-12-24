import { tr } from '../i18n/translate';
import { ActionFailure, toFailure } from './formErrors';

/** V94 (FR-94-27 to FR-94-29): what a bulk action did, record by record. */
export type BulkResult = {
  done: number[];
  failed: { id: number; reason: string }[];
};

/** FR-94-30: more failed records than this are counted, not listed. */
const MOST_LISTED = 10;

/** Runs one request per record. One failure does not stop the others. */
export async function runForEach(ids: readonly number[], request: (id: number) => Promise<unknown>, fallback: string): Promise<BulkResult> {
  const answers = await Promise.allSettled(ids.map((id) => request(id)));
  const result: BulkResult = { done: [], failed: [] };
  answers.forEach((answer, index) => {
    if (answer.status === 'fulfilled') {
      result.done.push(ids[index]);
    } else {
      result.failed.push({ id: ids[index], reason: toFailure(answer.reason, fallback, { keepsText: false }).message });
    }
  });
  return result;
}

/** The failure to show when some records failed: how many worked, then which did not and why. */
export function bulkFailure(summary: string, failed: BulkResult['failed'], nameOf: (id: number) => string) {
  const items = failed.slice(0, MOST_LISTED).map(({ id, reason }) => tr('{field}: {message}', { field: nameOf(id), message: reason }));
  if (failed.length > MOST_LISTED) {
    items.push(tr('and {count} more', { count: failed.length - MOST_LISTED }));
  }
  return new ActionFailure({ message: summary, fields: {}, items });
}
