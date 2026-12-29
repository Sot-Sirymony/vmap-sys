import { type FormEvent, useState } from 'react';
import Box from '@mui/material/Box';
import { payStep } from '../../api/moneyApi';
import { useDialogAction } from '../../hooks/useDialogAction';
import { useI18n } from '../../i18n/I18nContext';
import type { StepCost } from '../../types/money';
import { localDateIso, personNow } from '../../utils/localDate';
import { readAmount } from '../../utils/money';
import { Button } from '../common/Button';
import { FormError } from '../common/FormError';
import { Input } from '../common/Input';
import { Modal } from '../common/Modal';
import { AmountField } from './AmountField';

/** V134 (FR-134-26): what a step really cost, filled in with the estimate, and when it was paid. */
export function PaidDialog({ token, cost, onPaid, onClose }: Readonly<{ token: string; cost: StepCost; onPaid: (cost: StepCost) => void; onClose: () => void }>) {
  const { t } = useI18n();
  const action = useDialogAction();
  const [text, setText] = useState(cost.estimatedCost === null ? '' : String(cost.estimatedCost));
  const [date, setDate] = useState(localDateIso(personNow()));
  const amount = readAmount(text, cost.currency);

  async function save(event: FormEvent) {
    event.preventDefault();
    if (typeof amount !== 'number' || !date) return;
    if (await action.run(async () => onPaid(await payStep(token, cost.stepId, amount, date)), t('The payment could not be saved.'))) {
      onClose();
    }
  }

  return (
    <Modal title={t('What did it really cost?')} onClose={onClose} locked={action.locked}>
      <Box component="form" onSubmit={(event) => void save(event)} sx={{ display: 'grid', gap: 1.5, pt: 1 }}>
        <AmountField label={t('Amount paid ({currency})', { currency: cost.currency })} value={text} currency={cost.currency} onChange={setText} />
        <label>
          {t('Paid on')}
          <Input type="date" value={date} max={localDateIso(personNow())} onChange={(event) => setDate(event.target.value)} />
        </label>
        <FormError failure={action.failure} slow={action.slow} />
        <Box className="dialog-actions" sx={{ display: 'flex', gap: 1 }}>
          <Button type="submit" disabled={typeof amount !== 'number' || !date} busy={action.running}>{t('Save')}</Button>
          <Button variant="secondary" disabled={action.locked} onClick={onClose}>{t('Cancel')}</Button>
        </Box>
      </Box>
    </Modal>
  );
}
