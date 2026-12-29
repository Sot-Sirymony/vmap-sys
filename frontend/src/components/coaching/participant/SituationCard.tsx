import { useState } from 'react';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardHeader from '@mui/material/CardHeader';
import { getCoachSituation } from '../../../api/cohortApi';
import { useDialogAction } from '../../../hooks/useDialogAction';
import { tr } from '../../../i18n/translate';
import type { CoachSituation } from '../../../types/situation';
import { Button } from '../../common/Button';
import { FormError } from '../../common/FormError';
import { CoachSituationView } from '../../situation/CoachSituationView';

/** V134 (FR-134-34): opened with a press, so that the security log says when a coach really read it. */
export function SituationCard({ token, userId }: Readonly<{ token: string; userId: number }>) {
  const [view, setView] = useState<CoachSituation | null>(null);
  const action = useDialogAction({ keepsText: false });
  const open = () => action.run(async () => setView(await getCoachSituation(token, userId)), tr('This cannot be opened. The sharing may have stopped.'));
  return (
    <Card component="section" aria-label={tr('Situation today')}>
      <CardHeader title={tr('Situation today')} subheader={tr('What the participant chose to share with you, read-only')} />
      <CardContent sx={{ pt: 0 }}>
        {view ? <CoachSituationView view={view} /> : <Button variant="secondary" busy={action.running} onClick={() => void open()}>{tr('Open the situation')}</Button>}
        <FormError failure={action.failure} slow={action.slow} />
      </CardContent>
    </Card>
  );
}
