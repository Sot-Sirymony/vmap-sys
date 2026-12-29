import { FormEvent, type ReactNode, useEffect, useState } from 'react';
import Box from '@mui/material/Box';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import { Button } from '../common/Button';
import { Disclosure } from '../common/Disclosure';
import { Input } from '../common/Input';
import { Textarea } from '../common/Textarea';
import { useI18n } from '../../i18n/I18nContext';
import type { Relevance, SelfAssessmentItemRequest, SelfAssessmentSource, SituationLevel, StrengthKind } from '../../types/vision';
import { strengthKindLabels } from '../../utils/enumLabels';

export type StrengthFormValues = {
  kind: StrengthKind;
  description: string;
  evidence: string;
  relevance: Relevance;
  source: SelfAssessmentSource;
  outsideBy: string;
  outsideView: string;
  outsideAgrees: boolean | null;
  /** V134 (FR-134-18): set when the item comes from the comparison. */
  level?: SituationLevel;
};

export const EMPTY_STRENGTH_FORM: StrengthFormValues = {
  kind: 'STRENGTH',
  description: '',
  evidence: '',
  relevance: 'HIGH',
  source: 'MANUAL',
  outsideBy: '',
  outsideView: '',
  outsideAgrees: null,
};

type StrengthItemFormProps = {
  dreamId: number;
  initial: StrengthFormValues;
  editing: boolean;
  saving: boolean;
  /** V94: a save is running, so Cancel waits too. */
  locked?: boolean;
  /** V94: the reason the save was refused, shown above the buttons. */
  error?: ReactNode;
  onSubmit: (request: SelfAssessmentItemRequest) => void;
  onCancel: () => void;
};

/**
 * FR-79, FR-81 and FR-83, as changed by V79 (FR-79-07, D-79-1, D-79-2): one strength or gap. Only the text is
 * needed. The real example is optional, relevance is one "Matters a lot" tick, and someone else's view is folded
 * away; when given, it asks whether the user agrees so a difference can be flagged.
 */
export function StrengthItemForm({ dreamId, initial, editing, saving, locked = false, error, onSubmit, onCancel }: StrengthItemFormProps) {
  const { t } = useI18n();
  const [values, setValues] = useState<StrengthFormValues>(initial);
  const [viewOpen, setViewOpen] = useState(Boolean(initial.outsideView));

  useEffect(() => {
    setValues(initial);
    setViewOpen(Boolean(initial.outsideView));
  }, [initial]);

  const ready = Boolean(values.description.trim());
  const hasOutsideView = Boolean(values.outsideView.trim());
  // D-79-2: off keeps an older "matters some" or "matters little" as it was; a new one becomes "matters some".
  const offValue: Relevance = initial.relevance === 'HIGH' ? 'MEDIUM' : initial.relevance;

  function update<K extends keyof StrengthFormValues>(key: K, value: StrengthFormValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!ready) {
      return;
    }
    onSubmit({
      dreamId,
      kind: values.kind,
      description: values.description.trim(),
      evidence: values.evidence.trim(),
      relevance: values.relevance,
      source: values.source,
      level: values.level,
      outsideBy: hasOutsideView ? values.outsideBy.trim() : undefined,
      outsideView: hasOutsideView ? values.outsideView.trim() : undefined,
      outsideAgrees: hasOutsideView ? values.outsideAgrees : null,
    });
  }

  return (
    <Box component="form" onSubmit={handleSubmit} sx={{ display: 'grid', gap: 1.5 }}>
      <ToggleButtonGroup
        exclusive
        size="small"
        aria-label={t('Type')}
        value={values.kind}
        onChange={(_event, kind: StrengthKind | null) => kind && update('kind', kind)}
      >
        {(['STRENGTH', 'WEAKNESS'] as StrengthKind[]).map((kind) => (
          <ToggleButton value={kind} key={kind}>{t(strengthKindLabels[kind])}</ToggleButton>
        ))}
      </ToggleButtonGroup>
      <label>
        {values.kind === 'STRENGTH' ? t('What do you bring?') : t('What do you lack?')}
        <Input value={values.description} onChange={(event) => update('description', event.target.value)} maxLength={300} required />
      </label>
      <label>
        {t('One real example (optional)')}
        <Textarea value={values.evidence} onChange={(event) => update('evidence', event.target.value)}
          placeholder={t('When did this show? For example: led the team call when the system went down.')} />
      </label>
      <FormControlLabel
        control={<Checkbox checked={values.relevance === 'HIGH'} onChange={(event) => update('relevance', event.target.checked ? 'HIGH' : offValue)} />}
        label={t('Matters a lot to this dream')}
      />
      <Disclosure label={t("Someone else's view (optional)")} open={viewOpen} onToggle={setViewOpen}>
        <Typography variant="body2" color="text.secondary">{t('What has someone else said about this? Type it in yourself.')}</Typography>
        <label>
          {t('Who said it?')}
          <Input value={values.outsideBy} onChange={(event) => update('outsideBy', event.target.value)} maxLength={160} />
        </label>
        <label>
          {t('What did they say?')}
          <Textarea value={values.outsideView} onChange={(event) => update('outsideView', event.target.value)} />
        </label>
        {hasOutsideView && (
          <Box>
            <Typography variant="body2">{t('Do you agree with them?')}</Typography>
            <ToggleButtonGroup
              exclusive
              size="small"
              aria-label={t('Do you agree with them?')}
              value={values.outsideAgrees === null ? null : String(values.outsideAgrees)}
              onChange={(_event, value: string | null) => update('outsideAgrees', value === null ? null : value === 'true')}
            >
              <ToggleButton value="true">{t('Yes')}</ToggleButton>
              <ToggleButton value="false">{t('No')}</ToggleButton>
            </ToggleButtonGroup>
          </Box>
        )}
      </Disclosure>
      {error}
      <Box className="dialog-actions" sx={{ display: 'flex', gap: 1 }}>
        <Button type="submit" disabled={saving || !ready}>{saving ? t('Saving…') : editing ? t('Save changes') : t('Add')}</Button>
        <Button variant="secondary" disabled={locked} onClick={onCancel}>{t('Cancel')}</Button>
      </Box>
    </Box>
  );
}
