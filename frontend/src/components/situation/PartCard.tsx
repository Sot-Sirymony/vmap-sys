import { useState } from 'react';
import Box from '@mui/material/Box';
import { saveSituationPart } from '../../api/situationApi';
import { useDialogAction } from '../../hooks/useDialogAction';
import { useI18n } from '../../i18n/I18nContext';
import type { CurrentSituation, SituationPart, SituationPartRequest, SituationTexts } from '../../types/situation';
import { Input } from '../common/Input';
import { Textarea } from '../common/Textarea';
import { EntryRows, type KnownPerson } from './EntryRows';
import { MarkBoxes } from './MarkBoxes';
import { SituationCard } from './SituationCard';
import { PARTS, hasText } from './situationParts';

const TEXTS: Record<SituationPart, (keyof SituationTexts)[]> = {
  WORK: ['roleTitle', 'organisation', 'roleSince', 'duties'],
  BACKGROUND: ['background'],
  SKILLS: [],
  RESOURCES: ['hoursPerWeek', 'tools', 'limits'],
};

function valuesOf(part: SituationPart, situation: CurrentSituation): SituationPartRequest {
  return {
    ...Object.fromEntries(TEXTS[part].map((key) => [key, situation[key]])),
    entries: situation.entries.filter((entry) => PARTS[part].kinds.includes(entry.kind)),
    noAi: situation.noAiParts.includes(part),
    keepPrivate: situation.privateParts.includes(part),
  };
}

type PartCardProps = {
  token: string;
  part: SituationPart;
  situation: CurrentSituation;
  people: KnownPerson[];
  onSaved: (situation: CurrentSituation) => void;
};

/** V134 (FR-134-01 to 03, FR-134-05): one part of My situation. It keeps what is typed while another part is saved. */
export function PartCard({ token, part, situation, people, onSaved }: Readonly<PartCardProps>) {
  const { t } = useI18n();
  const [start, setStart] = useState(() => valuesOf(part, situation));
  const [values, setValues] = useState(start);
  const [saved, setSaved] = useState(false);
  const action = useDialogAction();
  const changed = JSON.stringify(values) !== JSON.stringify(start);
  const set = (change: Partial<SituationPartRequest>) => setValues((current) => ({ ...current, ...change }));

  async function save() {
    let answer: CurrentSituation | null = null;
    const done = await action.run(async () => {
      answer = await saveSituationPart(token, part, { ...values, entries: values.entries.filter(hasText) });
    }, t('This part could not be saved.'));
    if (!done || !answer) return;
    const now = valuesOf(part, answer);
    setStart(now);
    setValues(now);
    setSaved(true);
    onSaved(answer);
  }

  const text = (key: 'duties' | 'background' | 'tools' | 'limits', label: string, max: number) => (
    <label>
      {label}
      <Textarea rows={3} value={values[key] ?? ''} maxLength={max} onChange={(event) => set({ [key]: event.target.value })} />
    </label>
  );

  return (
    <SituationCard title={t(PARTS[part].title)} hint={t(PARTS[part].hint)} changed={changed} saved={saved} action={action} onSave={() => void save()}>
      {part === 'WORK' && (
        <>
          <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(3, minmax(0, 1fr))' } }}>
            <label>
              {t('Current role')}
              <Input value={values.roleTitle ?? ''} maxLength={200} onChange={(event) => set({ roleTitle: event.target.value })} />
            </label>
            <label>
              {t('Company or organisation')}
              <Input value={values.organisation ?? ''} maxLength={200} onChange={(event) => set({ organisation: event.target.value })} />
            </label>
            <label>
              {t('Since')}
              <Input type="date" value={values.roleSince ?? ''} onChange={(event) => set({ roleSince: event.target.value || null })} />
            </label>
          </Box>
          {text('duties', t('Main duties'), 3000)}
        </>
      )}
      {part === 'BACKGROUND' && text('background', t('About you, in a few sentences'), 3000)}
      {part === 'RESOURCES' && (
        <>
          <label>
            {t('Hours a week for your plans')}
            <Input type="number" min={0.5} max={100} step={0.5} value={values.hoursPerWeek ?? ''}
              onChange={(event) => set({ hoursPerWeek: event.target.value === '' ? null : Number(event.target.value) })} />
          </label>
          {text('tools', t('Tools and equipment'), 2000)}
        </>
      )}
      {PARTS[part].kinds.map((kind) => (
        <EntryRows key={kind} kind={kind} entries={values.entries} people={people} onChange={(entries) => set({ entries })} />
      ))}
      {part === 'RESOURCES' && text('limits', t('What limits you'), 2000)}
      <MarkBoxes noAi={values.noAi} keepPrivate={values.keepPrivate} onChange={set} />
    </SituationCard>
  );
}
