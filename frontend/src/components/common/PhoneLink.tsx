import { telHref } from '../../utils/telHref';

/** V106 (FR-106-28): a phone number, tappable on a phone. */
export function PhoneLink({ phone }: Readonly<{ phone: string }>) {
  const href = telHref(phone);
  return href ? <a href={href}>{phone}</a> : <>{phone}</>;
}
