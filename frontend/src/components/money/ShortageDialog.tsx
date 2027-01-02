import { type FormEvent, useState } from 'react';
import { useNavigate } from 'react-router';
import Box from '@mui/material/Box';
import FormControlLabel from '@mui/material/FormControlLabel';
import MenuItem from '@mui/material/MenuItem';
import Radio from '@mui/material/Radio';
import RadioGroup from '@mui/material/RadioGroup';
import Select from '@mui/material/Select';
import Typography from '@mui/material/Typography';
import { saveStepCost } from '../../api/moneyApi';
import { archiveStep, getStep, updateStep } from '../../api/stepApi';
import { useDialogAction } from '../../hooks/useDialogAction';
import { useI18n } from '../../i18n/I18nContext';
import { formatMonth } from '../../i18n/formatDate';
import type { EarlyWarning, WarningItem } from '../../types/money';
import { formatMoney, readAmount } from '../../utils/money';
import { stepRequest } from '../../utils/entityRequests';
import { Button } from '../common/Button';
import { FormError } from '../common/FormError';
import { Input } from '../common/Input';
import { Modal } from '../common/Modal';
import { AmountField } from './AmountField';
import { movedDates } from './movedDates';
import { dayOf, warningText } from './warningTexts';

type ShortageDialogProps = {
  token: string;
  dreamId: number;
  warning: EarlyWarning;
  onChanged: () => Promise<void>;
  onClose: () => void;
};

type Way = 'MOVE' | 'COST' | 'HELP' | 'REMOVE' | 'OBSTACLE';

/** V134 (FR-134-30): what to do when the money runs short. Each choice is about one step, and nothing changes without a press. */
export function ShortageDialog({ token, dreamId, warning, onChanged, onClose }: Readonly<ShortageDialogProps>) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const action = useDialogAction();
  const currency = warning.currency ?? 'USD';
  const [item, setItem] = useState<WarningItem>(warning.items.find((one) => one.fitsFrom) ?? warning.items[0]);
  const [way, setWay] = useState<Way>('MOVE');
  const [date, setDate] = useState(item.fitsFrom ?? '');
  const [cost, setCost] = useState(String(item.cost ?? ''));
  const amount = readAmount(cost, currency);
  const ready = way === 'MOVE' ? date !== '' : way !== 'COST' || typeof amount === 'number';
  const { title } = warningText(warning, t);

  function choose(id: number) {
    const next = warning.items.find((one) => one.id === id) ?? item;
    setItem(next);
    setDate(next.fitsFrom ?? '');
    setCost(String(next.cost ?? ''));
  }

  async function act() {
    if (way === 'MOVE') {
      const step = await getStep(token, item.id);
      await updateStep(token, step.id, stepRequest({ ...step, ...movedDates(step, date) }));
    } else if (way === 'COST') {
      await saveStepCost(token, item.id, amount ?? null);
    } else {
      await archiveStep(token, item.id, false, t('The money was not enough.'));
    }
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!ready) return;
    if (way === 'HELP') {
      navigate(`/partners?${new URLSearchParams({ create: 'partner', supportType: 'FINANCIAL', relatedDreamId: String(dreamId), relatedStepId: String(item.id) })}`);
    } else if (way === 'OBSTACLE') {
      navigate(`/obstacles?${new URLSearchParams({ create: 'obstacle', stepId: String(item.id), title: t('Not enough money for {name}', { name: item.title }), type: 'MONEY' })}`);
    } else if (await action.run(act, t('The change could not be saved.'))) {
      onClose();
      await onChanged();
    }
  }

  const ways: [Way, string][] = [
    ['MOVE', t('Move this step to a later date')], ['COST', t('Change what it costs')], ['HELP', t('Ask somebody to help with money')],
    ['REMOVE', t('Archive this step')], ['OBSTACLE', t('Make it an obstacle')],
  ];
  const saveLabel = { MOVE: t('Move the step'), COST: t('Save the cost'), HELP: t('Add the person'), REMOVE: t('Archive the step'), OBSTACLE: t('Add the obstacle') }[way];
  return (
    <Modal title={t('What will you do?')} onClose={onClose} locked={action.locked}>
      <Box component="form" onSubmit={(event) => void save(event)} sx={{ display: 'grid', gap: 1.5, pt: 1 }}>
        <Typography variant="body2" sx={{ fontWeight: 600 }}>{title}</Typography>
        <Select size="small" fullWidth value={String(item.id)} SelectDisplayProps={{ 'aria-label': t('Step') }} onChange={(event) => choose(Number(event.target.value))}>
          {warning.items.map((one) => (
            <MenuItem key={one.id} value={String(one.id)}>{one.title}{' · '}{formatMoney(one.cost ?? 0, currency)}</MenuItem>
          ))}
        </Select>
        <RadioGroup aria-label={t('What will you do?')} value={way} onChange={(event) => setWay(event.target.value as Way)}>
          {ways.map(([value, label]) => <FormControlLabel key={value} value={value} control={<Radio size="small" />} label={label} />)}
        </RadioGroup>
        {way === 'MOVE' && (
          <>
            <Typography variant="body2" color="text.secondary">
              {item.fitsFrom ? t('From {month} the money is enough for it.', { month: formatMonth(dayOf(item.fitsFrom)) })
                : t('Moving only this step does not solve it.')}
            </Typography>
            <label>
              {t('New date')}
              <Input type="date" value={date} onChange={(event) => setDate(event.target.value)} />
            </label>
          </>
        )}
        {way === 'COST' && <AmountField label={t('Estimated cost')} value={cost} currency={currency} onChange={setCost} />}
        {way === 'REMOVE' && <Typography variant="body2" color="text.secondary">{t('Its tasks go with it. You can restore it later.')}</Typography>}
        <FormError failure={action.failure} slow={action.slow} />
        <Box className="dialog-actions" sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
          <Button type="submit" variant={way === 'REMOVE' ? 'danger' : 'primary'} disabled={!ready} busy={action.running}>{saveLabel}</Button>
          <Button variant="secondary" disabled={action.locked} onClick={onClose}>{t('Cancel')}</Button>
        </Box>
      </Box>
    </Modal>
  );
}
