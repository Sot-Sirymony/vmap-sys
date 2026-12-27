import { listSharedByMe } from '../api/planShareApi';
import { tr } from '../i18n/translate';

/** V108 (FR-108-22): every opening counts, also one's own. */
export function openedWords(count: number) {
  if (count === 0) return tr('Not opened yet');
  return count === 1 ? tr('Opened once, by you or others') : tr('Opened {count} times, by you or others', { count });
}

/** FR-108-23: what archiving does to the open links of these dreams; empty without one, or when it cannot be read. */
export async function linksStopWords(token: string, dreamIds: number[]): Promise<string> {
  try {
    const count = (await listSharedByMe(token))
      .filter((item) => item.kind === 'PLAN' && item.open && !item.paused && dreamIds.includes(item.recordId)).length;
    if (count === 0) return '';
    return count === 1 ? tr('1 share link stops working while the dream is archived.')
      : tr('{count} share links stop working while the dream is archived.', { count });
  } catch {
    return '';
  }
}
