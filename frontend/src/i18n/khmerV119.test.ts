import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { interfaceText } from './khmerV71.test';
import { km } from './km';

/** V119 (NFR-119-07): the four admin pages and their parts have a Khmer entry for every string. */
const CHANGED = [
  'components/admin/BehaviourAccessCard.tsx',
  'components/admin/ClaudeConnectorAdminCard.tsx',
  'components/admin/RoleEditor.tsx',
  'components/admin/SecuritySaveDialog.tsx',
  'components/ai/AiSettingsGroups.tsx',
  'components/ai/ApiKeyCard.tsx',
  'components/ai/ApprovedResourcesCard.tsx',
  'components/ai/assistant/AssistantAdminCards.tsx',
  'components/common/LeaveQuestion.tsx',
  'components/common/SaveKind.tsx',
  'components/common/UnsavedBar.tsx',
  'components/interface-text/InterfaceTextEditor.tsx',
  'components/interface-text/InterfaceTextRow.tsx',
  'components/modules/BringBackTextDialog.tsx',
  'components/modules/ModuleOrderList.tsx',
  'components/modules/ModuleTextForm.tsx',
  'components/modules/moduleText.ts',
  'pages/AiSettingsPage.tsx',
  'pages/InterfaceTextPage.tsx',
  'pages/ModuleContentPage.tsx',
  'pages/SecurityAccessPage.tsx',
];

const SERVER = [
  'Someone else changed this text in the meantime. Load the newest text, then make your change again.',
  'There is no earlier text to bring back.',
];

describe('V119 Khmer entries (NFR-119-07)', () => {
  it.each(CHANGED)('%s has a Khmer entry for every string', (file) => {
    const source = readFileSync(resolve(__dirname, '..', file), 'utf8');
    expect(interfaceText(source).filter((text) => !(text in km))).toEqual([]);
  });

  it('has the messages of the server', () => {
    expect(SERVER.filter((text) => !(text in km))).toEqual([]);
  });

  it('lists every V119 draft for the Khmer reviewer', () => {
    const block = readFileSync(resolve(__dirname, 'km.ts'), 'utf8').split('// V119 ').slice(1).map((part) => part.split('\n  // V')[0]).join('\n');
    const csv = readFileSync(resolve(__dirname, '../../../docs/km-review-v119.csv'), 'utf8');
    const keys = [...block.matchAll(/^ {2}'(.+?)': '/gm)].map((match) => match[1].replaceAll("\\'", "'"));
    expect(keys.length).toBeGreaterThan(50);
    expect(keys.filter((key) => !csv.includes(`"${key.replaceAll('"', '""')}"`))).toEqual([]);
  });
});
