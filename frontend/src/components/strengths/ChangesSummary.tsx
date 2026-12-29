import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useI18n } from '../../i18n/I18nContext';
import type { StrengthsProfile, StrengthsProfileChange } from '../../types/vision';

type ChangesSummaryProps = { profile: StrengthsProfile; textOf: (change: StrengthsProfileChange) => string };

/** V134 (FR-134-33): since the last snapshot, what is new, which gaps are closed and which are still open. Words, no score. */
export function ChangesSummary({ profile, textOf }: Readonly<ChangesSummaryProps>) {
  const { t } = useI18n();
  const names = (type: StrengthsProfileChange['type'], kind: StrengthsProfileChange['kind']) => profile.changes
    .filter((change) => change.type === type && change.kind === kind).map((change) => change.description);
  const newGaps = names('ADDED', 'WEAKNESS');
  const stillOpen = [...profile.whatILack, ...profile.recordedOnly.filter((item) => item.kind === 'WEAKNESS')]
    .map((item) => item.description).filter((name) => !newGaps.includes(name));
  const groups = [
    { title: t('New strengths'), lines: names('ADDED', 'STRENGTH') },
    { title: t('Gaps that are closed, or not listed any more'), lines: names('REMOVED', 'WEAKNESS') },
    { title: t('Gaps still open'), lines: stillOpen },
    { title: t('New gaps'), lines: newGaps },
    { title: t('Other changes'), lines: profile.changes.filter((change) => change.type === 'CHANGED' || (change.type === 'REMOVED' && change.kind === 'STRENGTH')).map(textOf) },
  ].filter((group) => group.lines.length > 0);
  return (
    <Stack spacing={1}>
      {profile.changes.length === 0 && <Typography variant="body2" color="text.secondary">{t('Nothing has changed.')}</Typography>}
      {groups.map((group) => (
        <Box key={group.title}>
          <Typography variant="body2" sx={{ fontWeight: 600 }}>{group.title}</Typography>
          <Box component="ul" aria-label={group.title} sx={{ m: 0, pl: 2.5 }}>
            {group.lines.map((line, index) => <Typography component="li" variant="body2" key={`${line}-${index}`} sx={{ overflowWrap: 'anywhere' }}>{line}</Typography>)}
          </Box>
        </Box>
      ))}
    </Stack>
  );
}
