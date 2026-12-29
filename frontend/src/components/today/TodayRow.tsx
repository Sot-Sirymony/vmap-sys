import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { MoreHorizontal } from 'lucide-react';
import { Link } from 'react-router';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Checkbox from '@mui/material/Checkbox';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemText from '@mui/material/ListItemText';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { Button } from '../common/Button';
import { FormError } from '../common/FormError';
import { Modal } from '../common/Modal';
import { PriorityBadge } from '../common/PriorityBadge';
import { TintedChip } from '../common/TintedChip';
import { useDialogAction } from '../../hooks/useDialogAction';
import { tr } from '../../i18n/translate';
import { priorityColors, statusColors } from '../../theme';
import type { DailyPlanItem } from '../../types/vision';
import { priorityLabels, workStatusLabels } from '../../utils/enumLabels';
import { mondayOf } from '../../utils/growthContent';
import { STUCK_ACTIONS } from '../../utils/terms';
import { addDaysIso, dayText, lateText, nextMondayIso, whyLine, type DayGroupName } from './todayModel';
import type { RowError } from './useTodayDay';
import { ICON_SIZE } from '../../design/sizes';
import { scrollToPart } from '../../utils/scroll';

export type RowActions = {
  onDone: (item: DailyPlanItem) => void;
  onStart: (item: DailyPlanItem) => void;
  onMove: (item: DailyPlanItem, date: string) => void;
  /** V94: the same move from the date dialog; it rejects with the reason, which the dialog shows. */
  onMoveInDialog?: (item: DailyPlanItem, date: string) => Promise<void>;
  onBlocked: (item: DailyPlanItem) => void;
  onOpen: (item: DailyPlanItem) => void;
  /** V112 (FR-112-12): the window "Move dates"; without it the date is picked in a small dialog. */
  onMoveWindow?: (item: DailyPlanItem) => void;
};

type Props = RowActions & {
  item: DailyPlanItem;
  today: string;
  userName?: string;
  done?: boolean;
  busy?: boolean;
  error?: RowError;
  /** FR-52-19: Tomorrow's list offers Move only. */
  moveOnly?: boolean;
  /** V111 (FR-111-15): the first day the row can be moved to; the row's own `today` when left out. */
  earliest?: string;
  /** V111 (FR-111-13): plans the item for the week of `today`, or takes it out with a blank week. */
  onPlanWeek?: (item: DailyPlanItem, week: string) => void;
  /** V55: the group the row is in, which decides its extra line and buttons. */
  group?: DayGroupName;
  /** FR-55-10: the why line on Focus rows, unless hidden in Customise Today. */
  showWhy?: boolean;
  /** FR-55-04: Unblock and Get help on a Stuck row. */
  onUnblock?: (item: DailyPlanItem) => void;
  onGetHelp?: (item: DailyPlanItem) => void;
  /** V71 (FR-71-14): Break into smaller tasks on a blocked task. */
  onBreakDown?: (item: DailyPlanItem) => void;
  /** V71 (FR-71-06): the row Put my first task on Today added, outlined and scrolled into view. */
  highlighted?: boolean;
  /** FR-55-05: Follow up on a Waiting row. */
  onFollowUp?: (item: DailyPlanItem) => void;
};

type Choice = { key: string; label: string; run: () => void };

/**
 * V52 (FR-52-05 to FR-52-09): one step or task on Today. The tick (44 px)
 * finishes it; the title opens the record drawer (BRD 41); ⋯ offers Start,
 * Move to…, I'm blocked and Open details, as a bottom sheet on a phone.
 */
export function TodayRow({
  item, today, userName, done = false, busy = false, error, moveOnly = false, group, showWhy = true,
  onDone, onStart, onMove, onMoveInDialog, onMoveWindow, onBlocked, onOpen, onUnblock, onGetHelp, onFollowUp, onBreakDown, highlighted = false,
  earliest = today, onPlanWeek,
}: Readonly<Props>) {
  const phone = useMediaQuery('(max-width:599.95px)');
  const rowRef = useRef<HTMLLIElement>(null);
  // V71 (FR-71-06): the task just put on Today comes into view once.
  useEffect(() => {
    if (!highlighted || !rowRef.current) return;
    scrollToPart(rowRef.current, 'center');
    rowRef.current.focus({ preventScroll: true });
  }, [highlighted]);
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [sheet, setSheet] = useState(false);
  const [picking, setPicking] = useState(false);
  const dialog = useDialogAction();
  const [picked, setPicked] = useState(addDaysIso(today, 1));
  const late = !done && item.dueDate && item.dueDate < today ? lateText(item.dueDate, today) : '';
  const ownerShown = item.owner && userName && item.owner.trim().toLowerCase() !== userName.trim().toLowerCase();
  // V55: Stuck, Waiting and In progress rows say so by their group heading.
  const statusShown = !done && (item.status === 'IN_PROGRESS' || item.status === 'BLOCKED' || item.status === 'WAITING')
    && !(group === 'stuck' || group === 'waiting' || group === 'inProgress');
  const details = item.details;
  const why = !done && group === 'focus' && showWhy ? whyLine(item) : '';
  const early = group === 'comingUp';
  const planned = !done && !moveOnly && Boolean(item.plannedThisWeek);
  const blockedRow = !done && (group === 'stuck' || item.status === 'BLOCKED');
  // V86 (FR-86-14): on a phone one line in words says when, how late, how important, and the state.
  // V111: on the panel of a coming day every row is due that day, and the panel names it.
  const dueWords = moveOnly ? '' : item.dueDate === today ? tr('Due today')
    : item.dueDate && !late ? tr('Due {date}', { date: dayText(item.dueDate, 'short') }) : '';
  const phoneLine = [
    dueWords,
    late,
    tr(priorityLabels[item.priority]),
    statusShown ? tr(workStatusLabels[item.status]) : '',
    group === 'inProgress' ? tr('{percent}% done', { percent: Math.round(Number(item.progressPercent ?? 0)) }) : '',
    group === 'waiting' && details?.followUpDate ? tr('Follow up {date}', { date: dayText(details.followUpDate, 'short') }) : '',
    ownerShown ? item.owner : '',
    planned ? tr('Planned this week') : '',
  ].filter(Boolean).join(' · ');

  const closePicking = () => {
    dialog.close();
    setPicking(false);
  };
  const close = () => {
    setAnchor(null);
    setSheet(false);
  };
  const choices: Choice[] = [
    ...(!moveOnly && (item.status === 'NOT_STARTED' || item.status === 'WAITING')
      ? [{ key: 'start', label: early ? tr('Start early') : tr('Start'), run: () => onStart(item) }] : []),
    { key: 'tomorrow', label: moveOnly ? tr('Move to the next day') : tr('Move to tomorrow'), run: () => onMove(item, addDaysIso(today, 1)) },
    { key: 'week', label: tr('Move to next week'), run: () => onMove(item, nextMondayIso(today)) },
    { key: 'pick', label: tr('Move to… pick a date'), run: () => (onMoveWindow ? onMoveWindow(item) : setPicking(true)) },
    ...(onPlanWeek ? [item.plannedThisWeek
      ? { key: 'plan', label: tr('Take out of this week'), run: () => onPlanWeek(item, '') }
      : { key: 'plan', label: tr('Plan for this week'), run: () => onPlanWeek(item, mondayOf(today)) }] : []),
    ...(!moveOnly && item.status !== 'BLOCKED' ? [{ key: 'blocked', label: tr("I'm blocked"), run: () => onBlocked(item) }] : []),
    // V86 (FR-86-15): on a phone the row's buttons are in ⋮, so the row stays one line.
    ...(phone && blockedRow ? [
      ...(onGetHelp ? [{ key: 'help', label: tr(STUCK_ACTIONS.getHelp), run: () => onGetHelp(item) }] : []),
      ...(onBreakDown && item.kind === 'TASK' ? [{ key: 'break', label: tr(STUCK_ACTIONS.breakDown), run: () => onBreakDown(item) }] : []),
      ...(onUnblock ? [{ key: 'unblock', label: tr(STUCK_ACTIONS.unblock), run: () => onUnblock(item) }] : []),
    ] : []),
    ...(phone && !done && group === 'waiting' && onFollowUp ? [{ key: 'follow', label: tr('Follow up'), run: () => onFollowUp(item) }] : []),
    { key: 'open', label: tr('Open details'), run: () => onOpen(item) },
  ];
  const choose = (choice: Choice) => {
    close();
    choice.run();
  };
  const openMenu = (event: MouseEvent<HTMLElement>) => {
    if (phone) setSheet(true);
    else setAnchor(event.currentTarget);
  };

  return (
    <Box component="li" ref={rowRef} data-testid={`today-row-${item.kind}-${item.id}`} data-keep-row={`${group ?? ''}:${item.kind}-${item.id}`} data-highlighted={highlighted || undefined}
      tabIndex={highlighted ? -1 : undefined}
      sx={{
        listStyle: 'none', py: 0.5,
        ...(highlighted ? { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: 2, borderRadius: 'var(--style-radius-control)' } : {}),
      }}>
      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 0.5 }}>
        {moveOnly ? <Box sx={{ width: 12 }} /> : <Checkbox
          checked={done}
          disabled={done || busy}
          onChange={() => onDone(item)}
          sx={{ width: 44, height: 44 }}
          slotProps={{ input: { 'aria-label': tr('Complete {title}', { title: item.title }) } }}
        />}
        <Box className="today-row__main" sx={{ flex: 1, minWidth: 0, pt: phone ? 0 : 0.75 }}>
          <Box
            component="button"
            className="today-row__title"
            type="button"
            onClick={() => onOpen(item)}
            sx={{
              all: 'unset', cursor: 'pointer', fontWeight: 600, fontSize: 'var(--font-body-sm)', overflowWrap: 'anywhere',
              ...(phone ? { display: 'flex', alignItems: 'center', minHeight: 44, boxSizing: 'border-box', py: 0.5 } : {}),
              textDecoration: done ? 'line-through' : 'none', color: done ? 'text.secondary' : 'text.primary',
              '&:hover': { textDecoration: 'underline' },
              '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: 2 },
            }}
          >
            {item.title}
          </Box>
          {phone && !done && (
            <Typography variant="caption" color="text.secondary" component="div" className="today-row-line">{phoneLine}</Typography>
          )}
          {!phone && <Typography variant="caption" color="text.secondary" component="div">
            {item.kind === 'STEP' ? tr('Step') : tr('Task')} {item.code}
            {ownerShown ? ` · ${item.owner}` : ''}
            {item.dreamId ? <> · <Link className="touch-link" to={`/dreams/${item.dreamId}`}>{item.dreamTitle}</Link></> : null}
          </Typography>}
          {!done && !phone && (
            <Box className="today-row__tags" sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1, mt: 0.5 }}>
              <PriorityBadge flag priority={tr(priorityLabels[item.priority])} />
              {/* BRD 131 (FR-131-14): late is red. */}
              {late && <TintedChip label={late} hue={priorityColors.CRITICAL} />}
              {statusShown && <TintedChip label={tr(workStatusLabels[item.status])} hue={statusColors[item.status]} />}
              {group === 'waiting' && details?.followUpDate && (
                <TintedChip label={tr('Follow up {date}', { date: dayText(details.followUpDate, 'short') })} hue={statusColors.WAITING} />
              )}
              {group === 'inProgress' && (
                <Typography variant="caption" color="text.secondary">
                  {details?.startedOn ? `${tr('Started {date}', { date: dayText(details.startedOn) })} · ` : ''}
                  {tr('{percent}% done', { percent: Math.round(Number(item.progressPercent ?? 0)) })}
                </Typography>
              )}
              {planned && <Chip size="small" variant="outlined" label={tr('Planned this week')} />}
              {early && item.dueDate && (
                <Typography variant="caption" color="text.secondary">{tr('Due {date}', { date: dayText(item.dueDate, 'short') })}</Typography>
              )}
            </Box>
          )}
          {why && !phone && (
            <Typography variant="caption" component="div" sx={{ mt: 0.5, overflowWrap: 'anywhere' }} data-testid="why-line">
              <Link className="touch-link" to={`/dreams/${item.dreamId}`}>{why}</Link>
            </Typography>
          )}
          {/* V71 (FR-71-14): every blocked row offers the same actions, in any group. */}
          {blockedRow && (
            <Box sx={{ mt: 0.5 }} data-testid="stuck-actions">
              {details?.blockerReason && (
                <Typography variant="body2" className={phone ? 'today-row-clamp' : undefined} sx={{ overflowWrap: 'anywhere' }}>{details.blockerReason}</Typography>
              )}
              {details && details.helpers > 0 && (
                <Typography variant="caption" color="text.secondary" component="div">
                  {tr(details.helpers === 1 ? '1 helper · {asked} asked' : '{count} helpers · {asked} asked', { count: details.helpers, asked: details.helpersAsked })}
                </Typography>
              )}
              {!phone && <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mt: 0.5 }}>
                {onGetHelp && <Button variant="secondary" disabled={busy} onClick={() => onGetHelp(item)}>{tr(STUCK_ACTIONS.getHelp)}</Button>}
                {onBreakDown && item.kind === 'TASK' && (
                  <Button variant="text" disabled={busy} onClick={() => onBreakDown(item)}>{tr(STUCK_ACTIONS.breakDown)}</Button>
                )}
                {onUnblock && <Button variant="text" disabled={busy} onClick={() => onUnblock(item)}>{tr(STUCK_ACTIONS.unblock)}</Button>}
              </Box>}
            </Box>
          )}
          {!done && group === 'waiting' && (
            <Box sx={{ mt: 0.5 }}>
              {details?.nextAction && (
                <Typography variant="body2" sx={{ overflowWrap: 'anywhere' }}>{tr('Next: {action}', { action: details.nextAction })}</Typography>
              )}
              {!phone && <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mt: 0.5 }}>
                {onFollowUp && <Button variant="secondary" disabled={busy} onClick={() => onFollowUp(item)}>{tr('Follow up')}</Button>}
                <Button variant="text" disabled={busy} onClick={openMenu}>{tr('Still waiting → Move')}</Button>
              </Box>}
            </Box>
          )}
          {!done && early && !moveOnly && !phone && (
            <Box sx={{ mt: 0.5 }}>
              <Button variant="text" disabled={busy} onClick={() => onStart(item)}>{tr('Start early')}</Button>
            </Box>
          )}
        </Box>
        {!done && (
          <IconButton aria-label={tr('More actions for {title}', { title: item.title })} onClick={openMenu} disabled={busy}
            sx={{ width: 44, height: 44 }}>
            <MoreHorizontal size={ICON_SIZE.nav} />
          </IconButton>
        )}
      </Box>
      {error && (
        <Alert severity="error" sx={{ ml: 5.5, mt: 0.5 }} action={<Button variant="text" onClick={error.retry}>{tr('Try again')}</Button>}>
          {error.message}
        </Alert>
      )}
      <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={close}>
        {choices.map((choice) => <MenuItem key={choice.key} onClick={() => choose(choice)}>{choice.label}</MenuItem>)}
      </Menu>
      <Drawer anchor="bottom" open={sheet} onClose={close}>
        <Typography variant="subtitle2" sx={{ px: 2, pt: 2 }}>{item.title}</Typography>
        <List aria-label={tr('More actions for {title}', { title: item.title })}>
          {choices.map((choice) => (
            <ListItemButton key={choice.key} onClick={() => choose(choice)} sx={{ minHeight: 48 }}>
              <ListItemText primary={choice.label} />
            </ListItemButton>
          ))}
        </List>
      </Drawer>
      {picking && (
        <Modal title={tr('Move {title}', { title: item.title })} locked={dialog.locked} onClose={closePicking}>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <TextField type="date" size="small" label={tr('New date')} value={picked}
              onChange={(event) => setPicked(event.target.value)}
              slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: earliest } }} />
            <FormError failure={dialog.failure} slow={dialog.slow} />
            <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
              <Button variant="secondary" disabled={dialog.locked} onClick={closePicking}>{tr('Cancel')}</Button>
              <Button disabled={dialog.running || !picked} onClick={() => {
                void dialog.run(() => (onMoveInDialog ?? onMove)(item, picked), tr('That date could not be saved.')).then((moved) => moved && setPicking(false));
              }}>{dialog.running ? tr('Moving...') : tr('Move')}</Button>
            </Stack>
          </Stack>
        </Modal>
      )}
    </Box>
  );
}
