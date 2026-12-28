import { useEffect, useState } from 'react';
import { Link as RouterLink } from 'react-router';
import MuiButton from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import { listFollowUpsDue } from '../../api/followUpsDueApi';
import { useRecordsChanged } from '../in-place/recordsChanged';
import { tr } from '../../i18n/translate';
import type { FollowUpDueRow } from '../../types/vision';

/** Where one request opens: its message, else its obstacle. */
function linkTo(row: FollowUpDueRow): string {
  if (row.messageId) {
    return `/communication?open=${row.messageId}&openKind=message`;
  }
  return row.obstacleId ? `/obstacles?open=${row.obstacleId}&openKind=obstacle` : '/communication?tab=follow-ups';
}

/**
 * V106 (FR-106-17, D-106-5): the due requests as one line on Today. It names the person, never the task (V102.1).
 * Nothing shows when nothing is due, and nothing shows in its place when it could not be loaded: Requests says so.
 */
export function DueRequestsLine({ token }: Readonly<{ token: string }>) {
  const [rows, setRows] = useState<FollowUpDueRow[]>([]);
  const load = () => {
    listFollowUpsDue(token).then((all) => setRows(all.filter((row) => row.type !== 'PARTNER'))).catch(() => setRows([]));
  };
  useEffect(load, [token]);
  useRecordsChanged(load);
  if (rows.length === 0) {
    return null;
  }
  const one = rows.length === 1 ? rows[0] : null;
  return (
    <Card component="section" aria-label={tr('Follow-ups due')}>
      <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
        <Typography variant="body2" sx={{ flex: 1 }}>
          {one ? tr('Follow up with {name}', { name: one.who || tr('them') }) : tr('{count} follow-ups are due', { count: rows.length })}
        </Typography>
        <MuiButton size="small" component={RouterLink} to={one ? linkTo(one) : '/communication?tab=follow-ups'}>{tr('Open')}</MuiButton>
      </CardContent>
    </Card>
  );
}
