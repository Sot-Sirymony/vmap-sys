import { Link } from 'react-router';
import Box from '@mui/material/Box';
import { tr } from '../../i18n/translate';
import type { GrowthDashboard } from '../../types/growth';
import { LAUNCH_STAGE_LABELS } from '../../utils/growthContent';
import { ProgressBar } from '../common/ProgressBar';

/** V102 (FR-102-16): the current dream, its launch stage and its goals, with the overall progress on the first screen. */
export function CurrentDream({ growth }: Readonly<{ growth: GrowthDashboard | null | undefined }>) {
  if (!growth) return null;
  const { currentDreamId, currentDreamTitle, launchStage } = growth;
  return (
    <Box sx={{ display: 'grid', gap: 0.5, mt: 1.5, pt: 1.5, borderTop: '1px solid var(--divider)', textAlign: 'left' }}>
      {currentDreamTitle ? (
        <>
          <Box component={Link} to={`/dreams/${currentDreamId}`} className="dash-link" sx={{ color: 'inherit', fontWeight: 600, overflowWrap: 'anywhere' }}>
            {tr('Current dream: {title}', { title: currentDreamTitle })}
          </Box>
          <Box component="span" sx={{ fontSize: 'var(--font-caption)', color: 'var(--text-secondary)' }}>
            {tr('{stage}: {done} of {total} goals done', { stage: tr(LAUNCH_STAGE_LABELS[launchStage.stage]), done: launchStage.goalsDone, total: launchStage.goalsTotal })}
          </Box>
          <ProgressBar value={launchStage.percent} />
        </>
      ) : (
        <span>
          {tr('No current dream yet')}{' '}
          <Link to="/dreams" className="dash-link">{tr('Choose your current dream')}</Link>
        </span>
      )}
    </Box>
  );
}
