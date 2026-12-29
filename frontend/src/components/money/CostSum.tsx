import { useI18n } from '../../i18n/I18nContext';
import type { Currency } from '../../types/situation';
import { formatMoney } from '../../utils/money';

/** V134 (FR-134-28): a sum of step costs, which always says when a cost is not known. */
export function CostSum({ total, withoutCost, currency }: Readonly<{ total: number; withoutCost: number; currency: Currency }>) {
  const { t } = useI18n();
  const missing = withoutCost === 1 ? t('1 step has no cost yet') : t('{count} steps have no cost yet', { count: withoutCost });
  return <span>{formatMoney(total, currency)}{withoutCost > 0 && ` · ${missing}`}</span>;
}
