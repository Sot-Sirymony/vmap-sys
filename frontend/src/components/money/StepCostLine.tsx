import { useCallback, useEffect, useState } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { getStepCost, saveStepCost, undoStepPayment } from '../../api/moneyApi';
import { useDialogAction } from '../../hooks/useDialogAction';
import { useI18n } from '../../i18n/I18nContext';
import { formatDate } from '../../i18n/formatDate';
import type { StepCost } from '../../types/money';
import { formatMoney, readAmount } from '../../utils/money';
import { Button } from '../common/Button';
import { FormError } from '../common/FormError';
import { LoadFailed } from '../common/LoadFailed';
import { PaidDialog } from './PaidDialog';
import { dayOf } from './warningTexts';

/** V134 (FR-134-25, FR-134-26): what a step costs, on the owner's own page of the step. Empty means "not known", 0 means free. */
export function StepCostLine({ token, stepId, locked }: Readonly<{ token: string; stepId: number; locked: boolean }>) {
  const { t } = useI18n();
  const action = useDialogAction();
  const [cost, setCost] = useState<StepCost | null>(null);
  const [failed, setFailed] = useState(false);
  const [text, setText] = useState('');
  const [paying, setPaying] = useState(false);

  const show = useCallback((next: StepCost) => {
    setCost(next);
    setText(next.estimatedCost === null ? '' : String(next.estimatedCost));
  }, []);

  const load = useCallback(async () => {
    try {
      show(await getStepCost(token, stepId));
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, [token, stepId, show]);

  useEffect(() => {
    void load();
  }, [load]);

  if (failed) return <LoadFailed text={t('The cost could not be loaded.')} onRetry={() => void load()} />;
  if (!cost) return <span>…</span>;
  const typed = readAmount(text, cost.currency);

  function save() {
    if (typed !== undefined && cost && typed !== cost.estimatedCost) {
      void action.run(async () => show(await saveStepCost(token, stepId, typed)), t('The cost could not be saved.'));
    }
  }

  return (
    <Box sx={{ display: 'grid', gap: 0.5 }}>
      <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
        <input className="record-field-input" inputMode="decimal" aria-label={t('Estimated cost')} aria-invalid={typed === undefined} value={text}
          maxLength={16} disabled={locked} placeholder={t('Not known')} style={{ maxWidth: '9em' }}
          onChange={(event) => setText(event.target.value)} onBlur={save}
          onKeyDown={(event) => { if (event.key === 'Enter') save(); }} />
        <span>{cost.currency}</span>
        {!locked && cost.paidCost === null && <Button variant="text" onClick={() => setPaying(true)}>{t('Paid')}</Button>}
      </Box>
      {typed === undefined && (
        <Typography variant="caption" color="error">
          {cost.currency === 'USD' ? t('Use numbers, with at most two decimals.') : t('Use whole numbers.')}
        </Typography>
      )}
      {cost.paidCost !== null && cost.paidOn && (
        <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
          <Typography variant="body2">
            {t('Paid {amount} on {date}', { amount: formatMoney(cost.paidCost, cost.currency), date: formatDate(dayOf(cost.paidOn)) })}
          </Typography>
          {!locked && (
            <Button variant="text" disabled={action.running}
              onClick={() => void action.run(async () => show(await undoStepPayment(token, stepId)), t('The payment could not be taken back.'))}>
              {t('Undo the payment')}
            </Button>
          )}
        </Box>
      )}
      <FormError failure={action.failure} slow={action.slow} />
      {paying && <PaidDialog token={token} cost={cost} onPaid={show} onClose={() => setPaying(false)} />}
    </Box>
  );
}
