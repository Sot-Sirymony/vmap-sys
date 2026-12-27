import Box from '@mui/material/Box';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import { tr } from '../../i18n/translate';
import type { ReportHealth } from '../../types/vision';
import { Button } from '../common/Button';
import { HealthBadge } from './ReportSummaryParts';

/** What each health means, in the words of the rules (ReportRules on the server). */
const MEANINGS: readonly [ReportHealth, string][] = [
  ['GREEN', 'No overdue work, no open blocker, and not behind schedule.'],
  ['AMBER', 'Overdue work, an open blocker, or more than 20 points behind schedule.'],
  ['RED', 'Overdue, or a blocked task or a critical blocker.'],
  ['DONE_OPEN_WORK', 'Completed, but tasks are still open.'],
  ['DONE', 'Completed, with no open work.'],
];

/** V125 FR-125-16: the five meanings, in a window over the page. */
export function HealthDefinitionsDialog({ onClose }: Readonly<{ onClose: () => void }>) {
  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm" aria-labelledby="health-definitions-title">
      <DialogTitle id="health-definitions-title">{tr('Health definitions')}</DialogTitle>
      <DialogContent>
        <Box component="dl" sx={{ m: 0, display: 'grid', gap: 1.5 }}>
          {MEANINGS.map(([health, meaning]) => (
            <Box key={health} sx={{ display: 'grid', gap: 0.5, justifyItems: 'start' }}>
              <dt><HealthBadge health={health} /></dt>
              <Box component="dd" sx={{ m: 0, fontSize: 'var(--font-body-sm)' }}>{tr(meaning)}</Box>
            </Box>
          ))}
        </Box>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button variant="secondary" autoFocus onClick={onClose}>{tr('Close')}</Button>
      </DialogActions>
    </Dialog>
  );
}
