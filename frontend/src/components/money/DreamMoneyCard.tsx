import { useCallback, useEffect, useState } from 'react';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import { getDreamMoney } from '../../api/moneyApi';
import { useI18n } from '../../i18n/I18nContext';
import type { DreamMoney } from '../../types/money';
import type { Goal, VisionStep } from '../../types/vision';
import { formatMoney } from '../../utils/money';
import { Button } from '../common/Button';
import { LoadFailed } from '../common/LoadFailed';
import { CostSum } from './CostSum';
import { DreamMoneyDialog } from './DreamMoneyDialog';
import { EarlyWarnings } from './EarlyWarnings';

type DreamMoneyCardProps = {
  token: string;
  dreamId: number;
  goals: Goal[];
  /** The dream's steps; a change of them is a reason to count again. */
  steps: VisionStep[];
  onPlanChanged: () => Promise<void>;
};

/** V134 (FR-134-27 to FR-134-29): a dream's early warnings, what its steps cost, and the money set aside for it. */
export function DreamMoneyCard({ token, dreamId, goals, steps, onPlanChanged }: Readonly<DreamMoneyCardProps>) {
  const { t } = useI18n();
  const [money, setMoney] = useState<DreamMoney | null>(null);
  const [failed, setFailed] = useState(false);
  const [editing, setEditing] = useState(false);
  const [version, setVersion] = useState(0);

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
  }, [load, steps]);

  async function changed() {
    await onPlanChanged();
    await load();
  }

  const goalSums = goals.flatMap((goal) => {
    const sum = money?.goals.find((one) => one.goalId === goal.id);
    return sum && (sum.total > 0 || sum.withoutCost > 0) ? [{ goal, sum }] : [];
  });
  return (
    <>
      <EarlyWarnings token={token} dreamId={dreamId} version={version} changedWith={steps} onPlanChanged={changed} />
      <Card component="section" aria-label={t('Money for this dream')} sx={{ mb: 2 }}>
        <CardContent sx={{ display: 'grid', gap: 1 }}>
          <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 700 }}>{t('Money for this dream')}</Typography>
          {failed && <LoadFailed text={t('The money of this dream could not be loaded.')} onRetry={() => void load()} />}
          {money && (
            <>
              <Typography variant="body2">
                {t('What the steps cost:')}{' '}<CostSum total={money.total} withoutCost={money.withoutCost} currency={money.currency} />
                {money.paid > 0 && ` · ${t('{amount} paid', { amount: formatMoney(money.paid, money.currency) })}`}
              </Typography>
              {money.withoutDate > 0 && (
                <Typography variant="body2" color="text.secondary">
                  {t('{amount} of this is for steps without a date, so no month counts it.', { amount: formatMoney(money.withoutDate, money.currency) })}
                </Typography>
              )}
              {goalSums.length > 1 && (
                <Box component="ul" aria-label={t('Cost of each goal')} sx={{ m: 0, pl: 2.5 }}>
                  {goalSums.map(({ goal, sum }) => (
                    <Typography key={goal.id} component="li" variant="body2" sx={{ overflowWrap: 'anywhere' }}>
                      {goal.title}{': '}<CostSum total={sum.total} withoutCost={sum.withoutCost} currency={money.currency} />
                    </Typography>
                  ))}
                </Box>
              )}
              <Typography variant="body2">
                {money.leftNow === null ? t('Say what you have set aside, and you see early when it will not be enough.')
                  : t('Left now: {amount}', { amount: formatMoney(money.leftNow, money.currency) })}
                {money.leftNow !== null && Boolean(money.moneyMonthly)
                  && ` · ${t('{amount} added each month', { amount: formatMoney(money.moneyMonthly ?? 0, money.currency) })}`}
              </Typography>
              <Box><Button variant="secondary" onClick={() => setEditing(true)}>{money.leftNow === null ? t('Add the money') : t('Change the money')}</Button></Box>
            </>
          )}
        </CardContent>
      </Card>
      {editing && money && (
        <DreamMoneyDialog token={token} dreamId={dreamId} money={money} onClose={() => setEditing(false)}
          onSaved={(saved) => { setMoney(saved); setVersion((current) => current + 1); }} />
      )}
    </>
  );
}
