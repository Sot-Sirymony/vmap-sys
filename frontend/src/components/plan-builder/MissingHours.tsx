import { useState } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { tr } from '../../i18n/translate';
import type { PlanDraftContent } from '../../types/vision';
import { Button } from '../common/Button';
import { type DraftUpdate, itemsWithoutHours, updateStep, updateTask } from './draftModel';
import { HoursChip } from './TaskChips';

/**
 * V76 (FR-76-37): Add hours on When opens Tasks with only the items that have
 * no estimate, steps without tasks included. A row stays once it has hours, so
 * it can be changed again.
 */
export function MissingHours({ content, onChange, onBack, onAll }: Readonly<{
  content: PlanDraftContent;
  onChange: (update: DraftUpdate) => void;
  onBack: () => void;
  onAll: () => void;
}>) {
  const [keys] = useState(() => new Set(itemsWithoutHours(content).map((item) => item.key)));
  const steps = content.goals.flatMap((goal) => goal.steps.map((step) => ({ goal, step })));
  const left = itemsWithoutHours(content).filter((item) => keys.has(item.key)).length;
  return (
    <Box sx={{ display: 'grid', gap: 1.5 }}>
      <Typography variant="body2" role="status">
        {left === 0 ? tr('Every item here has hours now.') : left === 1 ? tr('1 item has no hours. A rough guess is enough.')
          : tr('{count} items have no hours. A rough guess is enough.', { count: left })}
      </Typography>
      <Box component="ul" aria-label={tr('Items without hours')} sx={{ listStyle: 'none', m: 0, p: 0 }}>
        {steps.flatMap(({ goal, step }) => [
          ...(keys.has(step.key) ? [
            <Line key={step.key} title={step.title} kind={tr('Step')}>
              <HoursChip task={step} onChange={(patch) => onChange((current) => updateStep(current, goal.key, step.key, { estimatedHours: patch.estimatedHours }))} />
            </Line>] : []),
          ...step.tasks.filter((task) => keys.has(task.key)).map((task) => (
            <Line key={task.key} title={task.title} kind={`${tr('Task')}${step.title ? ` · ${step.title}` : ''}`}>
              <HoursChip task={task} onChange={(patch) => onChange((current) => updateTask(current, goal.key, step.key, task.key, patch))} />
            </Line>
          )),
        ])}
      </Box>
      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
        <Button variant="secondary" onClick={onBack}>{tr('Back to When')}</Button>
        <Button variant="text" onClick={onAll}>{tr('Show all tasks')}</Button>
      </Box>
    </Box>
  );
}

function Line({ title, kind, children }: Readonly<{ title: string; kind: string; children: React.ReactNode }>) {
  return (
    <Box component="li" sx={{ display: 'flex', gap: 1, alignItems: 'center', py: 1, borderTop: 1, borderColor: 'divider' }}>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="body2" sx={{ overflowWrap: 'anywhere' }}>{title.trim() || tr('Untitled')}</Typography>
        <Typography variant="caption" color="text.secondary" component="div" sx={{ overflowWrap: 'anywhere' }}>{kind}</Typography>
      </Box>
      {children}
    </Box>
  );
}
