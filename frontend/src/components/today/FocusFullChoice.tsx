import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { tr } from '../../i18n/translate';
import type { DailyPlanItem } from '../../types/vision';
import { Button } from '../common/Button';
import { itemKey } from './todayModel';

/**
 * V71 (FR-71-07, BR-71-06): a task to put in a Focus that already holds three.
 * Replace one, or keep the three. The wording is Plan my day's (FR-55-06).
 */
export function FocusFullChoice({ title, focus, busy, onReplace, onKeep }: Readonly<{
  title: string;
  focus: DailyPlanItem[];
  busy?: boolean;
  onReplace: (item: DailyPlanItem) => void;
  onKeep: () => void;
}>) {
  return (
    <Alert severity="info" role="alertdialog" aria-label={tr('Your top 3 is full')} data-testid="focus-full"
      action={<Button variant="text" disabled={busy} onClick={onKeep}>{tr('Keep my three')}</Button>}>
      <Typography variant="body2">
        {tr('Three things done well beat many half done, so your top 3 holds three. Replace one with "{title}"?', { title })}
      </Typography>
      <Stack direction="row" spacing={1} sx={{ mt: 1, flexWrap: 'wrap', rowGap: 1 }}>
        {focus.map((item) => (
          <Button key={itemKey(item)} variant="secondary" disabled={busy} onClick={() => onReplace(item)}>
            {tr('Replace "{title}"', { title: item.title })}
          </Button>
        ))}
      </Stack>
    </Alert>
  );
}
