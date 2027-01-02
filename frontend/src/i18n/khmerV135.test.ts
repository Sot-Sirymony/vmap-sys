import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { interfaceText } from './khmerV71.test';
import { km } from './km';

/** V135 (NFR-135-03): the window of a record has a Khmer entry for every string (drafts, with a review file). */
const CHANGED = [
  'components/record-detail/RecordDetail.tsx', 'components/record-detail/RecordFooter.tsx', 'components/record-detail/RecordNote.tsx',
  'components/record-detail/GapCard.tsx', 'components/record-detail/ProgressSlider.tsx', 'components/record-detail/planFields.tsx',
  'components/record-detail/recordCopy.ts', 'components/support/SupportRecordView.tsx', 'components/vision-map/DreamWindow.tsx',
  'components/vision-map/DreamEditDialog.tsx', 'components/forms/DreamFormFields.tsx',
];

describe('V135 Khmer entries', () => {
  it.each(CHANGED)('%s has a Khmer entry for every string', (file) => {
    const missing = interfaceText(readFileSync(resolve(__dirname, '..', file), 'utf8')).filter((text) => !(text in km));
    expect(missing).toEqual([]);
  });
});
