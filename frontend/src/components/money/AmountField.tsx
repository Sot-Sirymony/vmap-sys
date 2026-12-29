import { useId } from 'react';
import Typography from '@mui/material/Typography';
import { useI18n } from '../../i18n/I18nContext';
import type { Currency } from '../../types/situation';
import { readAmount } from '../../utils/money';
import { Input } from '../common/Input';

type AmountFieldProps = {
  label: string;
  value: string;
  currency: Currency;
  onChange: (value: string) => void;
};

/** V134: an amount of money, with a word beside it when it cannot be read. */
export function AmountField({ label, value, currency, onChange }: Readonly<AmountFieldProps>) {
  const { t } = useI18n();
  const hint = useId();
  const wrong = readAmount(value, currency) === undefined;
  return (
    <label>
      {label}
      <Input inputMode="decimal" value={value} maxLength={16} aria-invalid={wrong} aria-describedby={wrong ? hint : undefined}
        onChange={(event) => onChange(event.target.value)} />
      {wrong && (
        <Typography id={hint} variant="caption" color="error" component="span">
          {currency === 'USD' ? t('Use numbers, with at most two decimals.') : t('Use whole numbers.')}
        </Typography>
      )}
    </label>
  );
}
