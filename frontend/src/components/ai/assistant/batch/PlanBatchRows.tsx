import { useMemo, useState } from 'react';
import { Link as RouterLink } from 'react-router';
import Box from '@mui/material/Box';
import Checkbox from '@mui/material/Checkbox';
import Link from '@mui/material/Link';
import Typography from '@mui/material/Typography';
import { ICON_SIZE } from '../../../../design/sizes';
import type { StatusFamily } from '../../../../design/tokens';
import { tr } from '../../../../i18n/translate';
import type { PlanBatchRow, PlanBatchRowState } from '../../../../types/planBatch';
import { Button } from '../../../common/Button';
import { STATUS_ICONS } from '../../../common/StatusChip';
import { ASSISTANT_SETTINGS_PATH } from '../assistantPaths';
import { kindLabel, reasonText, rowKind, rowStateText } from './planBatchText';

/** Rows shown before "Show all": a long batch stays readable in the chat. */
export const FIRST_ROWS = 30;

const FAMILY: Record<PlanBatchRowState, StatusFamily> = {
  READY: 'idle', WAITING: 'idle', RUNNING: 'moving', RETRYING: 'waiting', DONE: 'done',
  SKIPPED: 'held', FAILED: 'blocked', UNTICKED: 'held', CANCELLED: 'held',
};

type Group = { key: string; label: string; roots: PlanBatchRow[]; all: PlanBatchRow[] };

type Tree = { groups: Group[]; children: Map<number, PlanBatchRow[]>; order: PlanBatchRow[] };

/** FR-90-07: rows by their new parent, and the rest by kind and the item they go under. */
export function treeOf(rows: PlanBatchRow[]): Tree {
  const known = new Set(rows.map((row) => row.row));
  const children = new Map<number, PlanBatchRow[]>();
  const groups = new Map<string, Group>();
  rows.forEach((row) => {
    if (row.parentRow !== null && row.parentRow !== row.row && known.has(row.parentRow)) {
      children.set(row.parentRow, [...(children.get(row.parentRow) ?? []), row]);
      return;
    }
    const key = `${row.action === 'ADD' ? 'ADD' : 'CHANGE'} ${row.kind} ${row.parent ?? ''}`;
    const label = row.parent ? tr('{kinds} in {parent}', { kinds: kindLabel(row.kind, true), parent: row.parent }) : kindLabel(row.kind, true);
    const group = groups.get(key) ?? { key, label, roots: [], all: [] };
    group.roots.push(row);
    groups.set(key, group);
  });
  const order: PlanBatchRow[] = [];
  const seen = new Set<number>();
  const walk = (row: PlanBatchRow, group: Group) => {
    if (seen.has(row.row)) {
      return;
    }
    seen.add(row.row);
    order.push(row);
    group.all.push(row);
    (children.get(row.row) ?? []).forEach((child) => walk(child, group));
  };
  groups.forEach((group) => group.roots.forEach((row) => walk(row, group)));
  return { groups: [...groups.values()], children, order };
}

/** FR-90-08: every row that needs this one, however deep. */
function below(tree: Tree, row: number): number[] {
  return (tree.children.get(row) ?? []).flatMap((child) => [child.row, ...below(tree, child.row)]);
}

type Props = {
  rows: PlanBatchRow[];
  /** The ticked rows while the person chooses; null once the batch was approved or ended. */
  ticked: ReadonlySet<number> | null;
  onTick: (ticked: Set<number>) => void;
  disabled: boolean;
  maxTries: number;
  label: string;
};

/** FR-90-07 to FR-90-09, FR-90-24: the rows of a batch as a tree, to tick before and to follow after. */
export function PlanBatchRows({ rows, ticked, onTick, disabled, maxTries, label }: Props) {
  const tree = useMemo(() => treeOf(rows), [rows]);
  const [showAll, setShowAll] = useState(false);
  const shown = useMemo(() => shownRows(tree, showAll), [tree, showAll]);

  function tick(numbers: number[], on: boolean) {
    const next = new Set(ticked);
    numbers.forEach((number) => (on ? next.add(number) : next.delete(number)));
    onTick(next);
  }

  /** A row brings its children with it, when it is unticked and when it is ticked again. */
  function handleRow(row: PlanBatchRow, on: boolean) {
    const family = new Set([row.row, ...below(tree, row.row)]);
    tick(tree.order.filter((each) => family.has(each.row) && (each.canTick || !on)).map((each) => each.row), on);
  }

  function renderRow(row: PlanBatchRow) {
    if (!shown.has(row.row)) {
      return null;
    }
    const kids = tree.children.get(row.row) ?? [];
    // FR-90-08: a row whose new parent is left out cannot be ticked alone.
    const parentOut = ticked !== null && row.parentRow !== null && rows.some((each) => each.row === row.parentRow && each.canTick)
      && !ticked.has(row.parentRow);
    return (
      <Box component="li" key={row.row} sx={{ listStyle: 'none' }}>
        <Line
          row={row}
          maxTries={maxTries}
          ticked={ticked === null ? null : ticked.has(row.row)}
          disabled={disabled || !row.canTick || parentOut}
          onChange={(on) => handleRow(row, on)}
        />
        {kids.some((kid) => shown.has(kid.row)) && (
          <Box component="ul" sx={{ m: 0, pl: { xs: 1.5, sm: 2.5 } }}>{kids.map(renderRow)}</Box>
        )}
      </Box>
    );
  }

  return (
    <Box role="group" aria-label={label} sx={{ display: 'grid', gap: 1, minWidth: 0 }}>
      {tree.groups.filter((group) => group.all.some((row) => shown.has(row.row))).map((group) => {
        const choices = group.all.filter((row) => row.canTick).map((row) => row.row);
        const on = ticked === null ? 0 : choices.filter((number) => ticked.has(number)).length;
        const name = tr('{group} ({count})', { group: group.label, count: group.roots.length });
        return (
          <Box key={group.key} sx={{ minWidth: 0 }}>
            {ticked !== null && choices.length > 1 ? (
              <Box component="label" sx={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}>
                <Checkbox
                  checked={on === choices.length}
                  indeterminate={on > 0 && on < choices.length}
                  disabled={disabled}
                  onChange={() => tick(choices, on !== choices.length)}
                />
                <Typography variant="subtitle2" component="span" sx={{ overflowWrap: 'anywhere' }}>{name}</Typography>
              </Box>
            ) : (
              <Typography variant="subtitle2" component="p" sx={{ overflowWrap: 'anywhere' }}>{name}</Typography>
            )}
            <Box component="ul" sx={{ m: 0, p: 0 }}>{group.roots.map(renderRow)}</Box>
          </Box>
        );
      })}
      {shown.size < rows.length && (
        <Box>
          <Button variant="text" onClick={() => setShowAll(true)}>{tr('Show all {count} rows', { count: rows.length })}</Button>
        </Box>
      )}
    </Box>
  );
}

/** The first rows, every row that needs the person, and the parents that lead to them. */
function shownRows(tree: Tree, all: boolean): Set<number> {
  const parentOf = new Map(tree.order.map((row) => [row.row, row.parentRow]));
  const shown = new Set<number>();
  tree.order.forEach((row, index) => {
    if (all || index < FIRST_ROWS || row.failureKind !== null) {
      for (let at: number | null | undefined = row.row; at !== null && at !== undefined && parentOf.has(at) && !shown.has(at); at = parentOf.get(at)) {
        shown.add(at);
      }
    }
  });
  return shown;
}

type LineProps = {
  row: PlanBatchRow;
  maxTries: number;
  ticked: boolean | null;
  disabled: boolean;
  onChange: (on: boolean) => void;
};

function Line({ row, maxTries, ticked, disabled, onChange }: LineProps) {
  const Icon = STATUS_ICONS[FAMILY[row.state]];
  // FR-90-09: an archive row while its box is off says which box to tick.
  const boxOff = row.failureKind === 'NOT_ALLOWED' && (row.action === 'ARCHIVE' || row.action === 'RESTORE');
  const text = (
    <Box component="span" sx={{ display: 'grid', minWidth: 0, overflowWrap: 'anywhere' }}>
      <Typography variant="body2" component="span">{[row.target, row.title].filter(Boolean).join(' ') || rowKind(row)}</Typography>
      <Typography variant="caption" color="text.secondary" component="span">{describe(row)}</Typography>
    </Box>
  );
  return (
    <Box sx={{ py: 0.5 }}>
      {ticked !== null && row.canTick ? (
        <Box component="label" sx={{ display: 'flex', alignItems: 'center', cursor: disabled ? 'default' : 'pointer' }}>
          <Checkbox checked={ticked} disabled={disabled} onChange={(event) => onChange(event.target.checked)} />
          {text}
        </Box>
      ) : (
        <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-start' }}>
          <Box component="span" aria-hidden="true" sx={{ color: `var(--st-${FAMILY[row.state]})`, display: 'inline-flex', pt: 0.25, flexShrink: 0 }}>
            <Icon size={ICON_SIZE.inline} />
          </Box>
          <Box sx={{ minWidth: 0 }}>
            {text}
            <Typography variant="caption" component="span" sx={{ display: 'block' }}>
              {ticked === null || row.failureKind === null ? rowStateText(row, maxTries) : tr('Left out')}
              {row.code && (
                <>
                  {': '}
                  {row.path ? <Link component={RouterLink} to={row.path}>{row.code}</Link> : row.code}
                </>
              )}
            </Typography>
          </Box>
        </Box>
      )}
      {row.message && !boxOff && (row.state !== 'DONE') && (
        <Typography variant="caption" component="p" sx={{ pl: 3, m: 0, overflowWrap: 'anywhere' }}>{reasonText(row.message)}</Typography>
      )}
      {boxOff && (
        <Typography variant="caption" component="p" sx={{ pl: 3, m: 0 }}>
          {tr('To allow this, tick "{box}" in', { box: tr('Archive and restore') })}{' '}
          <Link component={RouterLink} to={ASSISTANT_SETTINGS_PATH}>{tr('Account → AI')}</Link>.
        </Typography>
      )}
    </Box>
  );
}

/** What the row does and its values: for an edit, each one before → after. */
function describe(row: PlanBatchRow): string {
  const fields = row.fields.map((field) => {
    const name = tr(field.name.charAt(0).toUpperCase() + field.name.slice(1));
    return `${name}: ${field.before === null ? field.after ?? '' : `${field.before} → ${field.after ?? tr('empty')}`}`;
  });
  return [rowKind(row), ...fields, row.note ? tr(row.note) : null].filter(Boolean).join(' · ');
}
