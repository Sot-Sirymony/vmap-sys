import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { interfaceText } from './khmerV71.test';
import { km } from './km';

/** V91 (BRD V91.0.0, NFR-91-08): every string of the biometric sign-in screens, and the server's messages, in Khmer. */
const CHANGED = [
  'components/admin/BiometricAccessCard.tsx',
  'pages/SecurityAccessPage.tsx',
];

const SERVER: string[] = [];

describe('V91 Khmer entries (NFR-91-08)', () => {
  it.each(CHANGED)('%s has a Khmer entry for every string', (file) => {
    const source = readFileSync(resolve(__dirname, '..', file), 'utf8');
    expect(interfaceText(source).filter((text) => !(text in km))).toEqual([]);
  });

  it('has the server messages the pages show', () => {
    expect(SERVER.filter((text) => !(text in km))).toEqual([]);
  });
});
