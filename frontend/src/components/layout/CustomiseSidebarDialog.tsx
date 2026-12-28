import { useEffect, useRef, useState, type ReactNode } from 'react';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Switch from '@mui/material/Switch';
import FormControlLabel from '@mui/material/FormControlLabel';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import IconButton from '@mui/material/IconButton';
import ToggleButton from '@mui/material/ToggleButton';
import { ArrowDown, ArrowUp, Pin, PinOff } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useI18n } from '@/i18n/I18nContext';
import { useHideWisdom } from '../../hooks/useHideWisdom';
import { useSidebarChoices } from '../../hooks/useSidebarChoices';
import { Button } from '../common/Button';
import { ChevronIcon } from '../common/concept-icons';
import { Disclosure } from '../common/Disclosure';
import { NO_CHOICES, UNHIDEABLE_LINKS, currentPins, hiddenLinkCount, navGroupsFor, type NavGroup, type NavItem, type NavSignal, type SidebarChoices } from './nav-items';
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

const ROW = { display: 'flex', alignItems: 'center', gap: 1, minHeight: 44 } as const;

function PinButton({ name, pinned, onToggle }: Readonly<{ name: string; pinned: boolean; onToggle: () => void }>) {
  return (
    <ToggleButton value="pin" size="small" selected={pinned} onChange={onToggle}
      aria-label={pinned ? tr('Unpin {name}', { name }) : tr('Pin {name}', { name })} sx={{ minWidth: 44, minHeight: 44 }}>
      {pinned ? <PinOff size={ICON_SIZE.control} aria-hidden /> : <Pin size={ICON_SIZE.control} aria-hidden />}
    </ToggleButton>
  );
}

/** At the end of the list it stays in reach, so the keyboard does not lose its place, but does nothing. */
function MoveButton({ label, off, onClick, children }: Readonly<{ label: string; off: boolean; onClick: () => void; children: ReactNode }>) {
  return (
    <IconButton aria-label={label} aria-disabled={off || undefined} onClick={off ? undefined : onClick}
      sx={{ minWidth: 44, minHeight: 44, opacity: off ? 0.4 : 1 }}>
      {children}
    </IconButton>
  );
}

type SaveState = 'idle' | 'saving' | 'saved' | 'failed';

/**
 * V77 (FR-77-07 to FR-77-12, FR-77-16): hide groups or links, pin up to five
 * links to the top of Home, switch signals off, and reset. Saved to the
 * account. The Wisdom group's switch is Hide the wisdom tools (D-77-4).
 * The current page's group and Today cannot be hidden from here.
 * V117 (FR-117-18 to FR-117-20): three folded parts that say their state, and
 * pinned links that move up and down.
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
  const [openPart, setOpenPart] = useState<'pinned' | 'links' | 'numbers' | null>(null);
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const undoTimer = useRef<number | undefined>(undefined);
  // Every group and link this person may see, whatever is hidden now.
  const groups = navGroupsFor(user, false).filter((group) => !group.flat && group.id !== 'admin');
  const homeLinks = navGroupsFor(user, false).filter((group) => group.flat && group.id === 'home').flatMap((group) => group.items);

  const everyLink = [...homeLinks, ...groups.flatMap((group) => group.items)];
  // The pins as the menu shows them; an address it no longer knows is left out (V80: two old ones are one page now).
  const pinnedLinks = currentPins(choices);
  const pins = pinnedLinks.map((to) => everyLink.find((item) => item.to === to)).filter((item): item is NavItem => Boolean(item));
  const hidden = hiddenLinkCount(user, hideWisdom, choices);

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
    if (pinnedLinks.includes(to)) {
      setPinFull(false);
      void apply({ ...choices, pinned: pinnedLinks.filter((pin) => pin !== to) });
    } else if (pins.length >= MAX_PINS) {
      setPinFull(true);
    } else {
      setPinFull(false);
      void apply({ ...choices, pinned: [...pins.map((item) => item.to), to] });
    }
  }

  /** FR-117-19: changes places with the pin above or below it. */
  function movePin(index: number, by: -1 | 1) {
    const order = pins.map((item) => item.to);
    [order[index], order[index + by]] = [order[index + by], order[index]];
    void apply({ ...choices, pinned: order });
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
  const signalsOff = SIGNALS.filter((signal) => choices.signalsOff.includes(signal.id)).length;
  let numbersState = signalsOff > 0 ? tr('{count} off', { count: signalsOff }) : tr('All on');
  if (noSignals || signalsOff === SIGNALS.length) numbersState = tr('All off');

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm" aria-labelledby="customise-sidebar-title">
      <DialogTitle id="customise-sidebar-title">{tr('Customise sidebar')}</DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          {tr("Saved to your account. Your phone's menu shows the same. The bar at the bottom does not change. Search still finds hidden pages.")}
        </Typography>

        <Disclosure label={tr('Pinned')} open={openPart === 'pinned'} onToggle={(open) => setOpenPart(open ? 'pinned' : null)}
          hint={pins.length > 0 ? tr('{count} pinned', { count: pins.length }) : tr('Nothing pinned')}>
          <div className="field-full">
            {pins.length === 0 && (
              <Typography variant="body2" color="text.secondary">{tr('Pin a link under Groups and links to keep it at the top of Home.')}</Typography>
            )}
            {pins.map((item, index) => {
              const name = t(item.label);
              return (
                <Box key={item.to} sx={ROW}>
                  <Typography variant="body2" sx={{ flex: 1, minWidth: 0 }}>{name}</Typography>
                  <MoveButton label={tr('Move {title} up', { title: name })} off={index === 0} onClick={() => movePin(index, -1)}><ArrowUp size={ICON_SIZE.control} aria-hidden /></MoveButton>
                  <MoveButton label={tr('Move {title} down', { title: name })} off={index === pins.length - 1} onClick={() => movePin(index, 1)}><ArrowDown size={ICON_SIZE.control} aria-hidden /></MoveButton>
                  <PinButton name={name} pinned onToggle={() => togglePin(item.to)} />
                </Box>
              );
            })}
          </div>
        </Disclosure>

        <Disclosure label={tr('Groups and links')} open={openPart === 'links'} onToggle={(open) => setOpenPart(open ? 'links' : null)}
          hint={hidden > 0 ? tr('{count} hidden', { count: hidden }) : tr('Nothing hidden')}>
          <div className="field-full">
            <Typography variant="body2" color="text.secondary">
              {tr('Pin up to 5 to the top of Home · {count} pinned', { count: pins.length })}
            </Typography>
            {pinFull && <Typography role="alert" variant="body2" color="error">{tr('You can pin up to 5. Unpin one first.')}</Typography>}
            {[{ id: 'home', label: tr('Home'), items: homeLinks } as NavGroup, ...groups].map((group) => {
              const name = t(group.fullLabel ?? group.label);
              const open = openGroup === group.id;
              const shown = group.id === 'wisdom' ? !hideWisdom : !choices.hiddenGroups.includes(group.id);
              return (
                <Box key={group.id}>
                  <Box sx={ROW}>
                    {group.id === 'home' ? <Typography variant="body1" sx={{ flex: 1 }}>{name}</Typography> : (
                      <FormControlLabel sx={{ flex: 1, mr: 0 }} label={name}
                        control={<Switch checked={shown} onChange={(event) => toggleGroup(group.id, event.target.checked)} />} />
                    )}
                    <IconButton aria-expanded={open} aria-label={tr('Links of {name}', { name })} onClick={() => setOpenGroup(open ? null : group.id)}
                      sx={{ minWidth: 44, minHeight: 44 }}>
                      <ChevronIcon size={ICON_SIZE.control} aria-hidden style={{ transform: open ? 'none' : 'rotate(-90deg)' }} />
                    </IconButton>
                  </Box>
                  {open && group.items.map((item) => {
                    const locked = UNHIDEABLE_LINKS.includes(item.to);
                    const link = t(item.label);
                    return (
                      <Box key={item.to} sx={{ ...ROW, pl: 2 }}>
                        <FormControlLabel sx={{ flex: 1, mr: 0 }}
                          control={<Switch size="small" checked={locked || !choices.hiddenLinks.includes(item.to)} disabled={locked}
                            onChange={(event) => toggleLink(item.to, event.target.checked)} />}
                          label={link} />
                        {group.id !== 'home' && <PinButton name={link} pinned={pinnedLinks.includes(item.to)} onToggle={() => togglePin(item.to)} />}
                      </Box>
                    );
                  })}
                </Box>
              );
            })}
          </div>
        </Disclosure>

        <Disclosure label={tr('Numbers')} open={openPart === 'numbers'} onToggle={(open) => setOpenPart(open ? 'numbers' : null)} hint={numbersState}>
          <div className="field-full">
            <FormControlLabel sx={{ display: 'flex', minHeight: 44 }}
              control={<Switch checked={noSignals} onChange={(event) => toggleSignal('all', !event.target.checked)} />}
              label={tr('Show no numbers')} />
            {SIGNALS.map((signal) => (
              <FormControlLabel key={signal.id} sx={{ display: 'flex', minHeight: 44 }}
                control={<Switch disabled={noSignals} checked={!noSignals && !choices.signalsOff.includes(signal.id)}
                  onChange={(event) => toggleSignal(signal.id, event.target.checked)} />}
                label={tr(signal.label)} />
            ))}
          </div>
        </Disclosure>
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
