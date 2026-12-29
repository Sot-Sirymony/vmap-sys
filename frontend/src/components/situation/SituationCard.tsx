import type { FormEvent, ReactNode } from 'react';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import type { DialogAction } from '../../hooks/useDialogAction';
import { useI18n } from '../../i18n/I18nContext';
import { Button } from '../common/Button';
import { FormError } from '../common/FormError';

type SituationCardProps = {
  title: string;
  hint: string;
  /** Something is typed that is not saved. */
  changed: boolean;
  saved: boolean;
  action: DialogAction;
  onSave: () => void;
  children: ReactNode;
};

/** V134 (FR-134-01): one part of the page, with its own Save, so a long page is never lost as a whole. */
export function SituationCard({ title, hint, changed, saved, action, onSave, children }: Readonly<SituationCardProps>) {
  const { t } = useI18n();
  function submit(event: FormEvent) {
    event.preventDefault();
    if (changed && !action.running) onSave();
  }
  const state = changed ? t('Not saved yet') : saved && t('Saved');
  return (
    <Card component="section" aria-label={title}>
      <CardContent>
        <Typography variant="h6" component="h2">{title}</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>{hint}</Typography>
        <Stack component="form" spacing={2} noValidate onSubmit={submit}>
          {children}
          <FormError failure={action.failure} slow={action.slow} />
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Button type="submit" variant="secondary" disabled={!changed} busy={action.running}>{t('Save {part}', { part: title })}</Button>
            <Typography variant="body2" color="text.secondary" role="status">{state}</Typography>
          </Box>
        </Stack>
      </CardContent>
    </Card>
  );
}
