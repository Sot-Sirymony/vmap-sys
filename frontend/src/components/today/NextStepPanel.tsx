import { Link } from 'react-router';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { keyframes } from '@mui/material/styles';
import { Check } from 'lucide-react';
import { Button } from '../common/Button';
import { PriorityBadge } from '../common/PriorityBadge';
import { TintedChip } from '../common/TintedChip';
import { tr } from '../../i18n/translate';
import { statusColors } from '../../theme';
import type { DailyPlanItem } from '../../types/vision';
import { priorityLabels } from '../../utils/enumLabels';
import { dayText, itemKey, lateText, whyLine } from './todayModel';
import type { RowError } from './useTodayDay';

/** D-71-5: the next task rises into place. The theme zeroes animations under reduced motion. */
const enter = keyframes`
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: none; }
`;

/** FR-71-01: the due words, as time to act. */
function dueText(item: DailyPlanItem, today: string): { text: string; late: boolean } {
  if (!item.dueDate) return { text: '', late: false };
  if (item.dueDate < today) return { text: lateText(item.dueDate, today), late: true };
  if (item.dueDate === today) return { text: tr('Due today'), late: false };
  return { text: tr('Due {date}', { date: dayText(item.dueDate, 'short') }), late: false };
}

type Props = {
  item: DailyPlanItem;
  today: string;
  busy?: boolean;
  /** FR-52-09: a refused tick shows its reason and Try again here, as on a row. */
  error?: RowError;
  showWhy?: boolean;
  onStart: (item: DailyPlanItem) => void;
  onOpen: (item: DailyPlanItem) => void;
  onDone: (item: DailyPlanItem) => void;
  onStuck: (item: DailyPlanItem) => void;
};

/**
 * V71 (FR-71-01 to FR-71-03, FR-71-11, FR-71-12): the one next step at the top
 * of Today. It holds the page's only primary button. "Start this task" sets
 * the item in progress and opens it; an item already in progress says
 * "Continue" and only opens. Mark done ticks it, and the next item moves in.
 */
export function NextStepPanel({ item, today, busy = false, error, showWhy = true, onStart, onOpen, onDone, onStuck }: Readonly<Props>) {
  const due = dueText(item, today);
  const hours = item.details?.estimatedHours;
  const why = showWhy ? whyLine(item) : '';
  const inProgress = item.status === 'IN_PROGRESS';
  const startNew = item.kind === 'STEP' ? tr('Start this step') : tr('Start this task');
  const startLabel = inProgress ? tr('Continue') : startNew;

  const start = () => {
    if (!inProgress) onStart(item);
    onOpen(item);
  };

  return (
    <Box component="section" aria-labelledby="next-step-heading" data-testid="next-step"
      sx={{
        bgcolor: 'color-mix(in srgb, var(--primary, #0F6CBD) 9%, transparent)',
        borderRadius: 'var(--style-radius-card)', px: { xs: 2.5, sm: 4 }, py: { xs: 2.5, sm: 3.5 },
      }}>
      <Box key={itemKey(item)} sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, animation: `${enter} 200ms cubic-bezier(0.16, 1, 0.3, 1)` }}>
        <Typography id="next-step-heading" component="h2" sx={{ fontSize: '0.8125rem', fontWeight: 700, color: 'primary.main' }}>
          {tr('Your next step')}
        </Typography>
        {/* FR-52-05: the title opens the record drawer, as on a row. */}
        <Box component="button" type="button" onClick={() => onOpen(item)}
          sx={{ all: 'unset', cursor: 'pointer', fontSize: { xs: '1.375rem', sm: '1.75rem' }, fontWeight: 800, lineHeight: 1.25, overflowWrap: 'anywhere',
            '&:hover': { textDecoration: 'underline' }, '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: 2 } }}>
          {item.title}
        </Box>
        <Typography variant="body2" color="text.secondary" component="div"
          sx={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={item.dreamTitle || undefined}>
          {item.kind === 'STEP' ? tr('Step') : tr('Task')} {item.code}
          {item.dreamId ? <> · <Link to={`/dreams/${item.dreamId}`}>{item.dreamTitle}</Link></> : null}
        </Typography>
        {why && (
          <Typography variant="body2" sx={{ overflowWrap: 'anywhere' }} data-testid="next-step-why">{why}</Typography>
        )}
        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
          {due.text && (due.late
            ? <TintedChip label={due.text} hue={statusColors.WAITING} />
            : <Typography variant="body2" sx={{ fontWeight: 700 }}>{due.text}</Typography>)}
          {hours ? <Typography variant="body2" color="text.secondary">{tr('About {hours} h', { hours })}</Typography> : null}
          <PriorityBadge priority={tr(priorityLabels[item.priority])} />
        </Box>
        {error && (
          <Alert severity="error" action={<Button variant="text" onClick={error.retry}>{tr('Try again')}</Button>}>{error.message}</Alert>
        )}
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, pt: 0.5, '& > button': { minHeight: 44 },
          '@media (max-width:599.95px)': { '& > .next-start': { flex: '1 1 100%' } } }}>
          <Button className="next-start" disabled={busy} onClick={start}>{startLabel}</Button>
          <Button variant="secondary" disabled={busy} startIcon={<Check size={18} aria-hidden />} onClick={() => onDone(item)}
            aria-label={tr('Mark done: {title}', { title: item.title })}>
            {tr('Mark done')}
          </Button>
          <Button variant="text" disabled={busy} onClick={() => onStuck(item)}>{tr("I'm stuck on this")}</Button>
        </Box>
      </Box>
    </Box>
  );
}
