import { tr } from '../i18n/translate';

/** BRD V146 (FR-146-24): the greeting for the hour, with the first name when there is one. */
export function serenityGreeting(fullName: string | undefined, hour: number): string {
  const name = fullName?.trim().split(/\s+/)[0];
  if (hour >= 22 || hour < 5) return name ? tr('Welcome back, {name}', { name }) : tr('Welcome back');
  let text = tr('Good evening');
  if (hour < 12) text = tr('Good morning');
  else if (hour < 18) text = tr('Good afternoon');
  return name ? `${text}, ${name}` : text;
}
