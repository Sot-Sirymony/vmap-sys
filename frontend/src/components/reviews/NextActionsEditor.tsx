import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { tr } from '../../i18n/translate';
import type { ReviewFollowUp } from '../../types/vision';
import { workStatusLabels } from '../../utils/enumLabels';
import { Button } from '../common/Button';
import { Input } from '../common/Input';
import { actionLines, LINE_LIMIT, withTasks } from './nextActions';
import { ReviewLink } from './ReviewLink';

/** The most a review keeps under next actions. */
const TEXT_LIMIT = 3000;

export function madeState(item: Pick<ReviewFollowUp, 'archived' | 'done' | 'status'>): string {
  if (item.archived) return tr('Archived');
  if (item.done) return tr('Done');
  return item.status ? tr(workStatusLabels[item.status]) : '';
}

export function recordPath(kind: 'TASK' | 'STEP', id: number): string {
  return kind === 'TASK' ? `/tasks?open=${id}` : `/steps?open=${id}`;
}

export type TopChoiceProps = {
  /** Whether the task is one of the top 3 already. */
  chosen: (item: ReviewFollowUp) => boolean;
  full: boolean;
  choose: (item: ReviewFollowUp) => void;
};

/**
 * V108 (FR-108-01 to FR-108-04): the next actions of a review as a list, one
 * line each. Enter starts the next line. A line stays a note until Make a task
 * is pressed (BR-108-1); then it shows its task, and is no longer typed over.
 */
export function NextActionsEditor({ label, value, onChange, made, onMake, undoOf, top }: Readonly<{
  label: string;
  value: string;
  onChange: (value: string) => void;
  made: ReviewFollowUp[];
  onMake: (line: string) => void;
  /** Takes the task of a line back; undefined once it is too late. */
  undoOf?: (item: ReviewFollowUp) => (() => void) | undefined;
  top?: TopChoiceProps;
}>) {
  const id = useId();
  const [rows, setRows] = useState<string[]>(() => startRows(value));
  const list = useRef<HTMLUListElement>(null);
  const focusOn = useRef<number | null>(null);
  const [tooLong, setTooLong] = useState(false);

  // Text that came from elsewhere, such as a draft by the assistant, takes the place of the rows.
  useEffect(() => {
    setRows((current) => (join(current) === join(actionLines(value)) ? current : startRows(value)));
  }, [value]);

  useEffect(() => {
    if (focusOn.current === null) return;
    list.current?.querySelector<HTMLInputElement>(`[data-row="${focusOn.current}"] input`)?.focus();
    focusOn.current = null;
  });

  function change(next: string[]) {
    const text = join(next);
    if (text.length > TEXT_LIMIT) {
      setTooLong(true);
      return;
    }
    setTooLong(false);
    setRows(next);
    onChange(text);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>, index: number) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'Enter') {
      event.preventDefault();
      focusOn.current = index + 1;
      change([...rows.slice(0, index + 1), '', ...rows.slice(index + 1)]);
    } else if (event.key === 'Backspace' && rows[index] === '' && rows.length > 1) {
      event.preventDefault();
      focusOn.current = Math.max(0, index - 1);
      change(rows.filter((_row, at) => at !== index));
    }
  }

  const lines = withTasks(rows, made);
  return (
    <section aria-labelledby={`${id}-label`} aria-describedby={`${id}-hint`}>
      <Typography id={`${id}-label`} variant="subtitle2" component="h4">{label}</Typography>
      <span className="field-hint" id={`${id}-hint`}>{tr('One line for each action. Enter starts the next line. A line stays a note until you make a task of it.')}</span>
      <Box component="ul" ref={list} sx={{ listStyle: 'none', m: 0, mt: 1, p: 0 }}>
        {lines.map((line, index) => (
          <Box component="li" key={index} data-row={index} sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 1, py: 0.5 }}>
            {line.made
              ? <MadeLine text={line.text} made={line.made} top={top} undo={undoOf?.(line.made)} />
              : (
                <>
                  <Box sx={{ flex: '1 1 220px', minWidth: 0 }}>
                    <Input aria-label={tr('Next action {number}', { number: index + 1 })} value={line.text}
                      maxLength={Math.max(LINE_LIMIT, line.text.length)}
                      onChange={(event) => change(rows.map((row, at) => (at === index ? event.target.value : row)))}
                      onKeyDown={(event) => onKeyDown(event, index)} />
                  </Box>
                  {line.text.trim() && (
                    <Button variant="text" onClick={() => onMake(line.text.trim())} aria-label={tr('Make a task: {line}', { line: line.text.trim() })}>
                      {tr('Make a task')}
                    </Button>
                  )}
                </>
              )}
          </Box>
        ))}
      </Box>
      {tooLong && <Typography role="alert" variant="body2" color="error">{tr('The next actions are full. Shorten a line or make tasks of them.')}</Typography>}
      <Button variant="text" onClick={() => {
        focusOn.current = rows.length;
        change([...rows, '']);
      }}>{tr('Add a line')}</Button>
    </section>
  );
}

function MadeLine({ text, made, top, undo }: Readonly<{ text: string; made: ReviewFollowUp; top?: TopChoiceProps; undo?: () => void }>) {
  const name = made.code ? `${made.code} ${made.title}` : made.title;
  return (
    <>
      <Typography variant="body2" sx={{ flex: '1 1 220px', minWidth: 0, overflowWrap: 'anywhere' }}>
        {text === made.title ? '' : `${text} · `}
        <ReviewLink to={recordPath(made.kind, made.recordId)}>{name}</ReviewLink>
        {' · '}{madeState(made)}
      </Typography>
      {top && !made.done && !made.archived && (top.chosen(made)
        ? <Typography variant="body2" color="text.secondary">{tr('In your top 3')}</Typography>
        : (
          <Button variant="text" disabled={top.full} onClick={() => top.choose(made)} aria-label={tr('Add to top 3: {title}', { title: made.title })}>
            {tr('Add to top 3')}
          </Button>
        ))}
      {undo && <Button variant="text" onClick={undo} aria-label={tr('Undo: {title}', { title: made.title })}>{tr('Undo')}</Button>}
    </>
  );
}

function startRows(value: string): string[] {
  const lines = actionLines(value);
  return lines.length > 0 ? lines : [''];
}

function join(rows: readonly string[]): string {
  return rows.map((row) => row.trim()).filter(Boolean).join('\n');
}
