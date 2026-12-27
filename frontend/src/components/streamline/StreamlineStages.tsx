import Box from '@mui/material/Box';
import Checkbox from '@mui/material/Checkbox';
import Chip from '@mui/material/Chip';
import FormControlLabel from '@mui/material/FormControlLabel';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import Alert from '@mui/material/Alert';
import { Button } from '../common/Button';
import { tr } from '../../i18n/translate';
import { surface } from '../../design/surface';
import type {
  AutomationChoice,
  RepeatCadence,
  RequirementSource,
  SpeedLever,
  StreamlineItem,
  StreamlineReview,
  StreamlineSimplify,
  StreamlineVerdict,
} from '../../types/streamline';
import {
  AUTOMATION_LABELS,
  CADENCE_LABELS,
  days,
  hours,
  LEVER_HINTS,
  LEVER_LABELS,
  SOURCE_LABELS,
  VERDICT_LABELS,
  WEEKDAY_NAMES,
  remindSummary,
} from './streamlineLabels';

/** The actions a stage panel can take; the page turns each into an API call. */
/** Each action may return a promise, so V30 "Apply all" can run them one after another (D-30-6). */
type Done = void | Promise<void>;

export type StageActions = {
  updateItem: (itemId: number, update: Parameters<typeof import('../../api/streamlineApi').updateStreamlineItem>[3]) => Done;
  bulkQuestion: (itemIds: number[], answers: { requirementSource?: RequirementSource; requirementOwner?: string; verdict?: StreamlineVerdict }) => Done;
  deleteItem: (item: StreamlineItem) => Done;
  restoreItem: (item: StreamlineItem) => Done;
  mergeItem: (item: StreamlineItem, targetItemId: number) => Done;
  simplify: (item: StreamlineItem, body: StreamlineSimplify) => Done;
  setTarget: (days: number) => Done;
  repeat: (item: StreamlineItem, cadence: RepeatCadence) => Done;
};

/** V46 (FR-46-09): a save that failed on one row, with a way to try it again. */
export type RowFailure = { message: string; retry: () => void };

type StageProps = {
  review: StreamlineReview;
  readOnly: boolean;
  actions: StageActions;
  partners: { id: number; name: string }[];
  /** V46 (FR-46-06): when set, only these items show (Show what's left). */
  only?: Set<number> | null;
  /** V46 (FR-46-09): failed saves, by item id, shown on their row. */
  errors?: Record<number, RowFailure>;
};

/** V46 (FR-46-06): the id a row is focused by when Done is refused. */
export function rowId(itemId: number): string {
  return `streamline-row-${itemId}`;
}

/** V46 (FR-46-06): the items to show, filtered to what is left when asked. */
function shownItems(items: StreamlineItem[], only: Set<number> | null | undefined): StreamlineItem[] {
  return only ? items.filter((item) => only.has(item.id)) : items;
}

/** V46 (FR-46-09): a failed save on its row: why, and Try again. The typed value stays in the field. */
function RowError({ failure }: { failure?: RowFailure }) {
  if (!failure) return null;
  return (
    <Alert severity="error" role="alert" action={<Button variant="secondary" onClick={failure.retry}>{tr('Try again')}</Button>}>
      {failure.message}
    </Alert>
  );
}

const rowSx = {
  display: 'grid',
  gap: 1,
  py: 1.25,
  borderTop: '1px solid var(--divider)',
  '&:first-of-type': { borderTop: 'none' },
} as const;

/** V45 (BR-45-03): a partner, mentor, coach or organisation must be a named person; yourself or "Not sure" need none. */
export function needsNamedOwner(source: RequirementSource | null | undefined): boolean {
  return !!source && source !== 'SELF' && source !== 'NOT_SURE';
}

/** V45 (FR-45-06): the marker for an owner that is a role or an organisation, not a person. Text, not colour only. */
function UnnamedChip({ item }: { item: StreamlineItem }) {
  if (!item.ownerUnnamed) return null;
  return <Chip size="small" variant="outlined" color="warning" label={tr('Unnamed owner')} data-testid={`unnamed-${item.code}`} />;
}

/** Items still in play: not cut, or cut and brought back. */
export function activeItems(review: StreamlineReview): StreamlineItem[] {
  return review.items.filter((item) => !item.archived);
}

function ItemTitle({ item }: { item: StreamlineItem }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1, flexWrap: 'wrap', minWidth: 0 }}>
      <Chip size="small" label={item.kind === 'STEP' ? tr('Step') : tr('Task')} variant="outlined" />
      <Typography component="span" variant="body2" sx={{ color: 'var(--text-secondary)' }}>{item.code}</Typography>
      <Typography component="span" variant="body1" sx={{ fontWeight: 600, overflowWrap: 'anywhere' }}>{item.title}</Typography>
    </Box>
  );
}

// ---------- Stage 1: question ----------

export function QuestionStage({ review, readOnly, actions, only, errors }: StageProps) {
  const items = activeItems(review);
  const shown = shownItems(items, only);
  const [selected, setSelected] = useState<number[]>([]);
  const [bulkSource, setBulkSource] = useState<RequirementSource | ''>('');
  const [bulkOwner, setBulkOwner] = useState('');
  const [bulkVerdict, setBulkVerdict] = useState<StreamlineVerdict | ''>('');
  const sources = SOURCE_LABELS();
  const verdicts = VERDICT_LABELS();
  const toggle = (id: number) => setSelected((current) => (current.includes(id) ? current.filter((value) => value !== id) : [...current, id]));
  const selectTasksOf = (stepId: number) =>
    setSelected((current) => Array.from(new Set([...current, ...items.filter((item) => item.parentStepId === stepId).map((item) => item.id)])));
  // V46 (FR-46-08): Myself needs no typed name; the server saves the user's own name.
  const bulkNeedsName = needsNamedOwner(bulkSource || null);

  return (
    <Box sx={{ display: 'grid', gap: 2 }}>
      {!readOnly && (
        <Box sx={{ ...surface('inset'), p: 1.5, display: 'grid', gap: 1 }} role="group" aria-label={tr('Answer several at once')}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
            <FormControlLabel
              control={
                <Checkbox
                  checked={selected.length > 0 && selected.length === items.length}
                  indeterminate={selected.length > 0 && selected.length < items.length}
                  onChange={(event) => setSelected(event.target.checked ? items.map((item) => item.id) : [])}
                />
              }
              label={tr('Select all ({count})', { count: items.length })}
            />
            <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
              {tr('{count} selected', { count: selected.length })}
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
            <TextField select size="small" label={tr('Verdict')} value={bulkVerdict} sx={{ minWidth: 150 }}
              onChange={(event) => setBulkVerdict(event.target.value as StreamlineVerdict)}>
              {(Object.keys(verdicts) as StreamlineVerdict[]).map((key) => <MenuItem key={key} value={key}>{verdicts[key]}</MenuItem>)}
            </TextField>
            <TextField select size="small" label={tr('Who asked for it')} value={bulkSource} sx={{ minWidth: 170 }}
              onChange={(event) => setBulkSource(event.target.value as RequirementSource)}>
              {(Object.keys(sources) as RequirementSource[]).map((key) => <MenuItem key={key} value={key}>{sources[key]}</MenuItem>)}
            </TextField>
            {bulkNeedsName && (
              <TextField size="small" label={tr("Person's name")} value={bulkOwner} onChange={(event) => setBulkOwner(event.target.value)} sx={{ minWidth: 140 }} />
            )}
            <Button
              variant="secondary"
              disabled={selected.length === 0 || (!bulkSource && !bulkVerdict)}
              onClick={() => {
                void actions.bulkQuestion(selected, {
                  requirementSource: bulkSource || undefined,
                  requirementOwner: bulkNeedsName && bulkOwner ? bulkOwner : undefined,
                  verdict: bulkVerdict || undefined,
                });
                setSelected([]);
              }}
            >
              {tr('Apply to selected')}
            </Button>
          </Box>
        </Box>
      )}
      <Box>
        {shown.map((item) => (
          <QuestionRow key={item.id} item={item} readOnly={readOnly} actions={actions} failure={errors?.[item.id]}
            selected={selected.includes(item.id)} onToggle={() => toggle(item.id)}
            onSelectTasks={item.kind === 'STEP' && items.some((other) => other.parentStepId === item.stepId) ? () => selectTasksOf(item.stepId as number) : undefined} />
        ))}
      </Box>
    </Box>
  );
}

/**
 * V46 (FR-46-07): the compact stage 1 row. The verdict comes first, then the
 * source; the person's name only when the source needs one (V45), with the
 * role tick box under it; "Why is it needed?" under Add a reason.
 */
function QuestionRow({ item, readOnly, actions, failure, selected, onToggle, onSelectTasks }: {
  item: StreamlineItem; readOnly: boolean; actions: StageActions; failure?: RowFailure;
  selected: boolean; onToggle: () => void; onSelectTasks?: () => void;
}) {
  const sources = SOURCE_LABELS();
  const verdicts = VERDICT_LABELS();
  const [whyOpen, setWhyOpen] = useState(!!item.whyNeeded);
  const named = needsNamedOwner(item.requirementSource);
  return (
    <Box sx={rowSx} id={rowId(item.id)} tabIndex={-1} data-testid={`question-${item.code}`}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, justifyContent: 'space-between', flexWrap: 'wrap' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, minWidth: 0 }}>
          {!readOnly && (
            <Checkbox checked={selected} onChange={onToggle} slotProps={{ input: { 'aria-label': tr('Select {code}', { code: item.code }) } }} />
          )}
          <ItemTitle item={item} />
          {/* V82 (FR-82-20): started from a Boil it down belief; the user answers it as any other. */}
          {item.fromGround && <Typography variant="caption" sx={{ fontWeight: 600, whiteSpace: 'nowrap' }} data-testid="from-ground">{tr('From Boil it down')}</Typography>}
        </Box>
        {!readOnly && onSelectTasks && <Button variant="secondary" onClick={onSelectTasks}>{tr('Select its tasks')}</Button>}
      </Box>
      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
        <ToggleButtonGroup exclusive size="small" value={item.verdict} disabled={readOnly} aria-label={tr('Verdict for {code}', { code: item.code })}
          onChange={(_, value: StreamlineVerdict | null) => value && void actions.updateItem(item.id, { verdict: value })}>
          {(Object.keys(verdicts) as StreamlineVerdict[]).map((key) => <ToggleButton key={key} value={key}>{verdicts[key]}</ToggleButton>)}
        </ToggleButtonGroup>
        <TextField select size="small" label={tr('Who asked for it')} value={item.requirementSource ?? ''} disabled={readOnly} sx={{ minWidth: 170 }}
          onChange={(event) => void actions.updateItem(item.id, { requirementSource: event.target.value as RequirementSource })}>
          {(Object.keys(sources) as RequirementSource[]).map((key) => <MenuItem key={key} value={key}>{sources[key]}</MenuItem>)}
        </TextField>
        {/* V45 (FR-45-06): a partner, mentor, coach or organisation is a named person, not a team or a role. */}
        {named && (
          <TextField size="small" label={tr("Person's name")} sx={{ minWidth: 180 }}
            key={`${item.id}-${item.requirementOwner ?? ''}`} defaultValue={item.requirementOwner ?? ''} disabled={readOnly}
            helperText={item.ownerUnnamed ? tr('Name needed: a role or organisation is not a person') : undefined}
            onBlur={(event) => event.target.value !== (item.requirementOwner ?? '') && void actions.updateItem(item.id, { requirementOwner: event.target.value })} />
        )}
        {!named && item.requirementSource === 'SELF' && item.requirementOwner && (
          <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>{tr('Saved as {name}', { name: item.requirementOwner })}</Typography>
        )}
      </Box>
      {named && (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
          <FormControlLabel
            control={<Checkbox size="small" checked={!!item.ownerUnnamed} disabled={readOnly}
              onChange={(event) => void actions.updateItem(item.id, { ownerUnnamed: event.target.checked })} />}
            label={tr('This is a role, not a person')}
          />
          <UnnamedChip item={item} />
        </Box>
      )}
      {whyOpen ? (
        <TextField size="small" label={tr('Why is it needed?')} defaultValue={item.whyNeeded ?? ''} disabled={readOnly} autoFocus={!item.whyNeeded && !readOnly}
          onBlur={(event) => event.target.value !== (item.whyNeeded ?? '') && void actions.updateItem(item.id, { whyNeeded: event.target.value })} />
      ) : !readOnly && (
        <Box><Button variant="secondary" onClick={() => setWhyOpen(true)} aria-label={tr('Add a reason for {code}', { code: item.code })}>{tr('Add a reason')}</Button></Box>
      )}
      <RowError failure={failure} />
    </Box>
  );
}

// ---------- Stage 2: delete ----------

export function DeleteStage({ review, readOnly, actions, only, errors }: StageProps) {
  // Not needed first, then Not sure; V45 (FR-45-07): an Unnamed owner is questioned like Not sure.
  const rank = (item: StreamlineItem) => (item.verdict === 'NOT_NEEDED' ? 0
    : item.verdict === 'NOT_SURE' || !item.verdict || item.ownerUnnamed || item.requirementSource === 'NOT_SURE' ? 1 : 2);
  const items = [...shownItems(activeItems(review), only)].sort((a, b) => rank(a) - rank(b));
  const cut = review.items.filter((item) => item.archivedAt && !item.archivedWithParent && item.decision !== 'KEEP');
  const verdicts = VERDICT_LABELS();
  return (
    <Box sx={{ display: 'grid', gap: 2 }}>
      <Box>
        {items.map((item) => (
          <DeleteRow key={item.id} item={item} review={review} readOnly={readOnly} actions={actions} failure={errors?.[item.id]} verdictLabel={item.verdict ? verdicts[item.verdict] : tr('No verdict')} />
        ))}
      </Box>
      {cut.length > 0 && (
        <Box sx={{ ...surface('inset'), p: 1.5 }} aria-label={tr('Cut in this review')} role="region">
          <Typography variant="subtitle2" sx={{ mb: 1 }}>{tr('Cut in this review ({count})', { count: cut.length })}</Typography>
          {cut.map((item) => (
            <Box key={item.id} sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, py: 0.5, flexWrap: 'wrap' }}>
              <Box sx={{ display: 'flex', gap: 1, alignItems: 'baseline', flexWrap: 'wrap' }}>
                <ItemTitle item={item} />
                <Chip size="small" label={item.decision === 'MERGE' ? tr('Combined') : tr('Deleted')} />
                {item.restoredAt && <Chip size="small" color="success" label={tr('Brought back')} />}
              </Box>
              {!readOnly && item.archived && review.status === 'OPEN' && (
                <Button variant="secondary" onClick={() => void actions.restoreItem(item)}>{tr('Restore')}</Button>
              )}
            </Box>
          ))}
        </Box>
      )}
    </Box>
  );
}

function DeleteRow({ item, review, readOnly, actions, verdictLabel, failure }: { item: StreamlineItem; review: StreamlineReview; readOnly: boolean; actions: StageActions; verdictLabel: string; failure?: RowFailure }) {
  const [mergeTarget, setMergeTarget] = useState('');
  const targets = activeItems(review).filter((other) => other.kind === item.kind && other.id !== item.id);
  const needsReason = item.decision === 'KEEP' && item.verdict === 'NOT_NEEDED';
  return (
    <Box sx={rowSx} id={rowId(item.id)} tabIndex={-1} data-testid={`delete-${item.code}`}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap', justifyContent: 'space-between' }}>
        <Box sx={{ display: 'flex', gap: 1, alignItems: 'baseline', flexWrap: 'wrap' }}>
          <ItemTitle item={item} />
          <Chip size="small" label={verdictLabel} variant={item.verdict === 'NEEDED' ? 'outlined' : 'filled'} />
          <UnnamedChip item={item} />
          {item.decision === 'KEEP' && <Chip size="small" label={tr('Kept')} />}
        </Box>
        {!readOnly && (
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
            {/* V113 (FR-113-27): an outline button; the item can be brought back. */}
            <Button variant="secondary" onClick={() => void actions.deleteItem(item)}>{tr('Delete')}</Button>
            <Button variant="secondary" onClick={() => void actions.updateItem(item.id, { keep: true })}>{tr('Keep')}</Button>
            {targets.length > 0 && (
              <>
                <TextField select size="small" label={tr('Combine with')} value={mergeTarget} sx={{ minWidth: 180 }}
                  onChange={(event) => setMergeTarget(event.target.value)}>
                  {targets.map((target) => <MenuItem key={target.id} value={String(target.id)}>{target.code} · {target.title}</MenuItem>)}
                </TextField>
                <Button variant="secondary" disabled={!mergeTarget} onClick={() => void actions.mergeItem(item, Number(mergeTarget))}>{tr('Combine')}</Button>
              </>
            )}
          </Box>
        )}
      </Box>
      {needsReason && (
        <TextField size="small" label={tr('Why keep it, if it is not needed?')} defaultValue={item.keepReason ?? ''} disabled={readOnly} required
          onBlur={(event) => event.target.value !== (item.keepReason ?? '') && void actions.updateItem(item.id, { keepReason: event.target.value })} />
      )}
      <RowError failure={failure} />
    </Box>
  );
}

// ---------- Stage 3: simplify ----------

export function SimplifyStage({ review, readOnly, actions, only, errors }: StageProps) {
  return (
    <Box sx={{ display: 'grid', gap: 2 }}>
      <BeforeAfter review={review} />
      <Box>
        {shownItems(activeItems(review), only).map((item) => (
          <SimplifyRow key={item.id} item={item} readOnly={readOnly} actions={actions} failure={errors?.[item.id]} />
        ))}
      </Box>
    </Box>
  );
}

function SimplifyRow({ item, readOnly, actions, failure }: { item: StreamlineItem; readOnly: boolean; actions: StageActions; failure?: RowFailure }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState(item.title);
  const [estimate, setEstimate] = useState(item.estimatedHours === null ? '' : String(item.estimatedHours));
  const [owner, setOwner] = useState('');
  const [markSimple, setMarkSimple] = useState(false);
  const [note, setNote] = useState(item.simplifyNote ?? '');
  return (
    <Box sx={rowSx} id={rowId(item.id)} tabIndex={-1} data-testid={`simplify-${item.code}`}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, flexWrap: 'wrap' }}>
        <Box sx={{ display: 'flex', gap: 1, alignItems: 'baseline', flexWrap: 'wrap' }}>
          <ItemTitle item={item} />
          <Typography component="span" variant="body2" sx={{ color: 'var(--text-secondary)' }}>{hours(item.estimatedHours)}</Typography>
          {item.simplified && <Chip size="small" color="success" label={tr('Simplified')} />}
        </Box>
        {!readOnly && <Button variant="secondary" onClick={() => setOpen((value) => !value)} aria-expanded={open}>{tr('Simplify')}</Button>}
      </Box>
      {item.simplifyNote && !open && <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>{item.simplifyNote}</Typography>}
      {open && !readOnly && (
        <Box component="form" sx={{ display: 'grid', gap: 1, gridTemplateColumns: { xs: '1fr', md: '2fr 1fr 1fr' } }}
          onSubmit={(event) => {
            event.preventDefault();
            void actions.simplify(item, {
              title: title !== item.title ? title : undefined,
              estimatedHours: estimate === '' ? undefined : Number(estimate),
              owner: owner || undefined,
              markSimple: markSimple || undefined,
              note,
            });
            setOpen(false);
          }}>
          <TextField size="small" label={tr('Simpler title or scope')} value={title} onChange={(event) => setTitle(event.target.value)} />
          <TextField size="small" label={tr('Estimate (hours)')} type="number" value={estimate} onChange={(event) => setEstimate(event.target.value)}
            slotProps={{ htmlInput: { min: 0, step: 0.5 } }} />
          <TextField size="small" label={tr('One owner, no hand-off')} value={owner} onChange={(event) => setOwner(event.target.value)} />
          <TextField size="small" label={tr('What you simplified')} value={note} onChange={(event) => setNote(event.target.value)} sx={{ gridColumn: { md: '1 / 3' } }} />
          {item.kind === 'STEP' && (
            <FormControlLabel control={<Checkbox checked={markSimple} onChange={(event) => setMarkSimple(event.target.checked)} />} label={tr('Now a simple step')} />
          )}
          <Box sx={{ gridColumn: '1 / -1' }}><Button type="submit" variant="secondary">{tr('Save')}</Button></Box>
        </Box>
      )}
      <RowError failure={failure} />
    </Box>
  );
}

export function BeforeAfter({ review }: { review: StreamlineReview }) {
  const { summary } = review;
  const cells: [string, string, string][] = [
    [tr('Steps'), String(summary.stepsBefore), String(summary.stepsAfter)],
    [tr('Tasks'), String(summary.tasksBefore), String(summary.tasksAfter)],
    [tr('Estimated hours'), hours(summary.hoursBefore), hours(summary.hoursAfter)],
  ];
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 1 }} role="group" aria-label={tr('Before and now')}>
      {cells.map(([label, before, after]) => (
        <Box key={label} sx={{ ...surface('inset'), p: 1.25 }}>
          <Typography variant="caption" sx={{ color: 'var(--text-secondary)', display: 'block' }}>{label}</Typography>
          <Typography variant="body1" sx={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>{before} → {after}</Typography>
        </Box>
      ))}
    </Box>
  );
}

// ---------- Stage 4: speed up ----------

export function SpeedStage({ review, readOnly, actions, only, errors }: StageProps) {
  const [target, setTarget] = useState(review.targetCycleDays === null ? '' : String(review.targetCycleDays));
  const levers = LEVER_LABELS();
  const hints = LEVER_HINTS();
  const items = [...shownItems(activeItems(review), only)].sort((a, b) =>
    (Number(b.cycleTimeDays ?? 0) + Number(b.waitingDays ?? 0) + Number(b.blockedDays ?? 0))
    - (Number(a.cycleTimeDays ?? 0) + Number(a.waitingDays ?? 0) + Number(a.blockedDays ?? 0)));
  const stats: [string, string][] = [
    [tr('Usual days from start to done'), review.currentCycleDays === null ? tr('Not enough finished tasks yet') : days(review.currentCycleDays)],
    [tr('Waiting, in total'), days(review.waitingDays)],
    [tr('Blocked, in total'), days(review.blockedDays)],
  ];
  return (
    <Box sx={{ display: 'grid', gap: 2 }}>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, minmax(0, 1fr))' }, gap: 1 }}>
        {stats.map(([label, value]) => (
          <Box key={label} sx={{ ...surface('inset'), p: 1.25 }}>
            <Typography variant="caption" sx={{ color: 'var(--text-secondary)', display: 'block' }}>{label}</Typography>
            <Typography variant="body1" sx={{ fontWeight: 600 }}>{value}</Typography>
          </Box>
        ))}
      </Box>
      <Box component="form" sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}
        onSubmit={(event) => { event.preventDefault(); if (target) void actions.setTarget(Number(target)); }}>
        <TextField size="small" type="number" label={tr('Target days from start to done')} value={target} disabled={readOnly}
          onChange={(event) => setTarget(event.target.value)} slotProps={{ htmlInput: { min: 0.1, step: 0.1 } }} />
        {!readOnly && <Button type="submit" variant="secondary" disabled={!target}>{tr('Set target')}</Button>}
      </Box>
      <Box>
        {items.map((item) => (
          <Box key={item.id} sx={rowSx} id={rowId(item.id)} tabIndex={-1} data-testid={`speed-${item.code}`}>
            <Box sx={{ display: 'flex', gap: 1, alignItems: 'baseline', flexWrap: 'wrap' }}>
              <ItemTitle item={item} />
              {item.kind === 'TASK' && (
                <Typography component="span" variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                  {tr('Took {took} · waiting {waiting} · blocked {blocked}', { took: days(item.cycleTimeDays), waiting: days(item.waitingDays), blocked: days(item.blockedDays) })}
                </Typography>
              )}
            </Box>
            <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap' }} role="group" aria-label={tr('Ways to speed up {code}', { code: item.code })}>
              {(Object.keys(levers) as SpeedLever[]).map((lever) => {
                const on = item.speedLevers.includes(lever);
                return (
                  <Chip key={lever} label={levers[lever]} title={hints[lever]} color={on ? 'primary' : 'default'} variant={on ? 'filled' : 'outlined'}
                    aria-pressed={on} disabled={readOnly}
                    onClick={readOnly ? undefined : () => void actions.updateItem(item.id, {
                      speedLevers: on ? item.speedLevers.filter((value) => value !== lever) : [...item.speedLevers, lever],
                    })} />
                );
              })}
            </Box>
            <RowError failure={errors?.[item.id]} />
          </Box>
        ))}
      </Box>
    </Box>
  );
}

// ---------- Stage 5: automate ----------

/** V32 D-32-9: how often a "Remind me" item reminds, saved as soon as it is chosen. */
function RemindFields({ item, actions, cadences }: { item: StreamlineItem; actions: StageActions; cadences: Record<RepeatCadence, string> }) {
  const cadence = item.remindCadence ?? 'WEEKLY';
  const weekdays = WEEKDAY_NAMES();
  return (
    <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }} role="group" aria-label={tr('Reminder for {code}', { code: item.code })}>
      <TextField select size="small" label={tr('Remind me how often')} value={cadence} sx={{ minWidth: 170 }}
        onChange={(event) => void actions.updateItem(item.id, { remindCadence: event.target.value as RepeatCadence })}>
        {(Object.keys(cadences) as RepeatCadence[]).map((key) => <MenuItem key={key} value={key}>{cadences[key]}</MenuItem>)}
      </TextField>
      {cadence === 'WEEKLY' && (
        <TextField select size="small" label={tr('On')} value={String(item.remindDay ?? 1)} sx={{ minWidth: 150 }}
          onChange={(event) => void actions.updateItem(item.id, { remindCadence: 'WEEKLY', remindDay: Number(event.target.value) })}>
          {weekdays.map((name, index) => <MenuItem key={name} value={String(index + 1)}>{name}</MenuItem>)}
        </TextField>
      )}
      {cadence === 'MONTHLY' && (
        <TextField select size="small" label={tr('Day of the month')} value={String(item.remindDay ?? 1)} sx={{ minWidth: 150 }}
          onChange={(event) => void actions.updateItem(item.id, { remindCadence: 'MONTHLY', remindDay: Number(event.target.value) })}>
          {Array.from({ length: 28 }, (_, index) => index + 1).map((day) => <MenuItem key={day} value={String(day)}>{day}</MenuItem>)}
        </TextField>
      )}
    </Box>
  );
}

export function AutomateStage({ review, readOnly, actions, partners, only, errors }: StageProps) {
  const labels = AUTOMATION_LABELS();
  const cadences = CADENCE_LABELS();
  const items = [...shownItems(activeItems(review), only)].sort((a, b) => Number(b.repeatCandidate) - Number(a.repeatCandidate));
  return (
    <Box sx={{ display: 'grid', gap: 0 }}>
      <Typography variant="body2" sx={{ color: 'var(--text-secondary)', mb: 1 }}>
        {tr('"Remind me" shows the item on your Today page on its days, and in your daily reminder email when reminders are on (Account settings). A repeating task is created by the app once the current one is due.')}
      </Typography>
      {items.map((item) => (
        <AutomateRow key={item.id} item={item} readOnly={readOnly} actions={actions} labels={labels} cadences={cadences} partners={partners} failure={errors?.[item.id]} />
      ))}
    </Box>
  );
}

function AutomateRow({ item, readOnly, actions, labels, cadences, partners, failure }: {
  item: StreamlineItem; readOnly: boolean; actions: StageActions; labels: Record<AutomationChoice, string>;
  cadences: Record<RepeatCadence, string>; partners: { id: number; name: string }[]; failure?: RowFailure;
}) {
  const [cadence, setCadence] = useState<RepeatCadence>('WEEKLY');
  return (
    <Box sx={rowSx} id={rowId(item.id)} tabIndex={-1} data-testid={`automate-${item.code}`}>
      <Box sx={{ display: 'flex', gap: 1, alignItems: 'baseline', flexWrap: 'wrap' }}>
        <ItemTitle item={item} />
        {item.repeatCandidate && <Chip size="small" color="primary" variant="outlined" label={tr('Done before: a repeat candidate')} />}
        {item.automation && <Chip size="small" label={labels[item.automation]} />}
        {item.repeatRuleId && <Chip size="small" color="success" label={tr('Repeats')} />}
        {item.automation === 'REMIND' && item.remindCadence && (
          <Chip size="small" variant="outlined" label={remindSummary(item.remindCadence, item.remindDay)} data-testid={`remind-${item.code}`} />
        )}
      </Box>
      {!readOnly && (
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
          {item.kind === 'TASK' && (
            <>
              <TextField select size="small" label={tr('How often')} value={cadence} onChange={(event) => setCadence(event.target.value as RepeatCadence)} sx={{ minWidth: 150 }}>
                {(Object.keys(cadences) as RepeatCadence[]).map((key) => <MenuItem key={key} value={key}>{cadences[key]}</MenuItem>)}
              </TextField>
              <Button variant="secondary" onClick={() => void actions.repeat(item, cadence)}>{tr('Make it repeat')}</Button>
            </>
          )}
          <Button variant="secondary" onClick={() => void actions.updateItem(item.id, { automation: 'REMIND' })}>{labels.REMIND}</Button>
          <TextField select size="small" label={labels.DELEGATE} value={item.delegatePartnerId ? String(item.delegatePartnerId) : ''} sx={{ minWidth: 220 }}
            onChange={(event) => void actions.updateItem(item.id, event.target.value === 'none'
              ? { automation: 'DELEGATE' }
              : { automation: 'DELEGATE', delegatePartnerId: Number(event.target.value) })}>
            <MenuItem value="none">{tr('No partner')}</MenuItem>
            {partners.map((partner) => <MenuItem key={partner.id} value={String(partner.id)}>{partner.name}</MenuItem>)}
          </TextField>
          <Button variant="secondary" onClick={() => void actions.updateItem(item.id, { automation: 'MANUAL' })}>{labels.MANUAL}</Button>
        </Box>
      )}
      {!readOnly && item.automation === 'REMIND' && <RemindFields item={item} actions={actions} cadences={cadences} />}
      <RowError failure={failure} />
    </Box>
  );
}
