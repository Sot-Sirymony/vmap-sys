import { type FormEvent, useState } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { saveDreamMoney } from '../../api/moneyApi';
import { useDialogAction } from '../../hooks/useDialogAction';
import { useI18n } from '../../i18n/I18nContext';
import type { DreamMoney } from '../../types/money';
import type { Currency } from '../../types/situation';
import { readAmount } from '../../utils/money';
import { Button } from '../common/Button';
import { FormError } from '../common/FormError';
import { Modal } from '../common/Modal';
import { Select } from '../common/Select';
import { AmountField } from './AmountField';

type DreamMoneyDialogProps = {
  token: string;
  dreamId: number;
  money: DreamMoney;
  onSaved: (money: DreamMoney) => void;
  onClose: () => void;
};

const CURRENCIES: Currency[] = ['USD', 'KHR'];
const typed = (amount: number | null) => (amount === null ? '' : String(Math.max(0, amount)));

/** V134 (FR-134-27): the money set aside for a dream. The amount is what is left today, so the count starts again when it is saved. */
export function DreamMoneyDialog({ token, dreamId, money, onSaved, onClose }: Readonly<DreamMoneyDialogProps>) {
  const { t } = useI18n();
  const action = useDialogAction();
  const [currency, setCurrency] = useState(money.currency);
  const [left, setLeft] = useState(typed(money.leftNow));
  const [monthly, setMonthly] = useState(typed(money.moneyMonthly));
  const moneyLeft = readAmount(left, currency);
  const moneyMonthly = readAmount(monthly, currency);
  const ready = moneyLeft !== undefined && moneyMonthly !== undefined && (moneyLeft !== null || moneyMonthly === null);

  async function save(event: FormEvent) {
    event.preventDefault();
    if (moneyLeft === undefined || moneyMonthly === undefined || !ready) return;
    let saved: DreamMoney | null = null;
    if (await action.run(async () => { saved = await saveDreamMoney(token, dreamId, { currency, moneyLeft, moneyMonthly }); }, t('The money could not be saved.'))) {
      if (saved) onSaved(saved);
      onClose();
    }
  }

  return (
    <Modal title={t('Money for this dream')} onClose={onClose} locked={action.locked}>
      <Box component="form" onSubmit={(event) => void save(event)} sx={{ display: 'grid', gap: 1.5, pt: 1 }}>
        <Typography variant="body2" color="text.secondary">
          {t('Only money you set aside for this dream, not your savings. Only you see it: not your coach, and not a page you share.')}
        </Typography>
        <label>
          {t('Currency')}
          <Select value={currency} onChange={(event) => setCurrency(event.target.value as Currency)}>
            {CURRENCIES.map((one) => <option key={one} value={one}>{one}</option>)}
          </Select>
        </label>
        {currency !== money.currency && money.steps.length > 0 && (
          <Typography variant="body2">{t('The costs of your steps keep their numbers. They are not converted.')}</Typography>
        )}
        <AmountField label={t('Amount left today')} value={left} currency={currency} onChange={setLeft} />
        <AmountField label={t('Amount added each month (optional)')} value={monthly} currency={currency} onChange={setMonthly} />
        <FormError failure={action.failure} slow={action.slow} />
        <Box className="dialog-actions" sx={{ display: 'flex', gap: 1 }}>
          <Button type="submit" disabled={!ready} busy={action.running}>{t('Save')}</Button>
          <Button variant="secondary" disabled={action.locked} onClick={onClose}>{t('Cancel')}</Button>
        </Box>
      </Box>
    </Modal>
  );
}
