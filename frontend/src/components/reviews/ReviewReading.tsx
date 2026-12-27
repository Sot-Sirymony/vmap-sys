import type { ReactNode } from 'react';
import { Link as RouterLink } from 'react-router';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Link from '@mui/material/Link';
import Typography from '@mui/material/Typography';
import { tr } from '../../i18n/translate';
import type { Review } from '../../types/vision';
import { dreamStatusLabels } from '../../utils/enumLabels';
import { DILIGENCE_QUESTIONS } from './diligence';
import { DECISION_LABELS, decisionLine } from './monthlyReviewModel';
import { actionLines } from './nextActions';
import { madeState, recordPath } from './NextActionsEditor';
import { topThreeWords } from './reviewTime';

/** What a review names by its code: where "T-004" opens. A record that is gone or archived has no entry. */
export type RecordPaths = ReadonlyMap<string, string>;

const CODE = /^([A-Z]{1,2}-\d+)(?=[\s:])/;

/** The codes a review's texts start their lines with. */
export function codesIn(review: Review): string[] {
  return [review.summary, review.completedTasks, review.delayedTasks, review.blockedTasks, review.nextActions]
    .flatMap(actionLines).flatMap((line) => CODE.exec(line)?.[1] ?? []);
}

function Line({ text, paths }: Readonly<{ text: string; paths: RecordPaths }>) {
  const code = CODE.exec(text)?.[1];
  const to = code && paths.get(code);
  return to ? <><Link component={RouterLink} to={to}>{code}</Link>{text.slice(code.length)}</> : <>{text}</>;
}

function Part({ title, children }: Readonly<{ title: string; children: ReactNode }>) {
  return (
    <Box component="section" aria-label={title} sx={{ breakInside: 'avoid' }}>
      <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 600 }}>{title}</Typography>
      {children}
    </Box>
  );
}

function Lines({ title, lines, paths }: Readonly<{ title: string; lines: string[]; paths: RecordPaths }>) {
  if (lines.length === 0) return null;
  return (
    <Part title={title}>
      <Box component="ul" sx={{ m: 0, pl: 2.5, overflowWrap: 'anywhere' }}>
        {lines.map((line, index) => <li key={`${index}:${line}`}><Line text={line} paths={paths} /></li>)}
      </Box>
    </Part>
  );
}

const named = (item: { code?: string | null; title: string }) => (item.code ? `${item.code} ${item.title}` : item.title);

/**
 * FR-108-13: the review beside the plan of today: its top 3, the tasks made
 * from its next actions and, for a month, what was decided about each dream.
 */
function ThenAndNow({ review }: Readonly<{ review: Review }>) {
  const top = review.topItems ?? [];
  const made = review.followUps ?? [];
  const decisions = review.dreamDecisions ?? [];
  if (top.length + made.length + decisions.length === 0) return null;
  return (
    <Card component="section" aria-label={tr('Then and now')}>
      <CardContent sx={{ display: 'grid', gap: 2 }}>
        <Box>
          <Typography variant="h6" component="h2">{tr('Then and now')}</Typography>
          <Typography variant="body2" color="text.secondary">{tr('What you planned in this review, and how it stands today.')}</Typography>
        </Box>
        {top.length > 0 && (
          <Now title={`${tr('Your top 3')} · ${topThreeWords(review)}`}>
            {top.map((item) => (
              <NowRow key={`${item.kind}:${item.id}`} to={item.archived ? undefined : recordPath(item.kind, item.id)} name={named(item)} state={madeState(item)} />
            ))}
          </Now>
        )}
        {made.length > 0 && (
          <Now title={tr('Next actions that became work')}>
            {made.map((item) => (
              <NowRow key={item.id} to={item.archived ? undefined : recordPath(item.kind, item.recordId)} name={named(item)} state={madeState(item)}
                then={item.line && item.line !== item.title ? item.line : undefined} />
            ))}
          </Now>
        )}
        {decisions.length > 0 && (
          <Now title={tr('Your decisions')}>
            {decisions.map((item) => (
              <NowRow key={item.dreamId} to={item.dreamArchived ? undefined : `/dreams/${item.dreamId}`}
                name={named({ code: item.dreamCode, title: item.dreamTitle })}
                state={item.dreamArchived ? tr('Archived') : item.dreamStatus ? tr(dreamStatusLabels[item.dreamStatus]) : ''}
                then={[tr(DECISION_LABELS[item.decision]), item.note].filter(Boolean).join(': ')} />
            ))}
          </Now>
        )}
      </CardContent>
    </Card>
  );
}

function Now({ title, children }: Readonly<{ title: string; children: ReactNode }>) {
  return (
    <section aria-label={title}>
      <Typography variant="subtitle2" component="h3">{title}</Typography>
      <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>{children}</Box>
    </section>
  );
}

function NowRow({ to, name, state, then }: Readonly<{ to?: string; name: string; state: string; then?: string }>) {
  return (
    <Box component="li" sx={{ py: 0.5, overflowWrap: 'anywhere' }}>
      {to ? <Link component={RouterLink} to={to}>{name}</Link> : name}
      {state && <> · {tr('now {state}', { state })}</>}
      {then && <Typography variant="body2" color="text.secondary">{tr('Then: {text}', { text: then })}</Typography>}
    </Box>
  );
}

/** V108 (FR-108-12 to FR-108-14): a review to read, with only the answers that were given. */
export function ReviewReading({ review, paths, verse }: Readonly<{ review: Review; paths: RecordPaths; verse?: string }>) {
  // The decisions of a monthly review stand in Then and now, not a second time as text.
  const decided = new Set((review.dreamDecisions ?? []).map((item) => decisionLine(item.dreamCode, item.dreamTitle, item.decision, item.note ?? '')));
  const summary = actionLines(review.summary).filter((line) => !decided.has(line));
  const monthly = review.reviewType === 'MONTHLY';
  const checkup = review.diligenceClearVision != null;
  const texts = [summary, ...[review.completedTasks, review.delayedTasks, review.blockedTasks, review.lessonsLearned, review.nextWeekFocus,
    review.nextActions].map(actionLines)];
  const answered = checkup || Boolean(verse) || texts.some((lines) => lines.length > 0);
  const [, moved, late, stuck, lessons, focus, next] = texts;
  return (
    <Box sx={{ display: 'grid', gap: 2 }}>
      <ThenAndNow review={review} />
      {answered && (
        <Card>
          <CardContent sx={{ display: 'grid', gap: 2 }}>
            <Lines title={tr('Summary')} lines={summary} paths={paths} />
            <Lines title={tr('What moved')} lines={moved} paths={paths} />
            <Lines title={tr('What was late')} lines={late} paths={paths} />
            <Lines title={monthly ? tr('What was missing') : tr('What was stuck')} lines={stuck} paths={paths} />
            <Lines title={tr('Lessons Learned')} lines={lessons} paths={paths} />
            <Lines title={tr('Next week\'s focus')} lines={focus} paths={paths} />
            <Lines title={tr('Next actions')} lines={next} paths={paths} />
            {verse && <Part title={tr('Top verse of the week')}><Typography variant="body1">{verse}</Typography></Part>}
            {checkup && (
              <Part title={review.diligenceScorePercent != null ? tr('Diligence checkup: {percent}%', { percent: review.diligenceScorePercent }) : tr('Diligence checkup')}>
                <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
                  {DILIGENCE_QUESTIONS.map(({ key, label }) => <li key={key}>{tr(label)}: {review[key] ? tr('Yes') : tr('No')}</li>)}
                </Box>
                {review.diligenceNote && <Typography variant="body1">{review.diligenceNote}</Typography>}
              </Part>
            )}
          </CardContent>
        </Card>
      )}
      {!answered && (review.topItems ?? []).length + (review.followUps ?? []).length + (review.dreamDecisions ?? []).length === 0 && (
        <Typography variant="body1">{tr('Nothing was written in this review.')}</Typography>
      )}
    </Box>
  );
}
