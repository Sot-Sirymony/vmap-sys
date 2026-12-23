import { useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardHeader from '@mui/material/CardHeader';
import { getPlanCapacity } from '../../api/aiPlanApi';
import { tr } from '../../i18n/translate';
import type { PlanCapacity } from '../../types/vision';
import { PlanHours } from '../plan-builder/PlanHours';

/** V76 (FR-76-34): the same hours and days as on When in Build my plan. */
export function PlanHoursCard({ token }: Readonly<{ token: string | null }>) {
  const [capacity, setCapacity] = useState<PlanCapacity | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (token) {
      getPlanCapacity(token).then(setCapacity)
        .catch((loadError: unknown) => setError(loadError instanceof Error ? tr(loadError.message) : tr('Unable to load your hours.')));
    }
  }, [token]);

  return (
    <Card>
      <CardHeader title={tr('Time for your plans')} subheader={tr('How much you can do in a week, so a plan that is too full is easy to see.')} />
      <CardContent>
        {error && <Alert severity="error">{error}</Alert>}
        {capacity && token && <PlanHours token={token} capacity={capacity} onSaved={setCapacity} />}
      </CardContent>
    </Card>
  );
}
