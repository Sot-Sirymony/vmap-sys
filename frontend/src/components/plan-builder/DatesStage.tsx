import { useState } from 'react';
import Box from '@mui/material/Box';
import FormControlLabel from '@mui/material/FormControlLabel';
import Switch from '@mui/material/Switch';
import Typography from '@mui/material/Typography';
import { tr } from '../../i18n/translate';
import type { Dream, PlanDraftContent } from '../../types/vision';
import { Button } from '../common/Button';
import { DateFlowViews, type DateFlow } from './DatePreview';
import { type DateRow, type DraftUpdate, moveRowParent, setRowDate } from './draftModel';
import { DateField } from './parts';
import { fieldId } from './problems';
import { day } from './TaskChips';

type Props = Readonly<{
  dream: Dream;
  rows: DateRow[];
  onChange: (update: DraftUpdate) => void;
  flow: DateFlow;
  today: string;
  onEditDream: () => void;
  /** Problems only, and the rows that were wrong when it was turned on: a row stays while it is being put right. */
  only: Set<string> | null;
  onOnly: (on: boolean) => void;
}>;

/**
 * V76 (FR-76-30 to FR-76-33): the first part of When. The dream, goals, steps
 * and tasks in order, each with its date, what is wrong with it and a fix.
 */
export function DatesStage({ dream, rows, onChange, flow, today, onEditDream, only, onOnly }: Props) {
  const fresh = rows.filter((row) => row.fresh);
  const dated = fresh.filter((row) => row.date).length;
  const wrong = fresh.filter((row) => row.trouble).length;
  const shown = only ? rows.filter((row) => row.trouble || only.has(row.key)) : rows;
  const dreamTrouble = !dream.targetDate ? tr('Your dream has no target date yet.')
    : dream.targetDate < today ? tr("Your dream's target date has passed.") : '';

  return (
    <Box component="section" aria-labelledby="pb-when-dates" sx={{ display: 'grid', gap: 1.5 }}>
      <Typography id="pb-when-dates" variant="subtitle1" component="h3">{tr('Dates')}</Typography>
      {fresh.length === 0 ? (
        <Typography variant="body2" color="text.secondary">{tr('Nothing new to date yet. Add goals, steps or tasks first.')}</Typography>
      ) : (
        <Box sx={{ display: 'flex', columnGap: 2, rowGap: 0.5, alignItems: 'center', flexWrap: 'wrap' }}>
          <Typography variant="body2" role="status">
            {wrong === 1 ? tr('{n} of {m} new items dated · 1 problem', { n: dated, m: fresh.length })
              : tr('{n} of {m} new items dated · {k} problems', { n: dated, m: fresh.length, k: wrong })}
          </Typography>
          {(wrong > 0 || only) && (
            <FormControlLabel control={<Switch size="small" checked={only !== null} onChange={(event) => onOnly(event.target.checked)} />}
              label={tr('Problems only')} />
          )}
        </Box>
      )}
      {wrong > 0 && (
        <Box sx={{ display: 'grid', gap: 0.5 }}>
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
            {dated < fresh.length && (
              <Button variant="secondary" disabled={flow.busy !== null} onClick={() => void flow.ask('FILL')}>{tr('Suggest dates')}</Button>
            )}
            <Button variant="secondary" disabled={flow.busy !== null} onClick={() => void flow.ask('FIX')}>{tr('Fix all ({k})', { k: wrong })}</Button>
          </Box>
          <Typography variant="caption" color="text.secondary">
            {tr('Suggest dates fills only empty dates. Fix all also moves the dates that do not fit. You see every change first.')}
          </Typography>
        </Box>
      )}
      <DateFlowViews flow={flow} />
      <Box component="ul" aria-label={tr('Dates of your plan')} sx={{ listStyle: 'none', m: 0, p: 0 }}>
        <Line level={0} kind={tr('Dream')} title={dream.title} date={dream.targetDate ?? null}>
          {dreamTrouble && <Trouble text={dreamTrouble}><Button variant="text" onClick={onEditDream}>{tr('Change it on Your dream')}</Button></Trouble>}
        </Line>
        {shown.map((row) => (
          <Row key={row.key} row={row} today={today} onChange={onChange} onMoveDream={flow.askDreamDate} />
        ))}
      </Box>
    </Box>
  );
}

const KIND = { GOAL: 'Goal', STEP: 'Step', TASK: 'Task' } as const;
const LEVEL = { GOAL: 0, STEP: 1, TASK: 2 } as const;

function Row({ row, today, onChange, onMoveDream }: Readonly<{
  row: DateRow;
  today: string;
  onChange: (update: DraftUpdate) => void;
  onMoveDream: (date: string) => void;
}>) {
  const set = (date: string | null) => onChange((current) => setRowDate(current, row, date));
  return (
    <Line level={LEVEL[row.kind]} kind={tr(KIND[row.kind])} title={row.title} after={row.after} date={row.date ?? null}
      field={row.fresh ? <DateField label={row.kind === 'TASK' ? 'Due date' : 'Target date'} id={fieldId(row.key, 'date')} value={row.date} onChange={set}
        name={row.title} /> : undefined}>
      {row.trouble && (
        <Trouble id={fieldId(row.key, 'conflict')} text={troubleText(row)}>
          {fixes(row, today, set, onChange, onMoveDream).map(([label, run]) => (
            <Button key={label} variant="secondary" onClick={run}>{label}</Button>
          ))}
        </Trouble>
      )}
    </Line>
  );
}

const PARENT_TEXT = {
  DREAM: "After its dream's date ({date}).", GOAL: "After this goal's date ({date}).", STEP: "After this step's date ({date}).",
} as const;

function troubleText({ trouble, after }: DateRow) {
  switch (trouble?.kind) {
    case 'NONE': return tr('No date yet.');
    case 'PAST': return tr('This date has passed.');
    case 'AFTER_PARENT': return tr(PARENT_TEXT[trouble.parent], { date: day(trouble.latest) });
    case 'BEFORE_WAITED': return tr('Before the step it waits for, "{step}" ({date}).', { step: after ?? '', date: day(trouble.earliest) });
    default: return '';
  }
}

function pick(row: DateRow) {
  const field = document.getElementById(fieldId(row.key, 'date')) as HTMLInputElement | null;
  field?.focus();
  try {
    field?.showPicker?.();
  } catch {
    // Some browsers open it only on the field itself; the field has focus.
  }
}

/** FR-76-31: the fixes of a row, the usual one first. */
function fixes(row: DateRow, today: string, set: (date: string) => void, onChange: (update: DraftUpdate) => void,
  onMoveDream: (date: string) => void): [string, () => void][] {
  const { trouble } = row;
  const choose: [string, () => void] = [tr('Pick a date'), () => pick(row)];
  switch (trouble?.kind) {
    case 'NONE': {
      const { use } = trouble;
      return use ? [[tr('Use {date}', { date: day(use) }), () => set(use)]] : [choose];
    }
    case 'PAST':
      return [...(trouble.canBeToday ? [[tr('Move to today'), () => set(today)] as [string, () => void]] : []), choose];
    case 'BEFORE_WAITED':
      return [[tr('Move to {date}', { date: day(trouble.earliest) }), () => set(trouble.earliest)]];
    case 'AFTER_PARENT': {
      const date = row.date as string;
      const own: [string, () => void] = trouble.latest >= today
        ? [tr('Move to {date}', { date: day(trouble.latest) }), () => set(trouble.latest)] : choose;
      if (!trouble.canMoveParent) {
        return [own];
      }
      return [own, trouble.parent === 'DREAM'
        ? [tr('Move the dream to {date}', { date: day(date) }), () => onMoveDream(date)]
        : [tr(trouble.parent === 'GOAL' ? 'Move the goal to {date}' : 'Move the step to {date}', { date: day(date) }),
          () => onChange((current) => moveRowParent(current, row, date))]];
    }
    default:
      return [];
  }
}

function Trouble({ id, text, children }: Readonly<{ id?: string; text: string; children: React.ReactNode }>) {
  return (
    <Box id={id} tabIndex={id ? -1 : undefined} sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap', mt: 0.5 }}>
      <Typography variant="body2" color="error">{text}</Typography>
      {children}
    </Box>
  );
}

/** One line of the outline. Without a field, the date is locked: the item is in the plan already. */
function Line({ level, kind, title, after, date, field, children }: Readonly<{
  level: 0 | 1 | 2;
  kind: string;
  title: string;
  after?: string;
  date: string | null;
  field?: React.ReactNode;
  children?: React.ReactNode;
}>) {
  const dream = kind === tr('Dream');
  return (
    <Box component="li" data-testid="date-row" sx={{ pl: { xs: level, sm: level * 2.5 }, py: 1, borderTop: level === 0 ? 1 : 0, borderColor: 'divider' }}>
      <Box sx={{ display: 'grid', columnGap: 2, rowGap: 0.75, gridTemplateColumns: { xs: '1fr', sm: 'minmax(0, 1fr) 180px' }, alignItems: 'center' }}>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="body2" sx={{ overflowWrap: 'anywhere', fontWeight: level === 0 ? 600 : 400 }}>{title.trim() || tr('Untitled')}</Typography>
          <Typography variant="caption" color="text.secondary" component="div" sx={{ overflowWrap: 'anywhere' }}>
            {kind}{after === undefined ? '' : ` · ${tr('after {step}', { step: after || tr('Untitled') })}`}
          </Typography>
        </Box>
        {field ?? (
          <Box>
            <Typography variant="body2" sx={{ fontVariantNumeric: 'tabular-nums' }}>{date ? day(date) : tr('No date')}</Typography>
            {!dream && (
              <Typography variant="caption" color="text.secondary" component="div">
                {tr('Already in your plan: change it on the Timeline after adding')}
              </Typography>
            )}
          </Box>
        )}
      </Box>
      {children}
    </Box>
  );
}
