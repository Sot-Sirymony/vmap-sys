import { useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { getReminderExample, type ReminderExample } from '../../api/reminderDeviceApi';
import { useI18n } from '../../i18n/I18nContext';
import { Button } from '../common/Button';
import { Loading } from '../common/Loading';

/** V87 (FR-87-31): tomorrow's morning message in the person's language. Nothing is sent, and its buttons are words only. */
export function ReminderExampleDialog({ token, onClose }: { token: string; onClose: () => void }) {
  const { t } = useI18n();
  const [example, setExample] = useState<ReminderExample | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    getReminderExample(token).then(setExample)
      .catch((problem: unknown) => setError(problem instanceof Error ? problem.message : 'Unable to load the example.'));
  }, [token]);

  return (
    <Dialog open onClose={onClose} maxWidth="sm" fullWidth aria-labelledby="reminder-example-title">
      <DialogTitle id="reminder-example-title">{t("Tomorrow's morning message")}</DialogTitle>
      <DialogContent>
        {error && <Alert severity="error">{t(error)}</Alert>}
        {!example && !error && <Loading />}
        {example?.nothing && (
          <Typography>{t('Nothing would be sent tomorrow morning: no morning reminder is on, or there is nothing to say.')}</Typography>
        )}
        {example && !example.nothing && (
          <Stack spacing={1.5} lang={example.language} sx={{ overflowWrap: 'anywhere' }}>
            <Typography variant="subtitle1" component="h3">{example.subject}</Typography>
            <Typography>{example.greeting}</Typography>
            <Typography>{example.lead}</Typography>
            {example.sections.map((section, index) => (
              <Box key={section.heading ?? index}>
                {section.heading && <Typography variant="subtitle2" component="h4">{section.heading}</Typography>}
                {section.lines.map((line) => (
                  <Box key={line.text} sx={{ mt: 0.5 }}>
                    <Typography variant="body2">{line.text}</Typography>
                    {line.buttons.length > 0 && <Typography variant="caption" color="text.secondary">{line.buttons.join(' · ')}</Typography>}
                  </Box>
                ))}
              </Box>
            ))}
            <Typography color="text.secondary">{example.main}</Typography>
          </Stack>
        )}
        <Typography variant="caption" color="text.secondary" component="p" sx={{ mt: 2 }}>{t('This is only an example. Nothing was sent.')}</Typography>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2, '& .MuiButton-root': { minHeight: 44 } }}>
        <Button type="button" variant="secondary" onClick={onClose}>{t('Close')}</Button>
      </DialogActions>
    </Dialog>
  );
}
