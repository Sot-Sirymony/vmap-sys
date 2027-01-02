import type { ReactNode } from 'react';
import { tr } from '../../i18n/translate';
import type { EnergyDemand, Goal, ObstacleType, ScheduleMode, TaskItem, VisionStep } from '../../types/vision';
import { GAP_KINDS } from '../../utils/gapStep';
import { energyDemandLabels, obstacleTypeLabels, scheduleModeLabels } from '../../utils/enumLabels';
import { InlineEditText } from './InlineEditText';
import { PlannedWeekField } from '../tasks/PlannedWeekField';

/** `wide`: the value stands under its label, over the whole width. */
export type Row = { label: string; value: ReactNode; wide?: boolean };
/** V135: changes are kept with the record's other unsaved changes. */
type Change<T> = (changes: Partial<T>) => void;

/** A–Z, one letter, or nothing. */
export function rankInput(label: string, value: string | null | undefined, locked: boolean, onChange: (next: string | undefined) => void) {
  return (
    <input
      className="record-field-input record-field-input--short"
      aria-label={label}
      placeholder={tr('e.g. A')}
      value={value ?? ''}
      disabled={locked}
      onChange={(event) => onChange(event.target.value.slice(-1).toUpperCase().replace(/[^A-Z]/, '') || undefined)}
    />
  );
}

/**
 * BRD 47 (A-02, FR-47-12): the fields the Tree's edit forms had that the
 * record detail did not. The Tree now edits goals, steps and tasks here, so
 * nothing a person could change before is lost.
 */
export function goalExtraRows(goal: Goal, locked: boolean, change: Change<Goal>): Row[] {
  const rows: Row[] = [
    { label: tr('Rank'), value: rankInput(tr('Rank'), goal.letterRank, locked, (next) => change({ letterRank: next })) },
    {
      label: tr('Moonshot goal'),
      value: (
        <select className="record-field-input" aria-label={tr('Moonshot goal')} value={goal.moonshot ? 'yes' : 'no'} disabled={locked}
          onChange={(event) => change({ moonshot: event.target.value === 'yes' })}>
          <option value="no">{tr('No')}</option>
          <option value="yes">{tr('Yes')}</option>
        </select>
      ),
    },
  ];
  if (goal.moonshot) {
    rows.push({
      label: tr('Moonshot vision'),
      wide: true,
      value: <InlineEditText label={tr('Moonshot vision')} value={goal.moonshotVision ?? ''} readOnly={locked}
        onChange={(next) => change({ moonshotVision: next })} />,
    });
  }
  rows.push({
    label: tr('Target date scheduling'),
    value: (
      <select className="record-field-input" aria-label={tr('Target date scheduling')} value={goal.scheduleMode} disabled={locked}
        onChange={(event) => change({ scheduleMode: event.target.value as ScheduleMode })}>
        <option value="BOTTOM_UP">{scheduleModeLabels.BOTTOM_UP}</option>
        <option value="TOP_DOWN_FIXED">{scheduleModeLabels.TOP_DOWN_FIXED}</option>
      </select>
    ),
  });
  return rows;
}

/** V135 (FR-135-06): what a step still needs, in a card of its own; GapCard names the suggested helper. */
export function stepSupportRows(step: VisionStep, locked: boolean, change: Change<VisionStep>): Row[] {
  return [
    {
      label: tr('Kind of gap'),
      value: (
        <select className="record-field-input" aria-label={tr('Kind of gap')} value={step.gapKind ?? ''} disabled={locked}
          onChange={(event) => change({ gapKind: (event.target.value || null) as ObstacleType | null })}>
          <option value="">{tr('None')}</option>
          {GAP_KINDS.map((kind) => <option value={kind} key={kind}>{obstacleTypeLabels[kind]}</option>)}
        </select>
      ),
    },
    {
      label: tr('What is missing, and who or what could supply it?'),
      wide: true,
      value: <InlineEditText label={tr('What is missing, and who or what could supply it?')} value={step.resources ?? ''}
        readOnly={locked} placeholder={tr('Money, tools, skills, information, and who could help')}
        onChange={(next) => change({ resources: next })} />,
    },
  ];
}

export function taskExtraRows(task: TaskItem, locked: boolean, change: Change<TaskItem>): Row[] {
  return [
    { label: tr('Rank'), value: rankInput(tr('Rank'), task.letterRank, locked, (next) => change({ letterRank: next })) },
    {
      label: tr('Energy'),
      value: (
        <select className="record-field-input" aria-label={tr('Energy')} value={task.energyDemand ?? 'NEUTRAL'} disabled={locked}
          onChange={(event) => change({ energyDemand: event.target.value as EnergyDemand })}>
          {(Object.keys(energyDemandLabels) as EnergyDemand[]).map((value) => (
            <option value={value} key={value}>{energyDemandLabels[value]}</option>
          ))}
        </select>
      ),
    },
    // V68 GM-FR-02: Planned week.
    {
      label: tr('Planned week (optional)'),
      wide: true,
      value: <PlannedWeekField value={task.plannedWeek ?? ''} dueDate={task.dueDate} disabled={locked}
        onChange={(next) => change({ plannedWeek: next })} />,
    },
  ];
}
