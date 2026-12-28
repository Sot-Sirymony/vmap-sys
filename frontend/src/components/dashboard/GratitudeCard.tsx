import { FormEvent, useState } from 'react';
import { X } from 'lucide-react';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardHeader from '@mui/material/CardHeader';
import FormControl from '@mui/material/FormControl';
import IconButton from '@mui/material/IconButton';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { archiveGratitudeEntry, createGratitudeEntry } from '../../api/gratitudeEntryApi';
import type { DashboardGratitude, GratitudeCategory } from '../../types/vision';
import { gratitudeCategoryLabels } from '../../utils/enumLabels';
import { Button } from '../common/Button';
import { EmptyState } from '../common/EmptyState';
import { Input } from '../common/Input';
import { tr } from '../../i18n/translate';
import { ICON_SIZE } from '../../design/sizes';
import { useIsPhone } from '../../hooks/useScreenSize';
import { useSaveNumber } from '../../hooks/useSaveNumber';
import { failureText } from '../../utils/formErrors';

/**
 * FR-59.2: this week's count plus the 2-3 most recent entries, with a
 * quick-add action right on the card — the counterweight to a dashboard
 * that otherwise only tracks what's unfinished, blocked, or overdue.
 * Diagnostic only (BR-48): nothing here gates anything else.
 */
export function GratitudeCard({ token, gratitude, onChanged }: {
  token: string | null;
  gratitude?: DashboardGratitude;
  onChanged: () => void;
}) {
  const [category, setCategory] = useState<GratitudeCategory>('OTHER');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const saveNumber = useSaveNumber();
  const [error, setError] = useState('');
  const phone = useIsPhone();

  const countThisWeek = gratitude?.countThisWeek ?? 0;
  const recent = gratitude?.recent ?? [];

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!token || !description.trim()) {
      return;
    }
    setSaving(true);
    setError('');
    try {
      await createGratitudeEntry(token, { category, description: description.trim() }, saveNumber.of());
      saveNumber.renew();
      setDescription('');
      setCategory('OTHER');
      onChanged();
    } catch (saveError) {
      setError(failureText(saveError, tr('Unable to log this.')));
    } finally {
      setSaving(false);
    }
  }

  async function handleArchive(id: number) {
    if (!token) {
      return;
    }
    try {
      await archiveGratitudeEntry(token, id);
      onChanged();
    } catch (archiveError) {
      setError(archiveError instanceof Error ? archiveError.message : tr('Unable to remove this.'));
    }
  }

  const categoryField = (
    <FormControl size="small" sx={{ minWidth: 120, flex: { xs: 1, sm: 'none' } }}>
      <Select
        SelectDisplayProps={{ 'aria-label': tr('Category') }}
        value={category}
        onChange={(event) => setCategory(event.target.value as GratitudeCategory)}
      >
        {(Object.keys(gratitudeCategoryLabels) as GratitudeCategory[]).map((value) => (
          <MenuItem value={value} key={value}>{gratitudeCategoryLabels[value]}</MenuItem>
        ))}
      </Select>
    </FormControl>
  );
  const textField = (
    <Box sx={{ flex: { xs: '1 1 100%', sm: 1 }, minWidth: 180 }}>
      <Input
        value={description}
        onChange={(event) => setDescription(event.target.value)}
        placeholder={phone ? tr('What went well?') : tr('What are you grateful for?')}
        aria-label={tr('What are you grateful for?')}
      />
    </Box>
  );

  return (
    <Card>
      <CardHeader
        title={tr('Gratitude')}
        subheader={tr("{count} logged this week — what's already going well, not just what's unfinished", { count: countThisWeek })}
      />
      <CardContent>
        <Stack spacing={2}>
          <Box component="form" onSubmit={(event) => void handleSubmit(event)} sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
            {/* V89 (FR-89-21): on a phone the text comes first, on its own row. */}
            {phone ? <>{textField}{categoryField}</> : <>{categoryField}{textField}</>}
            {/* V78 (FR-78-08): the dashboard's one solid button is Start next task. */}
            <Button type="submit" variant="secondary" disabled={saving || !description.trim()}>
              {saving ? tr('Logging…') : tr('Log it')}
            </Button>
          </Box>
          {error && <Typography variant="body2" color="error">{error}</Typography>}
          {recent.length === 0 ? (
            <EmptyState>{tr('Nothing logged yet — the first entry starts the list.')}</EmptyState>
          ) : (
            <Stack spacing={1}>
              {recent.map((entry) => (
                <Stack key={entry.id} direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                  <Typography variant="body2" sx={{ flex: 1 }}>
                    <strong>{gratitudeCategoryLabels[entry.category]}</strong> — {entry.description}
                  </Typography>
                  <IconButton size="small" aria-label={tr('Remove')} onClick={() => void handleArchive(entry.id)}>
                    <X size={ICON_SIZE.inline} />
                  </IconButton>
                </Stack>
              ))}
            </Stack>
          )}
        </Stack>
      </CardContent>
    </Card>
  );
}
