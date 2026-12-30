import { tr } from '../i18n/translate';
import { adminDateTime } from './adminDate';

/** FR-104-39: the server writes its alerts in English (SecurityAlertService); each is said here in the chosen language. */
const ALERTS: [RegExp, string, string[]][] = [
  [/^Many failed sign-ins for one account \(email hash (\S+)\.\.\.\) in the last (\d+) minutes\.$/,
    'Many failed sign-ins for one account (email hash {hash}…) in the last {minutes} minutes.', ['hash', 'minutes']],
  [/^Many failed sign-ins from network (\S+) in the last (\d+) minutes\.$/,
    'Many failed sign-ins from network {network} in the last {minutes} minutes.', ['network', 'minutes']],
  [/^Many failed Google sign-ins from network (\S+) in the last (\d+) minutes\.$/,
    'Many failed Google sign-ins from network {network} in the last {minutes} minutes.', ['network', 'minutes']],
  [/^Many failed two-factor codes for one account \(email hash (\S+)\.\.\.\) in the last (\d+) minutes\.$/,
    'Many failed two-step codes for one account (email hash {hash}…) in the last {minutes} minutes.', ['hash', 'minutes']],
  [/^Many failed two-factor codes from network (\S+) in the last (\d+) minutes\.$/,
    'Many failed two-step codes from network {network} in the last {minutes} minutes.', ['network', 'minutes']],
  [/^Many email sign-in requests from network (\S+) in the last (\d+) minutes\.$/,
    'Many email sign-in requests from network {network} in the last {minutes} minutes.', ['network', 'minutes']],
  [/^Sign-in emails failed (\d+) or more times in the last (\d+) minutes\. Check the mail server; people can still use password or Google\.$/,
    'Sign-in emails failed {count} or more times in the last {minutes} minutes. Check the mail server; people can still use password or Google.', ['count', 'minutes']],
  [/^User (\d+) reset the two-step sign-in of user (\d+)\.$/,
    'User {actor} reset the two-step sign-in of user {target}.', ['actor', 'target']],
  [/^Two-step sign-in was turned off by admin user (\d+)\.$/,
    'Two-step sign-in was turned off by admin user {actor}.', ['actor']],
  [/^Two-step sign-in was turned off by coach user (\d+)\.$/,
    'Two-step sign-in was turned off by coach user {actor}.', ['actor']],
  [/^A recovery code was used to sign in to admin user (\d+)\.$/,
    'A recovery code was used to sign in to admin user {actor}.', ['actor']],
  [/^User (\d+) was refused (\d+) times in the last (\d+) minutes \(probing other records\?\)\.$/,
    'User {actor} was refused {count} times in the last {minutes} minutes (probing other records?).', ['actor', 'count', 'minutes']],
  [/^A replaced refresh token was used again for user (\d+); the session was ended\. The token may have been stolen\.$/,
    'A replaced sign-in token was used again for user {actor}; the session was ended. The token may have been stolen.', ['actor']],
  [/^The admin role was granted to user (\d+) by user (\d+)\.$/,
    'The admin role was granted to user {target} by user {actor}.', ['target', 'actor']],
  [/^Admin user (\d+) was blocked by user (\d+)\.$/,
    'Admin user {target} was blocked by user {actor}.', ['target', 'actor']],
  [/^Admin user (\d+) was deleted by user (\d+)\.$/,
    'Admin user {target} was deleted by user {actor}.', ['target', 'actor']],
  [/^User (\d+) blocked or deleted more than (\d+) accounts within an hour\.$/,
    'User {actor} blocked or deleted more than {count} accounts within an hour.', ['actor', 'count']],
  [/^User (\d+) gave a role (.+?) \((.*)\)\.$/,
    'User {actor} gave a role {permissions} ({detail}).', ['actor', 'permissions', 'detail']],
  [/^User (\d+) changed the sign-in methods: (.*)$/,
    'User {actor} changed the sign-in methods: {detail}', ['actor', 'detail']],
  [/^User (\d+) was made the first admin from ADMIN_BOOTSTRAP_EMAIL\. Remove the setting now\.$/,
    'User {target} was made the first admin from ADMIN_BOOTSTRAP_EMAIL. Remove the setting now.', ['target']],
  [/^AI spending: (.*)$/,
    'AI spending: {detail}', ['detail']],
  [/^The Claude API key was changed by user (\d+)\.$/,
    'The Claude API key was changed by user {actor}.', ['actor']],
  [/^The Claude API key was removed by user (\d+)\.$/,
    'The Claude API key was removed by user {actor}.', ['actor']],
  [/^The YouVersion app key was changed by user (\d+)\.$/,
    'The YouVersion app key was changed by user {actor}.', ['actor']],
  [/^The YouVersion app key was removed by user (\d+)\.$/,
    'The YouVersion app key was removed by user {actor}.', ['actor']],
];

/** An alert is "<time> <message>"; a message without a known pattern is shown as it came. */
export function alertText(alert: string): string {
  const space = alert.indexOf(' ');
  const time = alert.slice(0, space);
  const timed = /^\d{4}-\d{2}-\d{2}T/.test(time);
  const message = timed ? alert.slice(space + 1) : alert;
  const prefix = timed ? `${adminDateTime(time)} · ` : '';
  for (const [pattern, template, names] of ALERTS) {
    const match = pattern.exec(message);
    if (match) {
      return prefix + tr(template, Object.fromEntries(names.map((name, index) => [name, match[index + 1]])));
    }
  }
  return prefix + message;
}
