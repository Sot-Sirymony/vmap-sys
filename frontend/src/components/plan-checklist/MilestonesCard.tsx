import { FormEvent, useState } from 'react';
import { MoreHorizontal, Trophy } from 'lucide-react';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardHeader from '@mui/material/CardHeader';
import IconButton from '@mui/material/IconButton';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import MuiButton from '@mui/material/Button';
import { Button } from '../common/Button';
import { EmptyState } from '../common/EmptyState';
import { Input } from '../common/Input';
import { formatDate } from '../../i18n/formatDate';
import { tr } from '../../i18n/translate';
import type { Milestone, PlanItemRef } from '../../types/vision';
import { localDateIso } from '../../utils/localDate';
import { ICON_SIZE } from '../../design/sizes';

type Props = {
  dreamId: number;
  milestones: Milestone[];
  reachedGoals: PlanItemRef[];
  onAdd: (title: string, achievedOn: string) => Promise<void>;
  onRemove: (milestone: Milestone) => Promise<void>;
  onFocusCard: () => void;
};

const HIDDEN_KEY = (dreamId: number) => `vms-milestone-hidden-${dreamId}`;

function hiddenGoals(dreamId: number): number[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(HIDDEN_KEY(dreamId)) ?? '[]');
    return Array.isArray(value) ? value.filter((item): item is number => typeof item === 'number') : [];
  } catch {
    return [];
  }
}

/** A milestone date in the user's language (FR-54-14). */
export function milestoneDate(iso: string) {
  return formatDate(new Date(`${iso}T00:00:00`), { year: true });
}

/**
 * FR-74 with V54 (FR-54-14, FR-54-15): results reached on the way to a dream,
 * newest first, dates in the user's language, ⋯ → Remove with Undo, and a
 * suggestion for each goal of this dream that has been completed.
 */
export function MilestonesCard({ dreamId, milestones, reachedGoals, onAdd, onRemove, onFocusCard }: Props) {
  const [title, setTitle] = useState('');
  const [achievedOn, setAchievedOn] = useState(() => localDateIso());
  const [error, setError] = useState('');
  const [menu, setMenu] = useState<{ anchor: HTMLElement; milestone: Milestone } | null>(null);
  const [hidden, setHidden] = useState<number[]>(() => hiddenGoals(dreamId));

  const titles = new Set(milestones.map((milestone) => milestone.title.trim().toLowerCase()));
  const suggestions = reachedGoals.filter((goal) => !hidden.includes(goal.id) && !titles.has(goal.title.trim().toLowerCase()));
  const sorted = [...milestones].sort((left, right) => right.achievedOn.localeCompare(left.achievedOn));

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!title.trim()) return;
    setError('');
    try {
      await onAdd(title.trim(), achievedOn);
      setTitle('');
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : tr('Unable to save this milestone.'));
    }
  }

  async function remove(milestone: Milestone) {
    setMenu(null);
    setError('');
    try {
      await onRemove(milestone);
    } catch (removeError) {
      setError(removeError instanceof Error ? removeError.message : tr('Unable to remove this milestone.'));
    }
  }

  function notNow(goalId: number) {
    const next = [...hidden, goalId];
    setHidden(next);
    localStorage.setItem(HIDDEN_KEY(dreamId), JSON.stringify(next));
  }

  return (
    <Card onFocusCapture={onFocusCard}>
      <CardHeader title={tr('Milestones')} subheader={tr('Results you have reached on the way to this dream')} />
      <CardContent>
        <Stack spacing={1.5}>
          {suggestions.map((goal) => (
            <Box key={goal.id} sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap', p: 1, borderRadius: 'var(--style-radius-control)', bgcolor: 'action.hover' }}>
              <Trophy size={ICON_SIZE.control} aria-hidden />
              <Typography variant="body2" sx={{ flex: 1, minWidth: 180 }}>
                {goal.date
                  ? tr('Goal reached: {goal} · {date}', { goal: goal.title, date: milestoneDate(goal.date) })
                  : tr('Goal reached: {goal}', { goal: goal.title })}
              </Typography>
              <Button variant="secondary" onClick={() => { setTitle(goal.title); if (goal.date) setAchievedOn(goal.date); }}>
                {tr('Add as a milestone')}
              </Button>
              <MuiButton size="small" onClick={() => notNow(goal.id)}>{tr('Not now')}</MuiButton>
            </Box>
          ))}
          {sorted.length === 0 && <EmptyState>{tr('No milestones yet. Your first one goes here when you reach it.')}</EmptyState>}
          {sorted.length > 0 && (
            <Box component="ul" sx={{ m: 0, p: 0, listStyle: 'none', display: 'grid', gap: 0.5 }}>
              {sorted.map((milestone) => (
                <Box component="li" key={milestone.id} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Typography variant="body2" sx={{ flex: 1 }}>
                    <strong>{milestoneDate(milestone.achievedOn)}</strong> · {milestone.title}
                  </Typography>
                  <IconButton size="small" aria-label={tr('Actions for {title}', { title: milestone.title })}
                    onClick={(event) => setMenu({ anchor: event.currentTarget, milestone })}>
                    <MoreHorizontal size={ICON_SIZE.control} />
                  </IconButton>
                </Box>
              ))}
            </Box>
          )}
          <Menu anchorEl={menu?.anchor ?? null} open={menu !== null} onClose={() => setMenu(null)}>
            <MenuItem onClick={() => menu && void remove(menu.milestone)}>{tr('Remove')}</MenuItem>
          </Menu>
          <Box component="form" onSubmit={(event) => void submit(event)}
            sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', flexDirection: { xs: 'column', sm: 'row' } }}>
            <Box sx={{ flex: 1, minWidth: { sm: 180 } }}>
              <Input value={title} onChange={(event) => setTitle(event.target.value)} placeholder={tr('What did you reach?')} aria-label={tr('Milestone')} />
            </Box>
            <Input type="date" value={achievedOn} onChange={(event) => setAchievedOn(event.target.value)} aria-label={tr('Date reached')} required />
            <Button type="submit" variant="secondary" disabled={!title.trim()}>{tr('Add')}</Button>
          </Box>
          {error && <Typography role="alert" variant="body2" color="error">{error}</Typography>}
        </Stack>
      </CardContent>
    </Card>
  );
}
