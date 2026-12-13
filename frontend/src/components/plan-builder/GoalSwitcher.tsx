import type { ReactNode } from 'react';
import Box from '@mui/material/Box';
import MuiButton from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { tr } from '../../i18n/translate';
import type { DraftGoal } from '../../types/vision';

export type SwitcherGoal = { goal: DraftGoal; count: number; problems: number; done: boolean };

/**
 * V53 (FR-53-10, R-03 mitigation): Steps and Tasks show one goal at a time.
 * The switcher names the goal shown ("Goal 2 of 4 · 3 steps") and lists every
 * goal with its own mark, so nothing is out of sight for long.
 */
export function GoalSwitcher({ goals, activeKey, onChoose, countLabel, children }: {
  goals: SwitcherGoal[];
  activeKey: string;
  onChoose: (key: string) => void;
  /** "{count} step(s)" or "{count} task(s)". */
  countLabel: string;
  /** Extra actions, such as Suggest steps for all goals. */
  children?: ReactNode;
}) {
  const index = Math.max(0, goals.findIndex((item) => item.goal.key === activeKey));
  const active = goals[index];
  if (!active) {
    return null;
  }
  return (
    <Box component="nav" aria-label={tr('Goals')} sx={{ display: 'grid', gap: 1 }}>
      <Typography variant="body2" color="text.secondary" aria-live="polite">
        {tr('Goal {number} of {total}', { number: index + 1, total: goals.length })} · {tr(countLabel, { count: active.count })}
      </Typography>
      {goals.length > 1 && (
        <Box component="ol" sx={{ listStyle: 'none', m: 0, p: 0, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
          {goals.map((item, position) => {
            const current = item.goal.key === active.goal.key;
            const mark = item.problems > 0 ? tr('{count} to fix', { count: item.problems }) : item.done ? tr('Done') : tr('To do');
            return (
              <Box component="li" key={item.goal.key} sx={{ minWidth: 0 }}>
                <MuiButton size="small" variant={current ? 'contained' : 'outlined'} aria-current={current ? 'step' : undefined}
                  color={item.problems > 0 && !current ? 'warning' : 'primary'} onClick={() => onChoose(item.goal.key)}
                  sx={{ textTransform: 'none', maxWidth: { xs: '100%', sm: 280 }, justifyContent: 'flex-start' }}>
                  <Box component="span" sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {`${position + 1}. ${item.goal.title || tr('Untitled goal')}`}
                  </Box>
                  <Box component="span" sx={{ ml: 1, opacity: 0.8, whiteSpace: 'nowrap' }}>{`· ${mark}`}</Box>
                </MuiButton>
              </Box>
            );
          })}
        </Box>
      )}
      {children}
    </Box>
  );
}

/** The next goal's key, or null on the last one. */
export function nextGoalKey(goals: SwitcherGoal[], activeKey: string) {
  const index = goals.findIndex((item) => item.goal.key === activeKey);
  return index >= 0 && index < goals.length - 1 ? goals[index + 1].goal.key : null;
}
