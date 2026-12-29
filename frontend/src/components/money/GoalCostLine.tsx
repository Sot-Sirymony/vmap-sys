import { useCallback, useEffect, useState } from 'react';
import { getDreamMoney } from '../../api/moneyApi';
import { useI18n } from '../../i18n/I18nContext';
import type { DreamMoney } from '../../types/money';
import { LoadFailed } from '../common/LoadFailed';
import { CostSum } from './CostSum';

/** V134 (FR-134-28): the sum of a goal's steps, on the owner's own page of the goal. */
export function GoalCostLine({ token, dreamId, goalId }: Readonly<{ token: string; dreamId: number; goalId: number }>) {
  const { t } = useI18n();
  const [money, setMoney] = useState<DreamMoney | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    try {
      setMoney(await getDreamMoney(token, dreamId));
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, [token, dreamId]);

  useEffect(() => {
    void load();
  }, [load]);

  if (failed) return <LoadFailed text={t('The cost could not be loaded.')} onRetry={() => void load()} />;
  if (!money) return <span>…</span>;
  const sum = money.goals.find((one) => one.goalId === goalId);
  return sum ? <CostSum total={sum.total} withoutCost={sum.withoutCost} currency={money.currency} /> : <span>—</span>;
}
