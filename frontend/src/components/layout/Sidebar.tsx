import { useRef, useState, type MouseEvent, Suspense } from 'react';
import { ChevronsUpDown, LogOut } from 'lucide-react';
import { flushSync } from 'react-dom';
import { NavLink, useLocation, useNavigate } from 'react-router';
import Drawer from '@mui/material/Drawer';
import Toolbar from '@mui/material/Toolbar';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Tooltip from '@mui/material/Tooltip';
import Divider from '@mui/material/Divider';
import Box from '@mui/material/Box';
import Popover from '@mui/material/Popover';
import Typography from '@mui/material/Typography';
import Avatar from '@mui/material/Avatar';
import ButtonBase from '@mui/material/ButtonBase';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import { useAuth } from '@/context/AuthContext';
import { useInterfaceStyle } from '@/hooks/useInterfaceStyle';
import { useI18n } from '@/i18n/I18nContext';
import { useHideWisdom } from '../../hooks/useHideWisdom';
import { useSidebarChoices } from '../../hooks/useSidebarChoices';
import { signalFor, useNavAttention, useNavAttentionAtPageChange } from '../../hooks/useNavAttention';
import {
  DEFAULT_OPEN_GROUPS, accountMenuItems, activeNavTo, coachItem, groupIdFor, hiddenLinkCount, navGroupsFor, navPathname,
  type NavGroup, type NavItem,
} from './nav-items';
import { useCommandPalette } from './command-palette-context';
import { useSidebarState } from './sidebar-context';
import { ChevronIcon, CustomiseIcon, SearchIcon } from '../common/concept-icons';
import { BrandMark, SidebarLogo } from '../common/BrandMark';
import { LOGO_SIZE } from '../../design/sizes';
import { tr } from '../../i18n/translate';
import { ICON_SIZE } from '../../design/sizes';
import { lazyPart } from '../common/lazyPart';

// V130 (FR-130-17): downloaded when the person asks to change the menu.
const CustomiseSidebarDialog = lazyPart(() => import('./CustomiseSidebarDialog').then((module) => ({ default: module.CustomiseSidebarDialog })));

// V77 (FR-77-18): DESIGN.md's sidebar width.
const DRAWER_WIDTH = 232;
const DRAWER_WIDTH_COLLAPSED = 64;

const MUTED = 'var(--sidebar-muted)';

function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase() || 'VM';
}

/**
 * The modifier this device's users actually press. Printing ⌘ to a Windows user
 * is worse than printing nothing — it names a key their keyboard does not have.
 * Matches the check in GlobalShortcuts, which accepts either modifier.
 */
function shortcutModifier() {
  if (typeof navigator === 'undefined') {
    return 'Ctrl';
  }
  return /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent) ? '⌘' : 'Ctrl';
}

/**
 * FR-48.3, V77 (FR-77-21): the sidebar's search affordance, in every style.
 *
 * It is a button, not an input, and that is deliberate: it opens the command
 * palette, which has its own field. Rendering a real text input here would mean
 * two search boxes, one of which throws its own keystrokes away the moment the
 * palette takes focus.
 */
function SidebarSearch() {
  const { openPalette } = useCommandPalette();
  const { mobileOpen, closeMobile } = useSidebarState();

  // V117 (FR-117-03): the phone's menu closes first, and its focus goes back to the page, so that
  // closing Search leads there too. In one step, so a phone still opens its keyboard.
  function search() {
    if (mobileOpen) flushSync(closeMobile);
    openPalette();
  }

  return (
    <Box sx={{ px: 1.5, pb: 1 }}>
      <ButtonBase
        onClick={search}
        // WCAG 2.5.3: the accessible name is the visible word, so speech users
        // can say what they see. The shortcut is announced through
        // aria-keyshortcuts and the kbd is hidden from assistive tech.
        aria-keyshortcuts="Control+K Meta+K"
        sx={{
          width: '100%',
          minHeight: 40,
          display: 'flex',
          alignItems: 'center',
          gap: 1.5,
          px: 1.5,
          borderRadius: 'var(--radius-md)',
          border: '1px solid',
          borderColor: 'var(--sidebar-control-border)',
          // Solid inside the floating sidebar (D-26-4).
          bgcolor: 'var(--style-card-bg)',
          color: MUTED,
          fontFamily: 'inherit',
          transition: (theme) => theme.transitions.create(['border-color', 'background-color'], { duration: 120 }),
          '&:hover': { borderColor: 'primary.main' },
        }}
      >
        <SearchIcon size={ICON_SIZE.control} aria-hidden />
        <Typography component="span" sx={{ flex: 1, textAlign: 'left', fontSize: 'var(--font-body-sm)', fontFamily: 'inherit' }} noWrap>
          {tr('Search')}
        </Typography>
        <Box
          component="kbd"
          aria-hidden="true"
          sx={{
            px: '5px',
            borderRadius: '4px',
            border: '1px solid',
            borderColor: 'var(--sidebar-control-border)',
            fontFamily: 'inherit',
            fontSize: 'var(--font-caption)',
            lineHeight: 1.6,
            flexShrink: 0,
          }}
        >
          {shortcutModifier()} K
        </Box>
      </ButtonBase>
    </Box>
  );
}

function Brand({ collapsed }: { collapsed: boolean }) {
  return (
    <Toolbar disableGutters sx={{ display: 'flex', alignItems: 'center', minHeight: { xs: 56, sm: 56 },
      pt: collapsed ? 1.5 : '18px', pb: 1.5, px: collapsed ? 0 : 2, justifyContent: collapsed ? 'center' : 'flex-start' }}>
      {collapsed
        ? <BrandMark size={LOGO_SIZE.rail} />
        : <SidebarLogo size={LOGO_SIZE.sidebar} label={tr('Vision Map')} />}
    </Toolbar>
  );
}

/**
 * The account card at the foot. V77 (FR-77-22): the person's name and email in
 * every style; the version moves into the menu.
 */
function NavUser({ collapsed, modern, onCustomise }: { collapsed: boolean; modern: boolean; onCustomise: () => void }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);

  function handleOpen(event: MouseEvent<HTMLElement>) {
    setAnchorEl(event.currentTarget);
  }

  function handleLogout() {
    setAnchorEl(null);
    logout();
  }

  const name = user?.fullName ?? tr('Workspace');
  const email = user?.email ?? '';

  return (
    <>
      <ButtonBase
        onClick={handleOpen}
        // No aria-label: the visible name and email already name this button, and
        // a separate label must repeat all of that text anyway (WCAG 2.5.3).
        // On the rail the initials are the visible text, so the name starts with them.
        aria-label={collapsed ? `${initials(name)}, ${name}` : undefined}
        sx={{
          width: '100%',
          minHeight: 52,
          display: 'flex',
          alignItems: 'center',
          gap: 1.5,
          px: 1.5,
          py: 1,
          borderRadius: 'var(--radius-md)',
          fontFamily: 'inherit',
          justifyContent: collapsed ? 'center' : 'flex-start',
          ...(modern && !collapsed
            ? {
                // A solid card inside the floating sidebar (D-26-4).
                bgcolor: 'var(--style-card-bg)',
                border: 'var(--style-card-border)',
              }
            : null),
          '&:hover': { bgcolor: 'action.hover' },
        }}
      >
        <Avatar sx={{ width: 32, height: 32, fontSize: 'var(--font-meta)', fontWeight: 700, fontFamily: 'inherit', bgcolor: 'var(--sidebar-avatar)', color: 'var(--foreground)' }}>
          {initials(name)}
        </Avatar>
        {!collapsed && (
          <>
            <Box sx={{ flex: 1, overflow: 'hidden', textAlign: 'left' }}>
              <Typography sx={{ fontSize: 'var(--font-body-sm)', fontWeight: 700, fontFamily: 'inherit' }} noWrap>{name}</Typography>
              <Typography sx={{ fontSize: 'var(--font-caption)', color: MUTED, fontFamily: 'inherit' }} noWrap component="div">{email}</Typography>
            </Box>
            <ChevronsUpDown size={ICON_SIZE.control} aria-hidden />
          </>
        )}
      </ButtonBase>
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={() => setAnchorEl(null)}
        anchorOrigin={{ vertical: 'top', horizontal: 'left' }}
        transformOrigin={{ vertical: 'bottom', horizontal: 'left' }}
      >
        {/* V37 (D-37-4): the settings pages live here, out of the daily list. */}
        {accountMenuItems.map((item) => (
          <MenuItem key={item.to} onClick={() => { setAnchorEl(null); navigate(item.to); }}>
            <ListItemIcon sx={{ minWidth: 32 }}>
              <item.icon size={ICON_SIZE.control} />
            </ListItemIcon>
            {tr(item.label)}
          </MenuItem>
        ))}
        {/* V77 (FR-77-07): Customise sidebar is also here. */}
        <MenuItem onClick={() => { setAnchorEl(null); onCustomise(); }}>
          <ListItemIcon sx={{ minWidth: 32 }}>
            <CustomiseIcon size={ICON_SIZE.control} />
          </ListItemIcon>
          {tr('Customise sidebar')}
        </MenuItem>
        <Divider />
        <MenuItem onClick={handleLogout}>
          <ListItemIcon sx={{ minWidth: 32 }}>
            <LogOut size={ICON_SIZE.control} />
          </ListItemIcon>
          {tr('Log out')}
        </MenuItem>
        {/* V77 (FR-77-22): the version, read-only, last. */}
        <MenuItem disabled sx={{ fontSize: 'var(--font-caption)' }}>
          {tr('Version {version}', { version: String(import.meta.env.VITE_APP_VERSION ?? '') })}
        </MenuItem>
      </Menu>
    </>
  );
}

/**
 * One link row, in the open sidebar and in a rail flyout. V77 (FR-77-19): the
 * current page has the primary tint in every style; Classic keeps its left
 * bar inside the tint (D-77-8). FR-77-14: a signal sits at the row's end and
 * is part of the link's name.
 */
function NavRow({ item, active, collapsed, classic, onNavigate, label }: {
  item: NavItem; active: boolean; collapsed: boolean; classic: boolean; onNavigate: () => void; label?: string;
}) {
  const { t } = useI18n();
  const { choices } = useSidebarChoices(null);
  const attention = useNavAttention();
  const name = label ?? t(item.label);
  const signal = signalFor(item.signal, attention, choices.signalsOff);
  const button = (
    <ListItemButton
      component={NavLink}
      to={item.to}
      end={item.to === '/'}
      selected={active}
      onClick={onNavigate}
      aria-label={collapsed ? (signal ? `${name}, ${signal.spoken}` : name) : undefined}
      sx={{
        position: 'relative',
        minHeight: collapsed ? 44 : { xs: 44, md: 40 },
        width: collapsed ? 44 : 'auto',
        mx: collapsed ? 'auto' : 0,
        justifyContent: collapsed ? 'center' : 'flex-start',
        px: collapsed ? 0 : 1.5,
        borderRadius: 'var(--radius-md)',
        color: 'var(--foreground)',
        transition: (theme) => theme.transitions.create(['background-color', 'border-color', 'color'], { duration: 120 }),
        '&:hover': { bgcolor: 'var(--sidebar-hover)' },
        '&.Mui-selected, &.Mui-selected:hover': {
          bgcolor: 'var(--sidebar-accent)',
          color: 'var(--sidebar-accent-foreground)',
        },
        '&.Mui-selected .MuiListItemText-primary': { fontWeight: 700 },
      }}
    >
      <ListItemIcon sx={{ minWidth: 0, mr: collapsed ? 0 : 1.5, justifyContent: 'center', color: 'inherit' }}>
        <item.icon size={ICON_SIZE.nav} aria-hidden />
      </ListItemIcon>
      {!collapsed && (
        <ListItemText primary={signal ? <>{name}<span className="sr-only">, {signal.spoken}</span></> : name}
          slotProps={{ primary: { noWrap: true, sx: { fontSize: 'var(--font-body-sm)', fontFamily: 'inherit' } } }} sx={{ minWidth: 0, my: 0 }} />
      )}
      {signal && !collapsed && (
        <Box component="span" aria-hidden sx={{ ml: 1, fontSize: 'var(--font-caption)', fontWeight: 700, color: MUTED, flexShrink: 0 }}>
          {signal.text}
        </Box>
      )}
      {signal && collapsed && <SignalDot />}
    </ListItemButton>
  );
  return collapsed ? <Tooltip title={name} placement="right">{button}</Tooltip> : button;
}

/** FR-77-14: on the collapsed rail, a small neutral dot says "something waits here". */
function SignalDot() {
  return <Box component="span" aria-hidden sx={{ position: 'absolute', top: 8, right: 8, width: 7, height: 7, borderRadius: '50%', bgcolor: MUTED }} />;
}

const OPEN_GROUPS_KEY = 'vms.sidebar.openGroups';
const NOTICE_KEY = 'vms.sidebar.v77NoticeSeen';

/**
 * D-37-2: remembered on this device only. V77 (FR-77-05, D-77-3): with nothing
 * stored, My plan starts open; stored ids that no longer exist do nothing.
 */
function readOpenGroups(): string[] {
  try {
    const raw = localStorage.getItem(OPEN_GROUPS_KEY);
    if (raw === null) return DEFAULT_OPEN_GROUPS;
    const stored = JSON.parse(raw) as unknown;
    return Array.isArray(stored) ? stored.filter((value): value is string => typeof value === 'string') : DEFAULT_OPEN_GROUPS;
  } catch {
    return DEFAULT_OPEN_GROUPS;
  }
}

function writeOpenGroups(groups: string[]) {
  try {
    localStorage.setItem(OPEN_GROUPS_KEY, JSON.stringify(groups));
  } catch {
    // Without storage the groups still fold for this visit.
  }
}

function readFlag(key: string): boolean {
  try {
    return localStorage.getItem(key) === 'true';
  } catch {
    return false;
  }
}

/** V117 (FR-117-16): what waits in a group, in the words a screen reader hears: "1 blocking, Weekly Review due". */
function useWaitingWords() {
  const { t } = useI18n();
  const { choices } = useSidebarChoices(null);
  const attention = useNavAttention();
  return (group: NavGroup) => group.items.flatMap((item) => {
    const signal = signalFor(item.signal, attention, choices.signalsOff);
    if (!signal) return [];
    return item.signal === 'weeklyReview' || item.signal === 'monthlyReview' ? `${t(item.label)} ${signal.spoken}` : signal.spoken;
  });
}

/** What both the open list and the rail need to know about the sidebar right now. */
function useNavModel() {
  const location = useLocation();
  const { user, token } = useAuth();
  const { hidden: hideWisdom } = useHideWisdom(token);
  const { choices } = useSidebarChoices(token);
  const pathname = navPathname(location.pathname);
  const allItems = navGroupsFor(user, false).flatMap((group) => group.items);
  const currentTo = activeNavTo(pathname, allItems, location.search);
  const groups = navGroupsFor(user, hideWisdom, choices, currentTo);
  const activeTo = activeNavTo(pathname, groups.flatMap((group) => group.items), location.search);
  const currentGroup = groupIdFor(location.pathname, groups, location.search);
  return {
    groups, activeTo, currentGroup, pathname,
    hiddenCount: hiddenLinkCount(user, hideWisdom, choices),
  };
}

function NavList({ onNavigate, classic, onCustomise }: { onNavigate: () => void; classic: boolean; onCustomise: () => void }) {
  const { t } = useI18n();
  const { choices } = useSidebarChoices(null);
  const { groups, activeTo, currentGroup, pathname, hiddenCount } = useNavModel();
  const attention = useNavAttentionAtPageChange();
  const waitingWords = useWaitingWords();
  // V37 (D-37-2, BR-37-3): the current page's group is always open; the others
  // stay as the person left them, on this device only.
  const [openGroups, setOpenGroups] = useState<string[]>(readOpenGroups);
  const [noticeSeen, setNoticeSeen] = useState(() => readFlag(NOTICE_KEY));

  function toggle(id: string) {
    const next = openGroups.includes(id) ? openGroups.filter((open) => open !== id) : [...openGroups, id];
    setOpenGroups(next);
    writeOpenGroups(next);
  }

  function dismissNotice() {
    setNoticeSeen(true);
    try {
      localStorage.setItem(NOTICE_KEY, 'true');
    } catch {
      // Shown again next visit; nothing else depends on it.
    }
  }

  return (
    <Box>
      {/* V77 (Q-77-5): a one-time note about the new order. V98 (FR-98-30): only for who knew the old one. */}
      {!noticeSeen && choices.knewOldOrder && (
        <Box role="note" sx={{ mx: 1.5, mb: 1, p: 1.25, borderRadius: 'var(--style-radius-nav)', bgcolor: 'var(--style-card-bg)', border: 1, borderColor: 'divider' }}>
          <Typography variant="caption" component="p" sx={{ m: 0, whiteSpace: 'normal' }}>
            {tr('The sidebar has a new order. Search finds any page.')}
          </Typography>
          <ButtonBase onClick={dismissNotice} sx={{ mt: 0.5, minHeight: 32, px: 1, borderRadius: 'var(--radius-sm)', color: 'primary.main', fontWeight: 600, fontSize: 'var(--font-caption)' }}>
            {tr('Got it')}
          </ButtonBase>
        </Box>
      )}
      <List sx={{ px: 1 }}>
        {groups.map((group) => {
          const isCurrent = group.id === currentGroup;
          const open = group.flat || isCurrent || openGroups.includes(group.id);
          const listId = `nav-group-${group.id}`;
          // V117 (FR-117-15, D-117-2): under a folded heading, the links where something waits stay.
          const shown = open ? group.items : group.items.filter((item) => signalFor(item.signal, attention, choices.signalsOff));
          const waiting = open ? [] : waitingWords(group);
          const heading = (
            <ButtonBase
              // The current page's group can't fold (BR-37-3); its heading still says it is open.
              onClick={isCurrent ? undefined : () => toggle(group.id)}
              aria-disabled={isCurrent || undefined}
              aria-expanded={open}
              aria-controls={listId}
              aria-label={waiting.length > 0 ? [t(group.label), tr('folded'), ...waiting].join(', ') : undefined}
              sx={{
                width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1,
                pt: 2, pb: 0.5, px: 1.5, borderRadius: 'var(--radius-md)', fontFamily: 'inherit',
                color: MUTED,
              }}
            >
              {/* V77 (FR-77-17): sentence case, no letter-spacing, one line, 13px bold. */}
              <Typography component="span" noWrap sx={{ fontSize: 'var(--font-meta)', fontWeight: 700, fontFamily: 'inherit', minWidth: 0, textAlign: 'left' }}>
                {t(group.label)}
              </Typography>
              <ChevronIcon size={ICON_SIZE.inline} aria-hidden style={{ flexShrink: 0, transform: open ? 'none' : 'rotate(-90deg)', transition: 'transform 120ms' }} />
            </ButtonBase>
          );
          return (
            <li key={group.id} style={{ listStyle: 'none' }}>
              {!group.flat && (group.fullLabel
                // FR-77-04: the framework's full name on the short heading.
                ? <Tooltip describeChild title={t(group.fullLabel)} placement="right">{heading}</Tooltip>
                : heading)}
              {shown.length > 0 && (
                <List disablePadding id={listId}>
                  {shown.map((item) => (
                    <ListItem key={item.to} disablePadding sx={{ display: 'block', mb: '2px' }}>
                      <NavRow item={item} active={item.to === activeTo} collapsed={false} classic={classic} onNavigate={onNavigate} />
                    </ListItem>
                  ))}
                  {group.id === 'home' && (
                    // V77 (FR-77-20, D-77-7): the Assistant is a quiet row at the end of Home.
                    <ListItem disablePadding sx={{ display: 'block', mb: 0.25 }}>
                      <NavRow item={coachItem} active={pathname.startsWith(coachItem.to)} collapsed={false}
                        classic={classic} onNavigate={onNavigate} />
                    </ListItem>
                  )}
                </List>
              )}
            </li>
          );
        })}
        <li style={{ listStyle: 'none' }}>
          <ListItemButton onClick={onCustomise} sx={{ mt: 2, minHeight: { xs: 44, md: 40 }, px: 1.5, borderRadius: 'var(--radius-md)', color: MUTED,
            '&:hover': { bgcolor: 'var(--sidebar-hover)' } }}>
            <ListItemIcon sx={{ minWidth: 0, mr: 1.5, color: 'inherit' }}><CustomiseIcon size={ICON_SIZE.nav} aria-hidden /></ListItemIcon>
            <ListItemText primary={hiddenCount > 0 ? tr('{count} hidden · Customise', { count: hiddenCount }) : tr('Customise')}
              slotProps={{ primary: { noWrap: true, sx: { fontSize: 'var(--font-body-sm)', fontFamily: 'inherit' } } }} sx={{ my: 0 }} />
          </ListItemButton>
        </li>
      </List>
    </Box>
  );
}

/**
 * V77 (FR-77-24, FR-77-25, D-77-6): the collapsed rail. Home's links (and
 * pins) and the Assistant keep their own icons; every other group is one icon
 * that opens its links in a flyout. Escape closes it and returns focus.
 */
function RailList({ onNavigate, classic }: { onNavigate: () => void; classic: boolean }) {
  const { groups, activeTo, currentGroup, pathname } = useNavModel();
  return (
    <List sx={{ px: 1 }}>
      {groups.map((group, index) => (
        <li key={group.id} style={{ listStyle: 'none' }}>
          {index > 0 && <Divider sx={{ my: 0.75 }} />}
          {group.flat
            ? group.items.map((item) => (
                <Box key={item.to} sx={{ mb: 0.25 }}>
                  <NavRow item={item} active={item.to === activeTo} collapsed classic={classic} onNavigate={onNavigate} />
                </Box>
              ))
            : <RailGroup group={group} current={group.id === currentGroup} activeTo={activeTo} classic={classic} onNavigate={onNavigate} />}
          {group.id === 'home' && (
            <NavRow item={coachItem} active={pathname.startsWith(coachItem.to)} collapsed classic={classic}
              onNavigate={onNavigate} />
          )}
        </li>
      ))}
    </List>
  );
}

function RailGroup({ group, current, activeTo, classic, onNavigate }: {
  group: NavGroup; current: boolean; activeTo: string | null; classic: boolean; onNavigate: () => void;
}) {
  const { t } = useI18n();
  const waiting = useWaitingWords()(group);
  const anchor = useRef<HTMLDivElement | null>(null);
  const [open, setOpen] = useState(false);
  const name = t(group.fullLabel ?? group.label);
  const Icon = group.icon ?? group.items[0].icon;
  const flyoutId = `rail-flyout-${group.id}`;
  return (
    <>
      <Tooltip title={name} placement="right" disableHoverListener={open}>
        <ListItemButton
          ref={anchor}
          onClick={() => setOpen(true)}
          aria-label={[name, ...waiting].join(', ')}
          aria-haspopup="true"
          aria-expanded={open}
          aria-controls={open ? flyoutId : undefined}
          selected={current}
          sx={{
            position: 'relative', width: 44, height: 44, minHeight: 44, mx: 'auto', my: '2px', justifyContent: 'center', px: 0,
            borderRadius: 'var(--radius-md)', color: 'var(--foreground)',
            '&:hover': { bgcolor: 'var(--sidebar-hover)' },
            '&.Mui-selected, &.Mui-selected:hover': { bgcolor: 'var(--sidebar-accent)', color: 'var(--sidebar-accent-foreground)' },
          }}
        >
          <ListItemIcon sx={{ minWidth: 0, justifyContent: 'center', color: 'inherit' }}><Icon size={ICON_SIZE.nav} aria-hidden /></ListItemIcon>
          {waiting.length > 0 && <SignalDot />}
        </ListItemButton>
      </Tooltip>
      <Popover
        id={flyoutId}
        open={open}
        anchorEl={anchor.current}
        onClose={() => setOpen(false)}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'left' }}
        slotProps={{ paper: { sx: { width: DRAWER_WIDTH, p: 1, ml: 1, borderRadius: 'var(--radius-lg)', border: 1, borderColor: 'divider',
          boxShadow: 'var(--shadow-8)' } } }}
      >
        <Typography component="h2" sx={{ fontSize: 'var(--font-meta)', fontWeight: 700, fontFamily: 'inherit', color: MUTED, px: 1.5, pt: 0.5, pb: 1 }}>
          {name}
        </Typography>
        <List disablePadding aria-label={name}>
          {group.items.map((item) => (
            <ListItem key={item.to} disablePadding sx={{ display: 'block', mb: 0.25 }}>
              <NavRow item={item} active={item.to === activeTo} collapsed={false} classic={classic}
                onNavigate={() => { setOpen(false); onNavigate(); }} />
            </ListItem>
          ))}
        </List>
      </Popover>
    </>
  );
}

function SidebarContents({ collapsed, onNavigate }: { collapsed: boolean; onNavigate: () => void }) {
  // IS-FR-05: the navigation shape comes from the style's --style-nav-shape
  // token (pill for Modern and Liquid Glass, rect with an accent bar for
  // Classic), never from the style's name.
  const { navShape } = useInterfaceStyle();
  const modern = navShape !== 'rect';
  const { setCustomising } = useSidebarState();

  return (
    <Box component="nav" aria-label={tr('Sidebar')} sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <Brand collapsed={collapsed} />
      {/* Collapsed to an icon rail there is no room for the search row, and the
          ⌘K shortcut still works — so it is omitted rather than squeezed. */}
      {!collapsed && <SidebarSearch />}
      <Box sx={{ flexGrow: 1, overflowY: 'auto', overflowX: 'hidden', pt: 0.5, pb: 1 }}>
        {collapsed
          ? <RailList onNavigate={onNavigate} classic={!modern} />
          : <NavList onNavigate={onNavigate} classic={!modern} onCustomise={() => setCustomising(true)} />}
      </Box>
      {/* The mock's line above the account card, in every style. */}
      <Box sx={{ p: 1, borderTop: '1px solid', borderColor: 'divider' }}>
        <NavUser collapsed={collapsed} modern={modern} onCustomise={() => setCustomising(true)} />
      </Box>
    </Box>
  );
}

/**
 * BRD 26: the sidebar is a floating layer — glass in Liquid Glass, solid
 * otherwise. Below 600px global.css turns the drawer solid (§5.6).
 */
const sidebarPaper = {
  // Sunken in Modern, raised in Classic, glass in Liquid Glass (--style-sidebar-bg).
  bgcolor: 'var(--style-sidebar-bg)',
  backdropFilter: 'var(--style-blur)',
  WebkitBackdropFilter: 'var(--style-blur)',
} as const;

export function Sidebar() {
  const { open, mobileOpen, closeMobile, customising, setCustomising } = useSidebarState();

  return (
    <>
      {/* Mobile: temporary overlay drawer, always full width when open */}
      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={closeMobile}
        slotProps={{ paper: { className: 'app-sidebar' } }}
        sx={{
          display: { xs: 'block', md: 'none' },
          '& .MuiDrawer-paper': { ...sidebarPaper, width: DRAWER_WIDTH + 40, maxWidth: '85vw', boxSizing: 'border-box' },
        }}
      >
        <SidebarContents collapsed={false} onNavigate={closeMobile} />
      </Drawer>

      {/* Desktop: permanent rail, collapsible to icon-only width */}
      <Drawer
        variant="permanent"
        slotProps={{ paper: { className: 'app-sidebar' } }}
        sx={{
          display: { xs: 'none', md: 'block' },
          width: open ? DRAWER_WIDTH : DRAWER_WIDTH_COLLAPSED,
          flexShrink: 0,
          whiteSpace: 'nowrap',
          boxSizing: 'border-box',
          transition: (theme) => theme.transitions.create('width', {
            easing: theme.transitions.easing.sharp,
            duration: theme.transitions.duration.enteringScreen,
          }),
          '& .MuiDrawer-paper': {
            ...sidebarPaper,
            width: open ? DRAWER_WIDTH : DRAWER_WIDTH_COLLAPSED,
            overflowX: 'hidden',
            boxSizing: 'border-box',
            transition: (theme) => theme.transitions.create('width', {
              easing: theme.transitions.easing.sharp,
              duration: theme.transitions.duration.enteringScreen,
            }),
          },
        }}
      >
        <SidebarContents collapsed={!open} onNavigate={() => {}} />
      </Drawer>
      {customising && <Suspense fallback={null}><CustomiseSidebarDialog onClose={() => setCustomising(false)} /></Suspense>}
    </>
  );
}
