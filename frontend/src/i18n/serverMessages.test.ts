import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { hasTextFor } from './translate';

const SERVER = resolve(__dirname, '../../../backend/src/main/java/com/visionmapping');

/** The classes whose messages reach the pages before sign-in and Allow Claude. */
const FRONT_DOOR = [
  'exception/SessionEndedException.java', 'exception/SessionSupersededException.java',
  'service/AuthService.java', 'service/AuthSessionService.java', 'service/PasswordResetService.java',
  'service/admin/InvitationService.java',
  'service/support/LoginAttemptLimiter.java', 'service/support/PasswordPolicy.java',
  'service/support/PasswordResetRateLimiter.java', 'service/support/RequestRateLimiter.java',
  'service/connector/OAuthServerService.java',
  'service/emailsignin/EmailFirstQuestionService.java',
  'service/emailsignin/EmailSignInLimiter.java', 'service/emailsignin/EmailSignInService.java',
  'service/oauth/GoogleAccountService.java', 'service/oauth/GoogleSignInService.java',
  'service/passkey/PasskeySignInService.java',
  'service/twofactor/SignInChallengeService.java', 'service/twofactor/TwoFactorService.java',
];

/** What stands in these classes and never reaches the pages: answers to Claude itself, or to other calls. */
const NOT_SHOWN = [
  /^Only (Claude's redirect address|authorization_code|the code response type)/, /^Unsupported token_endpoint/, /^This app is not known/,
  /^The (redirect address|state|code|refresh token|user did not|connection has ended)/, /^PKCE/, /^Unknown (scope|resource)/,
  /^Connected app not found/, /^Trusted device not found/,
  /from Claude\. Try again|from this app\. Try again|to connect an app from this network|app registrations/,
];

/** Every sentence in a class, with a number for each piece that is worked out. Notes, logs and API texts are left out. */
function sentences(java: string): string[] {
  const code = java.replaceAll(/\/\*[\s\S]*?\*\//g, '').replaceAll(/^\s*\/\/.*$/gm, '').replaceAll(/log\.\w+\([^;]*;/g, '');
  return [...code.matchAll(/"(?:[^"\\]|\\.)*"(?:\s*\+\s*(?:"(?:[^"\\]|\\.)*"|[\w.()]+))*/g)]
    .map(([literal]) => literal.replaceAll(/"\s*\+\s*"/g, '').replaceAll(/"\s*\+\s*[\w.()]+(\s*\+\s*")?/g, '5')
      .replaceAll(/^"|"$/g, '').replaceAll('%d', '5').replaceAll('\\"', '"'))
    .filter((text) => /^[A-Z].* .*[.?]$/.test(text));
}

const withoutKhmer = (java: string) => sentences(java).filter((text) => !hasTextFor('km', text) && !NOT_SHOWN.some((left) => left.test(text)));

describe('messages of the server (FR-114-14)', () => {
  it.each(FRONT_DOOR)('%s: each message has a Khmer text', (file) => {
    const java = readFileSync(resolve(SERVER, file), 'utf8');
    expect(withoutKhmer(java)).toEqual([]);
  });

  it('finds the messages, also one with a number', () => {
    expect(withoutKhmer('throw new BusinessRuleException("This one is new.");')).toEqual(['This one is new.']);
    expect(withoutKhmer('throw new BusinessRuleException("Wait " + minutes + " minutes for this.");')).toEqual(['Wait 5 minutes for this.']);
    expect(withoutKhmer('refuse("Too many sign-in attempts from this network. Try again in %d minutes.");')).toEqual([]);
    expect(FRONT_DOOR.flatMap((file) => sentences(readFileSync(resolve(SERVER, file), 'utf8'))).length).toBeGreaterThan(60);
  });
});
