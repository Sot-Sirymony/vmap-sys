import type { ReactNode } from 'react';
import { tr } from '../../i18n/translate';
import type { EnergyDemand, Goal, ObstacleType, ScheduleMode, TaskItem, VisionStep } from '../../types/vision';
import { GAP_KINDS } from '../../utils/gapStep';
import { energyDemandLabels, obstacleTypeLabels, scheduleModeLabels } from '../../utils/enumLabels';
import { suggestPartnerFor } from '../../utils/partnerSuggestion';
import { InlineEditText } from './InlineEditText';
import { PlannedWeekField } from '../tasks/PlannedWeekField';

type Row = { label: string; value: ReactNode };
type Save = (fn: () => Promise<void>) => () => void;

/** A–Z, one letter, or nothing. */
function rankInput(label: string, value: string | null | undefined, locked: boolean, onSave: (next: string | undefined) => void) {
  return (
    <input
      className="record-field-input record-field-input--short"
      aria-label={label}
      maxLength={1}
      placeholder={tr('e.g. A')}
      defaultValue={value ?? ''}
      key={`rank-${value ?? ''}`}
      disabled={locked}
      onChange={(event) => {
        event.target.value = event.target.value.slice(-1).toUpperCase().replace(/[^A-Z]/, '');
      }}
      onBlur={(event) => {
        const next = event.target.value || undefined;
        if ((next ?? '') !== (value ?? '')) onSave(next);
      }}
    />
  );
}

/**
 * BRD 47 (A-02, FR-47-12): the fields the Tree's edit forms had that the
 * record detail did not. The Tree now edits goals, steps and tasks here, so
 * nothing a person could change before is lost.
 */
export function goalExtraRows(goal: Goal, locked: boolean, save: Save, saveGoal: (changes: Partial<Goal>) => Promise<void>): Row[] {
  const rows: Row[] = [
    { label: tr('Rank'), value: rankInput(tr('Rank'), goal.letterRank, locked, (next) => save(() => saveGoal({ letterRank: next }))()) },
    {
      label: tr('Moonshot goal'),
      value: (
        <select className="record-field-input" aria-label={tr('Moonshot goal')} value={goal.moonshot ? 'yes' : 'no'} disabled={locked}
          onChange={(event) => save(() => saveGoal({ moonshot: event.target.value === 'yes' }))()}>
          <option value="no">{tr('No')}</option>
          <option value="yes">{tr('Yes')}</option>
        </select>
      ),
    },
  ];
  if (goal.moonshot) {
    rows.push({
      label: tr('Moonshot vision'),
      value: <InlineEditText label={tr('Moonshot vision')} value={goal.moonshotVision ?? ''} multiline readOnly={locked}
        onSave={(next) => saveGoal({ moonshotVision: next })} />,
    });
  }
  rows.push({
    label: tr('Target date scheduling'),
    value: (
      <select className="record-field-input" aria-label={tr('Target date scheduling')} value={goal.scheduleMode} disabled={locked}
        onChange={(event) => save(() => saveGoal({ scheduleMode: event.target.value as ScheduleMode }))()}>
        <option value="BOTTOM_UP">{scheduleModeLabels.BOTTOM_UP}</option>
        <option value="TOP_DOWN_FIXED">{scheduleModeLabels.TOP_DOWN_FIXED}</option>
      </select>
    ),
  });
  return rows;
}

export function stepExtraRows(step: VisionStep, locked: boolean, save: Save, saveStep: (changes: Partial<VisionStep>) => Promise<void>): Row[] {
  const helper = step.gapKind ? suggestPartnerFor(step.gapKind) : null;
  return [
    {
      label: tr('Owner'),
      value: (
        <input className="record-field-input" aria-label={tr('Owner')} defaultValue={step.owner} key={`owner-${step.owner}`} disabled={locked}
          onBlur={(event) => {
            const next = event.target.value.trim();
            if (next && next !== step.owner) save(() => saveStep({ owner: next }))();
            if (!next) event.target.value = step.owner;
          }} />
      ),
    },
    {
      label: tr('Kind of gap'),
      value: (
        <span className="record-complex">
          <select className="record-field-input" aria-label={tr('Kind of gap')} value={step.gapKind ?? ''} disabled={locked}
            onChange={(event) => save(() => saveStep({ gapKind: (event.target.value || null) as ObstacleType | null }))()}>
            <option value="">{tr('None')}</option>
            {GAP_KINDS.map((kind) => <option value={kind} key={kind}>{obstacleTypeLabels[kind]}</option>)}
          </select>
          {helper && <span className="record-hint">{tr('Suggested helper: {helper}', { helper: helper.label })}</span>}
        </span>
      ),
    },
    {
      label: tr('What is missing, and who or what could supply it?'),
      value: <InlineEditText label={tr('What is missing, and who or what could supply it?')} value={step.resources ?? ''} multiline
        readOnly={locked} placeholder={tr('Money, tools, skills, information, and who could help')}
        onSave={(next) => saveStep({ resources: next })} />,
    },
  ];
}

export function taskExtraRows(task: TaskItem, locked: boolean, save: Save, saveTask: (changes: Partial<TaskItem>) => Promise<void>): Row[] {
  return [
    { label: tr('Rank'), value: rankInput(tr('Rank'), task.letterRank, locked, (next) => save(() => saveTask({ letterRank: next }))()) },
    {
      label: tr('Energy'),
      value: (
        <select className="record-field-input" aria-label={tr('Energy')} value={task.energyDemand ?? 'NEUTRAL'} disabled={locked}
          onChange={(event) => save(() => saveTask({ energyDemand: event.target.value as EnergyDemand }))()}>
          {(Object.keys(energyDemandLabels) as EnergyDemand[]).map((value) => (
            <option value={value} key={value}>{energyDemandLabels[value]}</option>
          ))}
        </select>
      ),
    },
    // V68 GM-FR-02: Planned week, saved on each choice.
    {
      label: tr('Planned week (optional)'),
      value: <PlannedWeekField value={task.plannedWeek ?? ''} dueDate={task.dueDate} disabled={locked}
        onChange={(next) => save(() => saveTask({ plannedWeek: next }))()} />,
    },
  ];
}
