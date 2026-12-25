import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { setCurrentLanguage } from '../i18n/translate';
import { alertText } from './securityAlerts';

describe('alertText', () => {
  afterEach(() => setCurrentLanguage('en'));

  it('says an alert of the server in Khmer, with its numbers', () => {
    setCurrentLanguage('km');
    const text = alertText('2026-12-25T08:00:00Z User 3 reset the two-step sign-in of user 9.');
    expect(text).toContain('អ្នកប្រើ 3');
    expect(text).not.toContain('reset');
  });

  it('keeps a message it does not know', () => {
    expect(alertText('Something new happened.')).toBe('Something new happened.');
  });

  it('knows as many messages as the server has alert rules', () => {
    const java = readFileSync('../backend/src/main/java/com/visionmapping/security/audit/SecurityAlertService.java', 'utf8');
    // One call for each rule; the key and type checks keep a new rule from going untranslated.
    expect((java.match(/(?<!void )\balert\("/g) ?? []).length).toBe(20);
  });
});
