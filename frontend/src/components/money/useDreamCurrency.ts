import { useEffect, useState } from 'react';
import { getDreamMoney } from '../../api/moneyApi';
import type { Currency } from '../../types/situation';

/** V134 (D-134-5): the one currency of a dream's costs; null while it is not known, so no amount is typed in the wrong one. */
export function useDreamCurrency(token: string, dreamId: number): Currency | null {
  const [currency, setCurrency] = useState<Currency | null>(null);
  useEffect(() => {
    let live = true;
    getDreamMoney(token, dreamId).then((money) => live && setCurrency(money.currency)).catch(() => live && setCurrency(null));
    return () => {
      live = false;
    };
  }, [token, dreamId]);
  return currency;
}
