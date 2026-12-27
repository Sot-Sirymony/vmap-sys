import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { shortDate } from '../../i18n/formatDate';
import { tr } from '../../i18n/translate';
import type { DailyPlanItem } from '../../types/vision';
import { Button } from '../common/Button';

export type LateGoal = { goalId: number; title: string; items: DailyPlanItem[] };

/** V112 (FR-112-17): the late items by goal, in the order they came in (oldest first). */
export function lateGoals(items: DailyPlanItem[]): LateGoal[] {
  const goals = new Map<number, LateGoal>();
  for (const item of items) {
    if (item.goalId === undefined) continue;
    const goal = goals.get(item.goalId) ?? { goalId: item.goalId, title: item.goalTitle ?? '', items: [] };
    goal.items.push(item);
    goals.set(item.goalId, goal);
  }
  return [...goals.values()];
}

function headline(goals: LateGoal[]): string {
  const n = goals.reduce((sum, goal) => sum + goal.items.length, 0);
  return goals.length === 1
    ? tr('{n} late items in 1 goal', { n })
    : tr('{n} late items in {goals} goals', { n, goals: goals.length });
}

/**
 * V112 (FR-112-17 to FR-112-21, D-112-2): one line for each goal with late
 * items, to move together, sort one by one or skip. A goal with one late item
 * goes straight to that item.
 */
export function CatchUpOverview({ goals, onTogether, onOneByOne, onSkip }: Readonly<{
  goals: LateGoal[];
  onTogether: (goal: LateGoal) => void;
  onOneByOne: (goal: LateGoal) => void;
  onSkip: (goal: LateGoal) => void;
}>) {
  return (
    <Stack spacing={2} sx={{ pt: 1 }} data-testid="catch-up-overview">
      <Typography variant="body1" aria-live="polite">{headline(goals)}</Typography>
      <Box component="ul" sx={{ m: 0, p: 0, listStyle: 'none' }}>
        {goals.map((goal) => {
          const one = goal.items.length === 1;
          const oldest = goal.items[0];
          return (
            <Box component="li" key={goal.goalId} sx={{ py: 1.5, borderTop: 1, borderColor: 'divider' }}>
              <Typography variant="subtitle2" component="h3" sx={{ overflowWrap: 'anywhere' }}>{goal.title}</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ overflowWrap: 'anywhere' }}>
                {one ? tr('1 late item') : tr('{count} late items', { count: goal.items.length })}
                {' · '}{tr('oldest: {title}, {date}', { title: oldest.title, date: shortDate(oldest.dueDate) })}
              </Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 1 }}>
                {!one && <Button variant="secondary" onClick={() => onTogether(goal)}>{tr('Move them together')}</Button>}
                <Button variant="secondary" onClick={() => onOneByOne(goal)}>{one ? tr('Sort it') : tr('One by one')}</Button>
                <Button variant="text" onClick={() => onSkip(goal)}>{tr('Skip')}</Button>
              </Box>
            </Box>
          );
        })}
      </Box>
    </Stack>
  );
}
