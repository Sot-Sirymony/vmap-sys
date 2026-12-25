import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardHeader from '@mui/material/CardHeader';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { tr } from '../../../i18n/translate';
import type { CoachParticipantDetail } from '../../../types/vision';
import { fearLikelihoodLabels } from '../../../utils/enumLabels';
import { adminDate } from '../../../utils/adminDate';
import { InnerBlockerCard } from '../../inner-blockers/InnerBlockerCard';

/** D-8: journals only when shared; otherwise one line that says so (FR-104-21, AC-104-09). */
export function JournalsCard({ detail }: Readonly<{ detail: CoachParticipantDetail }>) {
  if (!detail.journalsShared) {
    return (
      <Typography variant="body2" color="text.secondary">
        {tr('Journals are private. The participant can share them in their Account settings.')}
      </Typography>
    );
  }
  return (
    <Card component="section" aria-label={tr('Journals')}>
      <CardHeader title={tr('Journals')} />
      <CardContent>
        <Stack spacing={1.5}>
          <Typography variant="subtitle2">{tr('Fear log')}</Typography>
          {(detail.fearEntries ?? []).length === 0 && <Typography variant="body2">{tr('No fears written down yet.')}</Typography>}
          {(detail.fearEntries ?? []).map((entry) => (
            <Typography key={entry.id} variant="body2">
              {entry.fear} · {tr(fearLikelihoodLabels[entry.likelihood])} · {tr('First test: {text}', { text: entry.firstTest })}
            </Typography>
          ))}
          <Typography variant="subtitle2">{tr('Attitude history')}</Typography>
          {(detail.attitudeCheckIns ?? []).length === 0 && <Typography variant="body2">{tr('No check-ins yet.')}</Typography>}
          {(detail.attitudeCheckIns ?? []).slice(-14).reverse().map((checkIn) => (
            <Typography key={checkIn.id} variant="body2">
              {adminDate(checkIn.checkInDate)} · {(checkIn.score ? tr('{score} of 5', { score: checkIn.score }) : tr('No score'))}{checkIn.note ? ` · ${checkIn.note}` : ''}
            </Typography>
          ))}
          {/* V34 (D-34-11): inner blockers, read-only, only when journals are shared. */}
          <Typography variant="subtitle2">{tr('Inner blockers')}</Typography>
          {(detail.innerBlockers ?? []).length === 0 && <Typography variant="body2">{tr('No inner blockers yet.')}</Typography>}
          {(detail.innerBlockers ?? []).map((blocker) => <InnerBlockerCard key={blocker.id} blocker={blocker} />)}
        </Stack>
      </CardContent>
    </Card>
  );
}
