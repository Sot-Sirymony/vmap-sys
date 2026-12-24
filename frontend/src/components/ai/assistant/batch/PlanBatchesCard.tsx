import { useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardHeader from '@mui/material/CardHeader';
import Typography from '@mui/material/Typography';
import { getPlanBatch, listPlanBatches } from '../../../../api/planBatchApi';
import { formatDate } from '../../../../i18n/formatDate';
import { tr } from '../../../../i18n/translate';
import type { PlanBatch } from '../../../../types/planBatch';
import { Button } from '../../../common/Button';
import { PlanBatchCard } from './PlanBatchCard';
import { putBatch, useBatch } from './planBatchStore';
import { batchTitle, progressText, STATE_WORDS } from './planBatchText';

/** V90 (FR-90-28): my batches of the last 30 days, under Account → AI. Hidden while there are none. */
export function PlanBatchesCard({ token }: { token: string | null }) {
  const [batches, setBatches] = useState<PlanBatch[]>([]);

  useEffect(() => {
    if (token) {
      listPlanBatches(token).then(setBatches).catch(() => setBatches([]));
    }
  }, [token]);

  if (!token || batches.length === 0) {
    return null;
  }
  return (
    <Card id="assistant-batches">
      <CardHeader
        title={tr('Changes made together')}
        subheader={tr('Changes you approved in one go in the last 30 days. Open one to see its rows, try failed ones again or undo them all.')}
      />
      <CardContent>
        <Box component="ul" sx={{ m: 0, p: 0, listStyle: 'none' }}>
          {batches.map((batch) => <BatchLine key={batch.id} token={token} given={batch} />)}
        </Box>
      </CardContent>
    </Card>
  );
}

function BatchLine({ token, given }: { token: string; given: PlanBatch }) {
  const batch = useBatch(token, given);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const title = batchTitle(batch);
  const regionId = `plan-batch-${batch.id}`;

  function handleToggle() {
    setOpen(!open);
    setError('');
    if (!open && batch.rows.length === 0) {
      getPlanBatch(token, batch.id).then(putBatch)
        .catch((loadError) => setError(loadError instanceof Error ? tr(loadError.message) : tr('Unable to load this.')));
    }
  }

  return (
    <Box component="li" sx={{ py: 1.5, borderBottom: 1, borderColor: 'divider', '&:last-child': { borderBottom: 0 } }}>
      <Box sx={{ display: 'flex', gap: 1, justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap' }}>
        <Box sx={{ minWidth: 0, flex: '1 1 220px' }}>
          <Typography variant="body2" sx={{ overflowWrap: 'anywhere' }}>{title}</Typography>
          <Typography variant="caption" color="text.secondary">
            {[formatDate(new Date(batch.createdAt)), batch.source === 'CONNECTOR' ? tr('From Claude') : tr('From the assistant'),
              tr(batch.undone ? 'Undone' : STATE_WORDS[batch.state]),
              batch.state === 'PLANNED' || batch.state === 'EXPIRED' ? null : progressText(batch)].filter(Boolean).join(' · ')}
          </Typography>
        </Box>
        <Button variant="text" aria-expanded={open} aria-controls={regionId} aria-label={`${open ? tr('Close') : tr('Open')}: ${title}`} onClick={handleToggle}>
          {open ? tr('Close') : tr('Open')}
        </Button>
      </Box>
      <Box id={regionId} sx={{ mt: open ? 1 : 0 }}>
        {open && error && <Alert severity="error">{error}</Alert>}
        {open && !error && <PlanBatchCard token={token} batch={batch} plain />}
      </Box>
    </Box>
  );
}
