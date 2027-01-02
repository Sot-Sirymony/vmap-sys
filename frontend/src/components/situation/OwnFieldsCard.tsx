import { useState } from 'react';
import Box from '@mui/material/Box';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import { Plus, X } from 'lucide-react';
import { saveSituationFields } from '../../api/situationApi';
import { ICON_SIZE } from '../../design/sizes';
import { useDialogAction } from '../../hooks/useDialogAction';
import { useI18n } from '../../i18n/I18nContext';
import type { Currency, CurrentSituation, SituationEffect, SituationField, SituationFieldType } from '../../types/situation';
import { Button } from '../common/Button';
import { Input } from '../common/Input';
import { Select } from '../common/Select';
import { MarkBoxes } from './MarkBoxes';
import { SituationCard } from './SituationCard';
import { CURRENCIES, EFFECTS, FIELD_TYPES, MAX_FIELDS, blankField } from './situationParts';

type OwnFieldsCardProps = { token: string; situation: CurrentSituation; onSaved: (situation: CurrentSituation) => void };

/** What a field starts with when its type changes, so a choice on the screen is a choice that is saved. */
const START_VALUE: Record<SituationFieldType, string> = { TEXT: '', NUMBER: '', MONEY: '', DATE: '', YES_NO: 'YES' };

/** V134 (FR-134-04): up to ten fields of the person's own. */
export function OwnFieldsCard({ token, situation, onSaved }: Readonly<OwnFieldsCardProps>) {
  const { t } = useI18n();
  const [start, setStart] = useState(situation.fields);
  const [fields, setFields] = useState(start);
  const [saved, setSaved] = useState(false);
  const action = useDialogAction();
  const change = (index: number, part: Partial<SituationField>) =>
    setFields((current) => current.map((field, at) => (at === index ? { ...field, ...part } : field)));

  async function save() {
    let answer: CurrentSituation | null = null;
    const done = await action.run(async () => {
      answer = await saveSituationFields(token, fields.filter((field) => field.name.trim() || field.value.trim()));
    }, t('Your own fields could not be saved.'));
    if (!done || !answer) return;
    const now = (answer as CurrentSituation).fields;
    setStart(now);
    setFields(now);
    setSaved(true);
    onSaved(answer);
  }

  return (
    <SituationCard title={t('Your own fields')} hint={t('Anything else that matters, such as "Driving licence" or "Money for tools".')}
      changed={JSON.stringify(fields) !== JSON.stringify(start)} saved={saved} action={action} onSave={() => void save()}>
      {fields.map((field, index) => (
        <Box key={field.id ?? `new-${index}`} role="group" aria-label={field.name || t('Field {number}', { number: index + 1 })}
          sx={{ display: 'grid', gap: 1, gridTemplateColumns: 'minmax(0, 1fr) auto', alignItems: 'start' }}>
          <Box sx={{ display: 'grid', gap: 1, gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))' } }}>
            <label>
              {t('Name of the field')}
              <Input value={field.name} maxLength={60} onChange={(event) => change(index, { name: event.target.value })} />
            </label>
            <label>
              {t('Type of the field')}
              <Select value={field.type} onChange={(event) => {
                const type = event.target.value as SituationFieldType;
                change(index, { type, value: START_VALUE[type], currency: type === 'MONEY' ? 'USD' : null });
              }}>
                {Object.entries(FIELD_TYPES).map(([type, label]) => <option key={type} value={type}>{t(label)}</option>)}
              </Select>
            </label>
            <FieldValue field={field} onChange={(part) => change(index, part)} />
            <label>
              {t('How does this affect your dreams?')}
              <Select value={field.effect} onChange={(event) => change(index, { effect: event.target.value as SituationEffect })}>
                {Object.entries(EFFECTS).map(([effect, label]) => <option key={effect} value={effect}>{t(label)}</option>)}
              </Select>
            </label>
            <Box sx={{ gridColumn: '1 / -1' }}>
              <MarkBoxes noAi={field.noAi} keepPrivate={field.keepPrivate} onChange={(marks) => change(index, marks)} />
            </Box>
          </Box>
          <IconButton aria-label={t('Remove {name}', { name: field.name || t('Field {number}', { number: index + 1 }) })}
            onClick={() => setFields(fields.filter((_field, at) => at !== index))}>
            <X size={ICON_SIZE.control} aria-hidden />
          </IconButton>
        </Box>
      ))}
      <Box>
        {fields.length < MAX_FIELDS
          ? <Button variant="text" startIcon={<Plus size={ICON_SIZE.control} aria-hidden />} onClick={() => setFields([...fields, blankField()])}>{t('Add a field')}</Button>
          : <Typography variant="body2" color="text.secondary">{t('You can have at most 10 fields of your own.')}</Typography>}
      </Box>
    </SituationCard>
  );
}

function FieldValue({ field, onChange }: Readonly<{ field: SituationField; onChange: (part: Partial<SituationField>) => void }>) {
  const { t } = useI18n();
  if (field.type === 'YES_NO') {
    return (
      <label>
        {t('Value')}
        <Select value={field.value} onChange={(event) => onChange({ value: event.target.value })}>
          <option value="YES">{t('Yes')}</option>
          <option value="NO">{t('No')}</option>
        </Select>
      </label>
    );
  }
  const input = (
    <label>
      {t('Value')}
      <Input type={field.type === 'DATE' ? 'date' : 'text'} inputMode={field.type === 'NUMBER' || field.type === 'MONEY' ? 'decimal' : undefined}
        value={field.value} maxLength={500} onChange={(event) => onChange({ value: event.target.value })} />
    </label>
  );
  if (field.type !== 'MONEY') return input;
  return (
    <Box sx={{ display: 'grid', gap: 1, gridTemplateColumns: 'minmax(0, 1fr) auto' }}>
      {input}
      <label>
        {t('Currency')}
        <Select value={field.currency ?? 'USD'} onChange={(event) => onChange({ currency: event.target.value as Currency })}>
          {CURRENCIES.map((currency) => <option key={currency} value={currency}>{currency}</option>)}
        </Select>
      </label>
    </Box>
  );
}
