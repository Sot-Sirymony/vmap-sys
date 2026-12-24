import { FormEvent, useState } from 'react';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import { updateStepPath } from '../../api/growthApi';
import { useI18n } from '../../i18n/I18nContext';
import type { VisionStep } from '../../types/vision';
import { mondayOf } from '../../utils/growthContent';
import { FormError } from '../common/FormError';
import { Button } from '../common/Button';
import { Modal } from '../common/Modal';
import { toFailure, type FormFailure } from '../../utils/formErrors';

/**
 * V66 (GS-FR-06, GS-FR-07, BR-07): a step's backup path, the sign that says
 * when to switch, which path is in use (Backup only once one is written) and
 * the week it is planned for (saved as that week's Monday).
 */
export function StepPathDialog({ token, step, onSaved, onClose }: {
  token: string;
  step: VisionStep;
  onSaved: () => void;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const [backupPath, setBackupPath] = useState(step.backupPath ?? '');
  const [switchTrigger, setSwitchTrigger] = useState(step.switchTrigger ?? '');
  const [activePath, setActivePath] = useState<'MAIN' | 'BACKUP'>(step.activePath === 'BACKUP' ? 'BACKUP' : 'MAIN');
  const [plannedWeek, setPlannedWeek] = useState(step.plannedWeek ?? '');
  const [error, setError] = useState<FormFailure | string>('');
  const [saving, setSaving] = useState(false);

  async function save(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      await updateStepPath(token, step.id, {
        backupPath: backupPath.trim(),
        switchTrigger: switchTrigger.trim(),
        activePath: backupPath.trim() ? activePath : 'MAIN',
        plannedWeek: plannedWeek ? mondayOf(plannedWeek) : '',
      });
      onSaved();
      onClose();
    } catch (failure) {
      setError(toFailure(failure, t('Unable to save.')));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={t('Backup path for "{title}"', { title: step.title })} onClose={onClose}>
      <Stack component="form" spacing={2} onSubmit={(event) => void save(event)} sx={{ pt: 1 }}>
        <TextField multiline minRows={2} label={t('Backup path')} value={backupPath}
          helperText={t('Another way to finish this step if the main way stalls.')}
          onChange={(event) => setBackupPath(event.target.value)} slotProps={{ htmlInput: { maxLength: 1000 } }} />
        <TextField label={t('Switch when')} value={switchTrigger}
          helperText={t('The sign that tells you to switch, for example "no reply in a week".')}
          onChange={(event) => setSwitchTrigger(event.target.value)} slotProps={{ htmlInput: { maxLength: 500 } }} />
        <TextField select label={t('Path in use')} value={backupPath.trim() ? activePath : 'MAIN'}
          onChange={(event) => setActivePath(event.target.value as 'MAIN' | 'BACKUP')}>
          <MenuItem value="MAIN">{t('Main path')}</MenuItem>
          <MenuItem value="BACKUP" disabled={!backupPath.trim()}>{t('Backup path')}</MenuItem>
        </TextField>
        <TextField type="date" label={t('Planned week')} value={plannedWeek}
          helperText={t('Any day of the week; it is saved as that week\'s Monday.')}
          onChange={(event) => setPlannedWeek(event.target.value)} slotProps={{ inputLabel: { shrink: true } }} />
        <FormError failure={error} />
        <Stack className="dialog-actions" direction="row" spacing={1}>
          <Button type="submit" disabled={saving}>{t('Save')}</Button>
          <Button variant="secondary" onClick={onClose}>{t('Cancel')}</Button>
        </Stack>
      </Stack>
    </Modal>
  );
}
