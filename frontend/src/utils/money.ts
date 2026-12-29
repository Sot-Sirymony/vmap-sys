import { currentLanguage } from '../i18n/translate';
import type { Currency } from '../types/situation';

/** V134 (NFR-134-09): $1,500, $12.50 or 40,000 riel, in the user's language. */
export function formatMoney(amount: number, currency: Currency): string {
  const places = currency === 'USD' && !Number.isInteger(amount) ? 2 : 0;
  return new Intl.NumberFormat(currentLanguage() === 'km' ? 'km-KH' : 'en-US', {
    style: 'currency', currency, currencyDisplay: 'narrowSymbol', minimumFractionDigits: places, maximumFractionDigits: places,
  }).format(amount);
}

/** What was typed as an amount: null when it is empty, undefined when it is not one. Commas between thousands are fine. */
export function readAmount(text: string, currency: Currency): number | null | undefined {
  const value = text.replaceAll(',', '').trim();
  if (value === '') return null;
  const pattern = currency === 'USD' ? /^\d{1,12}(\.\d{1,2})?$/ : /^\d{1,12}$/;
  return pattern.test(value) ? Number(value) : undefined;
}
