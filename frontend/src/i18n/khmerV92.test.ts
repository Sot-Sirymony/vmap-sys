import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BEHAVIOUR_CONSENT_POINTS } from '../components/security/BehaviourCheckCard';
import { interfaceText } from './khmerV71.test';
import { km } from './km';

/** V92 (BRD V92.0.0, NFR-92-08): every string of the behaviour check, and the server's messages about it, in Khmer. */
const CHANGED = [
  'components/admin/BehaviourAccessCard.tsx',
  'components/security/BehaviourCheckCard.tsx',
  'components/security/BehaviourGate.tsx',
];

const SERVER = [
  'Only an admin can see or change the behaviour check.',
  'The behaviour check is not available for your account.',
  'Turn the behaviour check on first.',
  "Verify it's you to go on.",
  'This session was ended because "Verify it\'s you" was not passed. Please sign in again.',
];

const LISTED = ['Nobody', 'Admins only', 'Everyone who agrees'];

describe('V92 Khmer entries (NFR-92-08)', () => {
  it.each(CHANGED)('%s has a Khmer entry for every string', (file) => {
    const source = readFileSync(resolve(__dirname, '..', file), 'utf8');
    expect(interfaceText(source).filter((text) => !(text in km))).toEqual([]);
  });

  it('has the consent text first of all, the labels passed by name and the server messages', () => {
    expect([...BEHAVIOUR_CONSENT_POINTS, ...LISTED, ...SERVER].filter((text) => !(text in km))).toEqual([]);
  });
});
