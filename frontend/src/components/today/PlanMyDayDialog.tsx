import { useMemo, useState } from 'react';
import { X } from 'lucide-react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Checkbox from '@mui/material/Checkbox';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import FormControlLabel from '@mui/material/FormControlLabel';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useSessionDraft } from '../../hooks/useSessionDraft';
import { tr } from '../../i18n/translate';
import type { DailyPlanItem, DailyPlanItemRef } from '../../types/vision';
import { FormError } from '../common/FormError';
import { Button } from '../common/Button';
import { DraftRestoreBar } from '../common/DraftRestoreBar';
import { dayText, isLate, itemKey, lateText, planCandidates, type DayGroups } from './todayModel';
import { ICON_SIZE } from '../../design/sizes';

/** FR-55-06: at most three Focus items (AC-55-09). */
export const FOCUS_LIMIT = 3;

type Props = {
  date: string;
  groups: DayGroups;
  /** BR-55-13: yesterday's unfinished Focus items, ticked first when today has no Focus yet. */
  yesterdayFocus: DailyPlanItemRef[];
  dailyHours?: number | null;
  onSave: (items: { kind: 'STEP' | 'TASK'; id: number }[]) => Promise<void>;
  onClose: () => void;
};

const hoursOf = (item: DailyPlanItem) => Number(item.details?.estimatedHours ?? 0);

/**
 * V55 (FR-55-06, FR-55-15): Plan my day in three parts, the day at a glance,
 * Pick up to 3 and Does it fit?, under one minute (BR-55-09). On a phone it
 * is a full-screen sheet with one part per screen and a sticky Next / Start
 * my day. Start my day saves the Focus; it never changes an item (BR-55-04).
 */
export function PlanMyDayDialog({ date, groups, yesterdayFocus, dailyHours, onSave, onClose }: Readonly<Props>) {
  const phone = useMediaQuery('(max-width:599.95px)');
  const [part, setPart] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Today's Focus stays first; otherwise yesterday's unfinished Focus items.
  const candidates = useMemo(() => {
    return [...groups.focus, ...planCandidates(groups)];
  }, [groups]);
  const offered = (keys: string[]) => keys.filter((key) => candidates.some((item) => itemKey(item) === key)).slice(0, FOCUS_LIMIT);
  const [first] = useState(() => offered(groups.focus.length > 0 ? groups.focus.map(itemKey) : yesterdayFocus.map(itemKey)));
  const [picked, setPicked] = useState(first);
  // V111 (FR-111-27): picks are kept for this day until they are saved, and offered again.
  const draft = useSessionDraft<string[]>(`plan-day:${date}`, picked, (keys) => keys.join() === first.join());
  const full = picked.length >= FOCUS_LIMIT;
  const pickedItems = picked.map((key) => candidates.find((item) => itemKey(item) === key)).filter((item): item is DailyPlanItem => Boolean(item));
  const hours = Math.round(pickedItems.reduce((sum, item) => sum + hoursOf(item), 0) * 10) / 10;
  const unestimated = pickedItems.filter((item) => !hoursOf(item)).length;

  // V66 (GS-FR-16, BR-04): a fourth pick explains the limit and offers to replace one of the three.
  const [pendingKey, setPendingKey] = useState<string | null>(null);
  const toggle = (key: string) => {
    if (!picked.includes(key) && picked.length >= FOCUS_LIMIT) {
      setPendingKey(key);
      return;
    }
    setPendingKey(null);
    setPicked((current) => (current.includes(key) ? current.filter((value) => value !== key) : [...current, key]));
  };
  const replaceWith = (oldKey: string) => {
    if (!pendingKey) return;
    setPicked((current) => current.map((value) => (value === oldKey ? pendingKey : value)));
    setPendingKey(null);
  };
  const pendingItem = pendingKey ? candidates.find((item) => itemKey(item) === pendingKey) : undefined;

  const save = () => {
    setSaving(true);
    setError('');
    onSave(pickedItems.map(({ kind, id }) => ({ kind, id })))
      .then(() => {
        draft.clear();
        onClose();
      })
      .catch((saveError: unknown) => setError(saveError instanceof Error ? tr(saveError.message) : tr('Unable to save this.')))
      .finally(() => setSaving(false));
  };

  const glance = (
    <Box component="section" aria-labelledby="plan-glance">
      <Typography id="plan-glance" variant="subtitle2" component="h3">{tr('1. Your day at a glance')}</Typography>
      <Typography variant="body2" sx={{ mt: 0.5 }}>
        {[
          tr('{count} late', { count: groups.late.length + groups.focus.filter((item) => isLate(item, date)).length }),
          tr('{count} due today', { count: groups.dueToday.length + groups.focus.filter((item) => item.dueDate === date).length }),
          tr('{count} in progress', { count: groups.inProgress.length }),
          tr('{count} coming up this week', { count: groups.comingUp.length }),
        ].join(' · ')}
      </Typography>
      {(groups.stuck.length > 0 || groups.waiting.length > 0) && (
        <Typography variant="caption" color="text.secondary" component="div">
          {tr('{stuck} stuck and {waiting} waiting on others are not on this list.', { stuck: groups.stuck.length, waiting: groups.waiting.length })}
        </Typography>
      )}
    </Box>
  );

  const pick = (
    <Box component="section" aria-labelledby="plan-pick">
      <Typography id="plan-pick" variant="subtitle2" component="h3">{tr('2. Pick up to 3')}</Typography>
      <Typography variant="caption" color="text.secondary" component="div" aria-live="polite">
        {full ? tr('You can pick up to three. Untick one to choose another.') : tr('{count} of 3 picked', { count: picked.length })}
      </Typography>
      {pendingItem && (
        <Alert severity="info" role="alertdialog" aria-label={tr('Your top 3 is full')} sx={{ mt: 1 }}
          action={<Button variant="text" onClick={() => setPendingKey(null)}>{tr('Keep my three')}</Button>}>
          <Typography variant="body2">
            {tr('Three things done well beat many half done, so your top 3 holds three. Replace one with "{title}"?', { title: pendingItem.title })}
          </Typography>
          <Stack direction="row" spacing={1} sx={{ mt: 1, flexWrap: 'wrap', rowGap: 1 }}>
            {pickedItems.map((item) => (
              <Button key={itemKey(item)} variant="secondary" onClick={() => replaceWith(itemKey(item))}>
                {tr('Replace "{title}"', { title: item.title })}
              </Button>
            ))}
          </Stack>
        </Alert>
      )}
      {candidates.length === 0 ? (
        <Typography variant="body2" sx={{ mt: 1 }}>{tr('Nothing is due this week. Add something with Add to today.')}</Typography>
      ) : (
        <Box component="ul" sx={{ m: 0, p: 0, listStyle: 'none' }}>
          {candidates.map((item) => {
            const key = itemKey(item);
            const position = picked.indexOf(key);
            const late = isLate(item, date) ? lateText(item.dueDate, date) : '';
            return (
              <Box component="li" key={key} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <FormControlLabel
                  sx={{ flex: 1, mr: 0, minHeight: 44 }}
                  control={<Checkbox checked={position >= 0} onChange={() => toggle(key)} />}
                  label={(
                    <Box>
                      <Typography variant="body2" component="span" sx={{ fontWeight: 600 }}>{item.title}</Typography>
                      <Typography variant="caption" color="text.secondary" component="div">
                        {[late || (item.dueDate ? tr('Due {date}', { date: dayText(item.dueDate, 'short') }) : ''),
                          item.plannedThisWeek ? tr('Planned this week') : ''].filter(Boolean).join(' · ')}
                      </Typography>
                    </Box>
                  )}
                />
                {position >= 0 && (
                  <Typography variant="caption" sx={{ fontWeight: 700, minWidth: 16 }} aria-label={tr('Number {n} in your focus', { n: position + 1 })}>
                    {position + 1}
                  </Typography>
                )}
              </Box>
            );
          })}
        </Box>
      )}
    </Box>
  );

  const fits = (
    <Box component="section" aria-labelledby="plan-fit">
      <Typography id="plan-fit" variant="subtitle2" component="h3">{tr('3. Does it fit?')}</Typography>
      <Typography variant="body2" sx={{ mt: 0.5 }}>
        {dailyHours
          ? tr('Your focus is about {hours} h · you have about {daily} h a day.', { hours, daily: dailyHours })
          : tr('Your focus is about {hours} h.', { hours })}
      </Typography>
      {unestimated > 0 && (
        <Typography variant="caption" color="text.secondary" component="div">
          {tr(unestimated === 1 ? '1 item without an estimate' : '{count} items without an estimate', { count: unestimated })}
        </Typography>
      )}
      {dailyHours != null && dailyHours > 0 && hours > dailyHours && (
        <Alert severity="info" sx={{ mt: 1 }}>{tr('More than you have today. Pick fewer, or keep it and move the rest.')}</Alert>
      )}
    </Box>
  );

  const parts = [glance, pick, fits];
  const last = !phone || part === parts.length - 1;

  return (
    <Dialog open onClose={onClose} fullScreen={phone} maxWidth="sm" fullWidth aria-labelledby="plan-my-day-title">
      <DialogTitle id="plan-my-day-title" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <Box component="span" sx={{ flex: 1 }}>{tr('Plan my day')}</Box>
        <IconButton aria-label={tr('Close')} onClick={onClose}><X size={ICON_SIZE.nav} /></IconButton>
      </DialogTitle>
      <DialogContent dividers>
        <Stack spacing={2}>
          {draft.offer && (
            <DraftRestoreBar
              message={tr('You picked items for this day that were not saved.')}
              action={tr('Restore my picks')}
              onRestore={() => setPicked(offered(draft.restore() ?? []))}
              onDiscard={draft.discard} />
          )}
          {phone ? parts[part] : parts}
        </Stack>
      </DialogContent>
      {/* FR-55-15: the actions stay at the bottom while the parts scroll. */}
      <DialogActions sx={{ px: 2, py: 1.5, flexWrap: 'wrap', gap: 1 }}>
        <FormError failure={error} />
        {phone && part > 0 && <Button variant="secondary" onClick={() => setPart(part - 1)}>{tr('Back')}</Button>}
        {last
          ? <Button disabled={saving} onClick={save}>{tr('Start my day')}</Button>
          : <Button onClick={() => setPart(part + 1)}>{tr('Next')}</Button>}
      </DialogActions>
    </Dialog>
  );
}
