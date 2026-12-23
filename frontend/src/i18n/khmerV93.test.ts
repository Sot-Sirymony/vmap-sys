import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { interfaceText } from './khmerV71.test';
import { km } from './km';

/** V93 (BRD V93.0.0, NFR-93-08): every new string of email sign-in, and the server's messages about it, in Khmer. */
const CHANGED = [
  'components/admin/PasswordlessSection.tsx',
  'pages/EmailFirstQuestionPage.tsx',
  'pages/EmailSignInPage.tsx',
  'pages/EmailSignInLinkPage.tsx',
  'components/auth/EmailSignInEntry.tsx',
];

const SERVER = [
  'Email is not set up on this server, so email sign-in cannot be turned on.',
  'Email sign-in is turned off. Sign in with your password or Google.',
  'This question has expired. Sign in by email again.',
  'Choose a new password to replace the one you did not create.',
  'If this address can use email sign-in, an email is on its way. It works for 10 minutes.',
  'That code did not work. Check the newest email, or ask for a new one.',
  'This link no longer works. Ask for a new one.',
  'Too many sign-in emails for this address. Try again later.',
  'Too many sign-in attempts from this network. Try again later.',
  'Email sign in requested', 'Email sign in sent', 'Email sign in refused', 'Email sign in succeeded', 'Email sign in failed',
  'Email sign in mail failed', 'Email address proven', 'Password removed by owner',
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
