import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { GROUP_LABELS } from '../components/ai/assistant/AssistantAdminCards';
import { interfaceText } from './khmerV71.test';
import { km } from './km';

/** V83 (BRD V83.0.0, NFR-83-08): every string of the assistant with tools, and its server messages, in Khmer. */
const CHANGED = [
  'components/ai/DreamCoachChat.tsx',
  'components/ai/DreamCoachLauncher.tsx',
  'components/ai/assistant/AssistantParts.tsx',
  'components/ai/assistant/AssistantPermissionsCard.tsx',
  'components/ai/assistant/AssistantAdminCards.tsx',
  'pages/DreamCoachPage.tsx',
];

/** The box labels and hints, and the metric rows, passed to tr() by name. */
const LISTED = [
  'See my plan', 'Add and change items', 'Archive and restore', 'Private reflections', 'Share links', 'Criticism log',
  'Look up your dreams, goals, steps, tasks and Today.', 'Ask to add or change items. Each change waits for your approval.',
  'Ask to archive or restore items, with your approval.', 'Read your journals and Daily Log.',
  'Ask to make share links, with your approval.', 'Read your criticism log.',
  'Messages', 'Messages that used tools', 'Lookups per message with tools', 'Changes approved', 'Changes declined',
  'Changes expired', 'Changes undone', 'Approval rate',
];

/** The status lines (FR-83-19) and the messages the server sends (FR-83-11, FR-83-17). */
export const SERVER = [
  'Reading your plan', 'Looking up your dreams', 'Searching your plan', 'Reading an item', 'Looking up blocked items',
  'Looking up late tasks', 'Looking up helpers and partners', 'Checking your dates', 'Looking up recent changes',
  'Reading your day', 'Looking up record kinds', 'Looking up your records', 'Reading a record', 'Preparing a file',
  'Checking your progress', 'Preparing a preview', 'Preparing a change', 'Looking things up',
  'Not done: this request expired', 'This change was already answered.', 'I stopped after 8 lookups.',
  'Here is the change I would make. Approve it, or choose Not this.',
  'Here are the changes I would make. Apply all, or choose Not now.',
];

/** The change card titles: the titles of the tools that change something (FR-83-08). */
export const CARD_TITLES = [
  'Add a goal', 'Add steps', 'Add a task', 'Update a task', "Change a step's status", 'Add an obstacle', "Add to today's focus",
  'Add a vision area', 'Update a vision area', 'Add a dream', 'Update a dream', 'Update a goal', 'Update a step',
  'Set custom progress', 'Reorder children', 'Move to another parent', 'Save a previewed plan', 'Shift every date in a branch',
  'Update an obstacle', 'Add a helper', 'Update a helper', 'Link or unlink a helper', 'Add a partner', 'Update a partner',
  'Draft a message to a partner', 'Update a message', 'Mark a message as sent', 'Add a review', 'Update a review',
  'Add a progress note', 'Archive an item', 'Restore an item', 'Undo a change', "Set today's focus", 'Close the day',
  'Add a record', 'Change a record', 'Run an action',
];

describe('V83 Khmer entries (NFR-83-08)', () => {
  it.each(CHANGED)('%s has a Khmer entry for every string', (file) => {
    const source = readFileSync(resolve(__dirname, '..', file), 'utf8');
    const missing = interfaceText(source).filter((text) => !(text in km));
    expect(missing).toEqual([]);
  });

  it('has the boxes, the groups, the status lines, the card titles and the server messages', () => {
    const listed = [...LISTED, ...Object.values(GROUP_LABELS), ...SERVER, ...CARD_TITLES];
    expect(listed.filter((text) => !(text in km))).toEqual([]);
  });
});
