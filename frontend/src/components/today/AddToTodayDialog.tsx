import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { inViewOnly } from '../../utils/visibility';
import { X } from 'lucide-react';
import Autocomplete from '@mui/material/Autocomplete';
import Box from '@mui/material/Box';
import Checkbox from '@mui/material/Checkbox';
import Dialog from '@mui/material/Dialog';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Drawer from '@mui/material/Drawer';
import FormControlLabel from '@mui/material/FormControlLabel';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { listSteps } from '../../api/stepApi';
import { createTask } from '../../api/taskApi';
import { tr } from '../../i18n/translate';
import type { TaskItem, VisionStep } from '../../types/vision';
import { FormError } from '../common/FormError';
import { Button } from '../common/Button';
import { ICON_SIZE } from '../../design/sizes';
import { toFailure, type FormFailure } from '../../utils/formErrors';
import { useSaveNumber } from '../../hooks/useSaveNumber';
import { StillSaving } from '../common/StillSaving';

/** FR-55-09: the five most recently used steps come first. */
const RECENT = 5;

type Props = {
  token: string;
  today: string;
  /** The task's owner: "Me", the signed-in user's name. */
  owner: string;
  /** Steps of the items already on Today count as used most recently. */
  todayStepIds: number[];
  /** False when the Focus already holds three items. */
  canFocus: boolean;
  onAdded: (task: TaskItem, addToFocus: boolean) => Promise<void> | void;
  onClose: () => void;
};

type Option = { step: VisionStep; recent: boolean };

/**
 * V55 (FR-55-09, BR-55-10): Add to today in under 20 seconds. Title and step
 * are required (CLAUDE.md rule 4); the task is due today, owner Me, priority
 * Medium, Not Started, saved through the normal task API and its rules. A
 * bottom sheet on a phone, with the step search on top (FR-55-15).
 */
export function AddToTodayDialog({ token, today, owner, todayStepIds, canFocus, onAdded, onClose }: Readonly<Props>) {
  const phone = useMediaQuery('(max-width:599.95px)');
  const [steps, setSteps] = useState<VisionStep[] | null>(null);
  const [step, setStep] = useState<Option | null>(null);
  const [title, setTitle] = useState('');
  const [hours, setHours] = useState('');
  const [focus, setFocus] = useState(false);
  const [error, setError] = useState<FormFailure | string>('');
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState(false);
  const saveNumber = useSaveNumber();

  useEffect(() => {
    listSteps(token)
      .then((rows) => setSteps(inViewOnly(rows).filter((row) => !row.archived && row.status !== 'COMPLETED')))
      .catch((loadError: unknown) => {
        setSteps([]);
        setError(toFailure(loadError, tr('Unable to load your steps.')));
      });
  }, [token]);

  const options = useMemo<Option[]>(() => {
    if (!steps) return [];
    const onToday = new Set(todayStepIds);
    const byUse = [...steps].sort((a, b) => Number(onToday.has(b.id)) - Number(onToday.has(a.id))
      || (b.updatedAt ?? '').localeCompare(a.updatedAt ?? ''));
    const recent = new Set(byUse.slice(0, RECENT).map((row) => row.id));
    const rest = steps.filter((row) => !recent.has(row.id)).sort((a, b) => a.title.localeCompare(b.title));
    return [...byUse.slice(0, RECENT).map((row) => ({ step: row, recent: true })), ...rest.map((row) => ({ step: row, recent: false }))];
  }, [steps, todayStepIds]);

  const titleMissing = !title.trim();
  const stepMissing = !step;
  const hoursValue = hours.trim() ? Number(hours) : undefined;
  const hoursBad = hoursValue !== undefined && (!Number.isFinite(hoursValue) || hoursValue < 0 || hoursValue > 999);

  const save = () => {
    setTried(true);
    if (titleMissing || stepMissing || hoursBad) return;
    setSaving(true);
    setError('');
    createTask(token, {
      stepId: step.step.id,
      title: title.trim(),
      owner,
      priority: 'MEDIUM',
      dueDate: today,
      status: 'NOT_STARTED',
      progressPercent: 0,
      estimatedHours: hoursValue,
    }, saveNumber.of())
      .then((task) => onAdded(task, focus && canFocus))
      .then(onClose)
      .catch((saveError: unknown) => setError(toFailure(saveError, tr('Unable to save this.'))))
      .finally(() => setSaving(false));
  };

  const again = typeof error === 'object' && error.slow;

  const stepPicker = (
    <Autocomplete
      options={options}
      loading={steps === null}
      value={step}
      onChange={(_, value) => setStep(value)}
      groupBy={(option) => (option.recent ? tr('Recent steps') : tr('All steps'))}
      getOptionLabel={(option) => `${option.step.code} · ${option.step.title}`}
      isOptionEqualToValue={(a, b) => a.step.id === b.step.id}
      renderInput={(params) => (
        <TextField {...params} size="small" label={tr('Step')} required autoFocus={phone}
          error={tried && stepMissing} helperText={tried && stepMissing ? tr('Choose the step this belongs to.') : ' '} />
      )}
    />
  );

  const form: ReactNode = (
    <Stack spacing={1.5} sx={{ pt: 1 }} component="form" noValidate onSubmit={(event) => {
      event.preventDefault();
      save();
    }}>
      {phone && stepPicker}
      <TextField size="small" label={tr('Title')} required value={title} autoFocus={!phone}
        onChange={(event) => setTitle(event.target.value)} slotProps={{ htmlInput: { maxLength: 200 } }}
        error={tried && titleMissing} helperText={tried && titleMissing ? tr('Enter a title.') : ' '} />
      {!phone && stepPicker}
      <TextField size="small" type="number" label={tr('Estimated hours (optional)')} value={hours}
        onChange={(event) => setHours(event.target.value)} sx={{ maxWidth: 220 }}
        slotProps={{ htmlInput: { min: 0, max: 999, step: 0.25 } }}
        error={hoursBad} helperText={hoursBad ? tr('Enter hours between 0 and 999.') : ' '} />
      <FormControlLabel
        control={<Checkbox checked={focus && canFocus} disabled={!canFocus} onChange={(event) => setFocus(event.target.checked)} />}
        label={canFocus ? tr('Add to my focus') : tr('Your focus already has three items')}
      />
      <Typography variant="caption" color="text.secondary">{tr('Due today · owner: me · priority Medium')}</Typography>
      <FormError failure={error} />
      <Stack className="dialog-actions" direction="row" spacing={1} sx={{ justifyContent: 'flex-end', alignItems: 'center' }}>
        <StillSaving running={saving} />
        <Button variant="secondary" onClick={onClose}>{tr('Cancel')}</Button>
        <Button type="submit" disabled={saving}>{again ? tr('Try again') : tr('Add')}</Button>
      </Stack>
    </Stack>
  );

  const header = (
    <Box sx={{ display: 'flex', alignItems: 'center' }}>
      <Typography id="add-to-today-title" variant="h6" component="h2" sx={{ flex: 1 }}>{tr('Add to today')}</Typography>
      <IconButton aria-label={tr('Close')} onClick={onClose}><X size={ICON_SIZE.nav} /></IconButton>
    </Box>
  );

  if (phone) {
    return (
      <Drawer anchor="bottom" open onClose={onClose} slotProps={{ paper: { sx: { p: 2, maxHeight: '90vh' }, 'aria-labelledby': 'add-to-today-title' } }}>
        {header}
        {form}
      </Drawer>
    );
  }
  return (
    <Dialog open onClose={onClose} maxWidth="sm" fullWidth aria-labelledby="add-to-today-title">
      <DialogTitle component="div">{header}</DialogTitle>
      <DialogContent>{form}</DialogContent>
    </Dialog>
  );
}
