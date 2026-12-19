import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { interfaceText } from './khmerV71.test';
import { km } from './km';

/** V72 (BRD V72.0.0): the connector's pages have a Khmer entry for every string. */
const CHANGED = [
  'components/admin/ClaudeConnectorAdminCard.tsx',
  'components/common/ConnectedAppsCard.tsx',
  'pages/ConnectClaudeHelpPage.tsx',
  'pages/ConnectPage.tsx',
];

describe('V72 Khmer entries', () => {
  it.each(CHANGED)('%s has a Khmer entry for every string', (file) => {
    const source = readFileSync(resolve(__dirname, '..', file), 'utf8');
    const missing = interfaceText(source).filter((text) => !(text in km));
    expect(missing).toEqual([]);
  });
});
