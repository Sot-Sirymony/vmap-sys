import { useEffect, useRef, useState } from 'react';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Switch from '@mui/material/Switch';
import FormControlLabel from '@mui/material/FormControlLabel';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import ToggleButton from '@mui/material/ToggleButton';
import { Pin, PinOff } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useI18n } from '@/i18n/I18nContext';
import { useHideWisdom } from '../../hooks/useHideWisdom';
import { useSidebarChoices } from '../../hooks/useSidebarChoices';
import { Button } from '../common/Button';
import { NO_CHOICES, UNHIDEABLE_LINKS, navGroupsFor, type NavSignal, type SidebarChoices } from './nav-items';
import { tr } from '../../i18n/translate';
import { ICON_SIZE } from '../../design/sizes';

const MAX_PINS = 5;

const SIGNALS: { id: NavSignal; label: string }[] = [
  { id: 'today', label: 'Today: work due or late' },
  { id: 'obstacles', label: 'Obstacles: blocking work' },
  { id: 'requests', label: 'Requests: follow-ups due' },
  { id: 'weeklyReview', label: 'Weekly Review: due' },
  { id: 'monthlyReview', label: 'Monthly Review: due' },
];

type SaveState = 'idle' | 'saving' | 'saved' | 'failed';

/**
 * V77 (FR-77-07 to FR-77-12, FR-77-16): hide groups or links, pin up to five
 * links to the top of Home, switch signals off, and reset. Saved to the
 * account. The Wisdom group's switch is Hide the wisdom tools (D-77-4).
 * The current page's group and Today cannot be hidden from here.
 */
export function CustomiseSidebarDialog({ onClose }: { onClose: () => void }) {
  const { t } = useI18n();
  const { user, token } = useAuth();
  const { choices, save } = useSidebarChoices(token);
  const { hidden: hideWisdom, setHidden: setHideWisdom } = useHideWisdom(token);
  const [state, setState] = useState<SaveState>('idle');
  const [lastTried, setLastTried] = useState<SidebarChoices | null>(null);
  const [pinFull, setPinFull] = useState(false);
  const [undo, setUndo] = useState<{ choices: SidebarChoices; hideWisdom: boolean } | null>(null);
  const undoTimer = useRef<number | undefined>(undefined);
  // Every group and link this person may see, whatever is hidden now.
  const groups = navGroupsFor(user, false).filter((group) => !group.flat && group.id !== 'admin');
  const homeLinks = navGroupsFor(user, false).filter((group) => group.flat && group.id === 'home').flatMap((group) => group.items);

  useEffect(() => () => window.clearTimeout(undoTimer.current), []);

  async function apply(next: SidebarChoices) {
    setLastTried(next);
    setState('saving');
    try {
      await save(next);
      setState('saved');
    } catch {
      setState('failed');
    }
  }

  function toggleGroup(id: string, show: boolean) {
    if (id === 'wisdom') {
      setState('saving');
      setHideWisdom(!show).then(() => setState('saved'), () => setState('failed'));
      return;
    }
    const hiddenGroups = show ? choices.hiddenGroups.filter((group) => group !== id) : [...choices.hiddenGroups, id];
    void apply({ ...choices, hiddenGroups });
  }

  function toggleLink(to: string, show: boolean) {
    const hiddenLinks = show ? choices.hiddenLinks.filter((link) => link !== to) : [...choices.hiddenLinks, to];
    void apply({ ...choices, hiddenLinks });
  }

  function togglePin(to: string) {
    if (choices.pinned.includes(to)) {
      setPinFull(false);
      void apply({ ...choices, pinned: choices.pinned.filter((pin) => pin !== to) });
    } else if (choices.pinned.length >= MAX_PINS) {
      setPinFull(true);
    } else {
      setPinFull(false);
      void apply({ ...choices, pinned: [...choices.pinned, to] });
    }
  }

  function toggleSignal(id: NavSignal | 'all', show: boolean) {
    const signalsOff = show ? choices.signalsOff.filter((signal) => signal !== id) : [...choices.signalsOff, id];
    void apply({ ...choices, signalsOff });
  }

  async function reset() {
    setUndo({ choices, hideWisdom });
    window.clearTimeout(undoTimer.current);
    undoTimer.current = window.setTimeout(() => setUndo(null), 10_000);
    if (hideWisdom) await setHideWisdom(false).catch(() => setState('failed'));
    await apply(NO_CHOICES);
  }

  async function undoReset() {
    if (!undo) return;
    window.clearTimeout(undoTimer.current);
    const before = undo;
    setUndo(null);
    if (before.hideWisdom) await setHideWisdom(true).catch(() => setState('failed'));
    await apply(before.choices);
  }

  const noSignals = choices.signalsOff.includes('all');

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm" aria-labelledby="customise-sidebar-title">
      <DialogTitle id="customise-sidebar-title">{tr('Customise sidebar')}</DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          {tr('Saved to your account, so your phone shows the same. Search still finds hidden pages.')}
        </Typography>

        <Typography component="h3" variant="subtitle2" sx={{ mb: 1 }}>{tr('Groups')}</Typography>
        <Stack sx={{ mb: 3 }}>
          {groups.map((group) => {
            const shown = group.id === 'wisdom' ? !hideWisdom : !choices.hiddenGroups.includes(group.id);
            return (
              <FormControlLabel key={group.id} sx={{ minHeight: 44 }}
                control={<Switch checked={shown} onChange={(event) => toggleGroup(group.id, event.target.checked)} />}
                label={t(group.fullLabel ?? group.label)} />
            );
          })}
        </Stack>

        <Typography component="h3" variant="subtitle2">{tr('Links')}</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
          {tr('Pin up to 5 to the top of Home · {count} pinned', { count: choices.pinned.length })}
        </Typography>
        {pinFull && (
          <Typography role="alert" variant="body2" color="error" sx={{ mb: 1 }}>{tr('You can pin up to 5. Unpin one first.')}</Typography>
        )}
        <Stack spacing={2} sx={{ mb: 3 }}>
          {[{ id: 'home', label: tr('Home'), items: homeLinks }, ...groups].map((group) => (
            <Box key={group.id}>
              <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>{t(group.label)}</Typography>
              {group.items.map((item) => {
                const locked = UNHIDEABLE_LINKS.includes(item.to);
                const pinned = choices.pinned.includes(item.to);
                const name = t(item.label);
                return (
                  <Box key={item.to} sx={{ display: 'flex', alignItems: 'center', gap: 1, minHeight: 44 }}>
                    <FormControlLabel sx={{ flex: 1, mr: 0 }}
                      control={<Switch size="small" checked={locked || !choices.hiddenLinks.includes(item.to)} disabled={locked}
                        onChange={(event) => toggleLink(item.to, event.target.checked)} />}
                      label={name} />
                    {group.id !== 'home' && (
                      <ToggleButton value="pin" size="small" selected={pinned} onChange={() => togglePin(item.to)}
                        aria-label={pinned ? tr('Unpin {name}', { name }) : tr('Pin {name}', { name })} sx={{ minWidth: 44, minHeight: 36 }}>
                        {pinned ? <PinOff size={ICON_SIZE.control} aria-hidden /> : <Pin size={ICON_SIZE.control} aria-hidden />}
                      </ToggleButton>
                    )}
                  </Box>
                );
              })}
            </Box>
          ))}
        </Stack>

        <Typography component="h3" variant="subtitle2" sx={{ mb: 1 }}>{tr('Signals')}</Typography>
        <Stack>
          <FormControlLabel sx={{ minHeight: 44 }}
            control={<Switch checked={noSignals} onChange={(event) => toggleSignal('all', !event.target.checked)} />}
            label={tr('Show no signals')} />
          {SIGNALS.map((signal) => (
            <FormControlLabel key={signal.id} sx={{ minHeight: 44 }}
              control={<Switch disabled={noSignals} checked={!noSignals && !choices.signalsOff.includes(signal.id)}
                onChange={(event) => toggleSignal(signal.id, event.target.checked)} />}
              label={tr(signal.label)} />
          ))}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: 1, px: 3, pb: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Button variant="secondary" onClick={() => void reset()}>{tr('Reset to default')}</Button>
          {undo && <Button variant="text" onClick={() => void undoReset()}>{tr('Undo')}</Button>}
          <Typography variant="body2" color={state === 'failed' ? 'error' : 'text.secondary'} aria-live="polite">
            {state === 'saving' && tr('Saving…')}
            {state === 'saved' && tr('Saved')}
            {state === 'failed' && tr('Not saved')}
          </Typography>
          {state === 'failed' && lastTried && <Button variant="text" onClick={() => void apply(lastTried)}>{tr('Try again')}</Button>}
        </Box>
        <Button onClick={onClose}>{tr('Done')}</Button>
      </DialogActions>
    </Dialog>
  );
}
