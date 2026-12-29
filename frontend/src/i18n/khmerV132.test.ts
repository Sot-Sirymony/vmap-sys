import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { interfaceText } from './khmerV71.test';
import { km } from './km';

/** V132 (NFR-132-04): the assistant's chat has a Khmer entry for every string (drafts, with a review file). */
const CHANGED = [
  'components/ai/DreamCoachChat.tsx', 'components/ai/DreamCoachLauncher.tsx', 'components/ai/assistant/WorkWithPlanSwitch.tsx',
  'components/ai/chat/ChatComposer.tsx', 'components/ai/chat/ChatMessage.tsx', 'components/ai/chat/ConversationHistory.tsx',
  'components/ai/chat/ReplyActions.tsx', 'components/ai/chat/ReplyText.tsx',
];

describe('V132 Khmer entries', () => {
  it.each(CHANGED)('%s has a Khmer entry for every string', (file) => {
    const missing = interfaceText(readFileSync(resolve(__dirname, '..', file), 'utf8')).filter((text) => !(text in km));
    expect(missing).toEqual([]);
  });
});
