import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { tr } from '../../i18n/translate';
import type { Review } from '../../types/vision';
import { Button } from '../common/Button';
import { madeState } from './NextActionsEditor';
import { actionLines, withTasks } from './nextActions';
import { itemKey, TOP_LIMIT, type TopChoice, type WeeklyAnswers } from './weeklyReviewModel';

type Planned = TopChoice & { state: string; open: boolean };

/**
 * V108 (FR-108-09): what last week's review planned, with how it stands now.
 * One press takes something open into next week: work into the top 3, a line
 * that stayed a note into the next actions.
 */
export function LastWeekPlan({ previous, answers, update }: Readonly<{
  previous: Review; answers: WeeklyAnswers; update: (patch: Partial<WeeklyAnswers>) => void;
}>) {
  const made = previous.followUps ?? [];
  const planned: Planned[] = (previous.topItems ?? []).map((item) => ({ ...item, state: madeState(item), open: !item.done && !item.archived }));
  for (const item of made) {
    if (!planned.some((other) => other.kind === item.kind && other.id === item.recordId)) {
      planned.push({ kind: item.kind, id: item.recordId, code: item.code, title: item.title, state: madeState(item), open: !item.done && !item.archived });
    }
  }
  const notes = withTasks(actionLines(previous.nextActions), made).filter((line) => !line.made).map((line) => line.text);
  if (planned.length === 0 && notes.length === 0) return null;
  const chosen = new Set(answers.top.map(itemKey));
  const written = new Set(actionLines(answers.nextActions));
  const full = answers.top.length >= TOP_LIMIT;
  const row = { display: 'flex', alignItems: 'center', flexWrap: 'wrap', columnGap: 1 } as const;
  return (
    <section aria-labelledby="last-week-plan">
      <Typography id="last-week-plan" variant="subtitle2" component="h4">{tr('What you planned last week')}</Typography>
      <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
        {planned.map((item) => (
          <Box component="li" key={itemKey(item)} sx={row}>
            <Typography variant="body2" component="span">{item.code ? `${item.code} ` : ''}{item.title} · {item.state}</Typography>
            {item.open && chosen.has(itemKey(item)) && <Taken />}
            {item.open && !chosen.has(itemKey(item)) && (
              <Button variant="text" disabled={full} aria-label={tr('Take into next week: {title}', { title: item.title })}
                onClick={() => update({ top: [...answers.top, { kind: item.kind, id: item.id, code: item.code, title: item.title }] })}>
                {tr('Take into next week')}
              </Button>
            )}
          </Box>
        ))}
        {notes.map((text, index) => (
          <Box component="li" key={`${index}:${text}`} sx={row}>
            <Typography variant="body2" component="span">{text} · {tr('A note')}</Typography>
            {written.has(text) ? <Taken /> : (
              <Button variant="text" aria-label={tr('Take into next week: {title}', { title: text })}
                onClick={() => update({ nextActions: [...actionLines(answers.nextActions), text].join('\n') })}>
                {tr('Take into next week')}
              </Button>
            )}
          </Box>
        ))}
      </Box>
      {full && <Typography variant="body2" color="text.secondary">{tr('Your top 3 is full. Remove one there to take another.')}</Typography>}
    </section>
  );
}

function Taken() {
  return <Typography variant="body2" color="text.secondary" component="span">{tr('Taken into next week')}</Typography>;
}
