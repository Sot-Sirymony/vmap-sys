import type { ReactNode } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { shortDate } from '../../i18n/formatDate';
import { tr } from '../../i18n/translate';
import type { ReviewFollowUp } from '../../types/vision';
import { Button } from '../common/Button';
import { madeState, recordPath } from './NextActionsEditor';
import { actionLines, withTasks } from './nextActions';
import { ReviewLink } from './ReviewLink';
import type { LateOutcome } from './useLateWork';
import type { TopChoice } from './weeklyReviewModel';

function Part({ title, children }: Readonly<{ title: string; children: ReactNode }>) {
  return (
    <section aria-label={title}>
      <Typography variant="subtitle2" component="h4">{title}</Typography>
      <Box component="ul" sx={{ m: 0, pl: 2.5 }}>{children}</Box>
    </section>
  );
}

const named = (item: { code?: string | null; title: string }) => (item.code ? `${item.code} ${item.title}` : item.title);

/**
 * V108 (FR-108-08): what came out of a review: tasks made, dates changed, the
 * top 3. A line that stayed a note can still become a task here.
 */
export function ReviewOutcome({ made, late = [], top = [], nextActions, onMake, undoOf }: Readonly<{
  made: ReviewFollowUp[]; late?: LateOutcome[]; top?: TopChoice[]; nextActions: string; onMake: (line: string) => void;
  undoOf?: (item: ReviewFollowUp) => (() => void) | undefined;
}>) {
  const notes = withTasks(actionLines(nextActions), made).filter((line) => !line.made).map((line) => line.text);
  const nothing = made.length === 0 && late.length === 0 && top.length === 0 && notes.length === 0;
  return (
    <>
      {nothing && <Typography variant="body2">{tr('Your review is saved. Nothing in your plan was changed.')}</Typography>}
      {made.length > 0 && (
        <Part title={tr('Made from this review')}>
          {made.map((item) => {
            const undo = undoOf?.(item);
            return (
              <li key={item.id}>
                <ReviewLink to={recordPath(item.kind, item.recordId)}>{named(item)}</ReviewLink> · {madeState(item)}
                {undo && <Button variant="text" onClick={undo} aria-label={tr('Undo: {title}', { title: item.title })}>{tr('Undo')}</Button>}
              </li>
            );
          })}
        </Part>
      )}
      {late.length > 0 && (
        <Part title={tr('Late work you dealt with')}>
          {late.map(({ item, done, date }) => (
            <li key={item.id}>{item.line}: {done ? tr('Done') : tr('now due {date}', { date: date ? shortDate(date) : tr('No date') })}</li>
          ))}
        </Part>
      )}
      {top.length > 0 && (
        <Part title={tr('Your top 3 for next week')}>
          {top.map((item) => <li key={`${item.kind}:${item.id}`}>{named(item)}</li>)}
        </Part>
      )}
      {notes.length > 0 && (
        <Part title={tr('Still a note')}>
          {notes.map((text, index) => (
            <li key={`${index}:${text}`}>
              {text}{' '}
              <Button variant="text" onClick={() => onMake(text)} aria-label={tr('Make a task: {line}', { line: text })}>{tr('Make a task')}</Button>
            </li>
          ))}
        </Part>
      )}
    </>
  );
}
