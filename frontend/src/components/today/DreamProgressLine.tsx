import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import Typography from '@mui/material/Typography';
import { getDashboardSummary } from '../../api/dashboardApi';
import { tr } from '../../i18n/translate';
import type { DashboardAreaProgress } from '../../types/vision';

/**
 * V71 (FR-71-09): one quiet line of progress at the bottom of Today, from the
 * dashboard's progress by vision area (no new API). Nothing shows when it
 * fails or there is no area yet.
 */
export function DreamProgressLine({ token }: Readonly<{ token: string }>) {
  const [areas, setAreas] = useState<DashboardAreaProgress[]>([]);
  useEffect(() => {
    let live = true;
    getDashboardSummary(token)
      .then((summary) => { if (live) setAreas(summary.visionAreaProgress ?? []); })
      .catch(() => { if (live) setAreas([]); });
    return () => { live = false; };
  }, [token]);
  if (areas.length === 0) return null;
  return (
    <Typography variant="body2" color="text.secondary" component="p" data-testid="dream-progress-line"
      sx={{ m: 0, pt: 2, borderTop: 1, borderColor: 'divider' }}>
      {tr('Progress by area:')}{' '}
      {areas.map((area) => `${area.name} ${Math.round(area.progress)}%`).join(' · ')}
      {' · '}<Link to="/vision-map">{tr('Open my plan')}</Link>
    </Typography>
  );
}
