import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { interfaceText } from './khmerV71.test';
import { km } from './km';

/** V138 (NFR-138-02): comments on goals and steps have a Khmer entry for every string (drafts, with a review file). */
const CHANGED = ['components/record-detail/RecordDetail.tsx', 'components/record-detail/RecordNote.tsx',
  'components/record-detail/CommentEntry.tsx', 'components/record-detail/activityTime.ts', 'components/record-detail/useOwnComments.ts', 'components/vision-map/DreamComments.tsx'];

describe('V138 Khmer entries', () => {
  it.each(CHANGED)('%s has a Khmer entry for every string', (file) => {
    const missing = interfaceText(readFileSync(resolve(__dirname, '..', file), 'utf8')).filter((text) => !(text in km));
    expect(missing).toEqual([]);
  });
});
