import Box from '@mui/material/Box';
import Tooltip from '@mui/material/Tooltip';
import { Rocket, TriangleAlert } from 'lucide-react';
import { ICON_SIZE } from '../../design/sizes';
import { tr } from '../../i18n/translate';
import { moonshotViolet } from '../../theme';
import type { Goal } from '../../types/vision';

/** The marks beside a goal's title, the same in the list and on the board. */
export function GoalMarks({ goal }: Readonly<{ goal: Goal }>) {
  return (
    <>
      {goal.moonshot && (
        <Tooltip title={goal.moonshotVision || tr('Moonshot goal')} arrow>
          <Box component="span" sx={{ display: 'inline-flex', color: moonshotViolet }} role="img" aria-label={tr('Moonshot goal')}>
            <Rocket size={ICON_SIZE.control} />
          </Box>
        </Tooltip>
      )}
      {goal.scheduleOverrun && (
        <Tooltip title={goal.scheduleOverrunDetail || tr('A step runs past this goal\'s fixed target date.')} arrow>
          <Box component="span" sx={{ display: 'inline-flex', color: 'var(--palette-warning-dark)' }} role="img" aria-label={tr('Schedule overrun')}>
            <TriangleAlert size={ICON_SIZE.control} />
          </Box>
        </Tooltip>
      )}
    </>
  );
}
