import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { interfaceText } from './khmerV71.test';
import { km } from './km';

/** V93 (BRD V93.0.0, NFR-93-08): every new string of email sign-in, and the server's messages about it, in Khmer. */
const CHANGED = [
  'components/admin/PasswordlessSection.tsx',
  'pages/EmailFirstQuestionPage.tsx',
];

const SERVER = [
  'Email is not set up on this server, so email sign-in cannot be turned on.',
  'Email sign-in is turned off. Sign in with your password or Google.',
  'This question has expired. Sign in by email again.',
  'Choose a new password to replace the one you did not create.',
];

describe('V93 Khmer entries (NFR-93-08)', () => {
  it.each(CHANGED)('%s has a Khmer entry for every string', (file) => {
    const source = readFileSync(resolve(__dirname, '..', file), 'utf8');
    expect(interfaceText(source).filter((text) => !(text in km))).toEqual([]);
  });

  it('has the server messages', () => {
    expect(SERVER.filter((text) => !(text in km))).toEqual([]);
  });
});
