import { useEffect, useRef } from 'react';
import { NavLink, useLocation } from 'react-router';
import { useI18n } from '../../i18n/I18nContext';
import { useSidebarChoices } from '../../hooks/useSidebarChoices';
import { signalFor, useNavAttention } from '../../hooks/useNavAttention';
import { navPathname, type NavSignal } from './nav-items';
import { DashboardIcon, MoreIcon, TasksIcon, TodayIcon, VisionMapIcon } from '../common/concept-icons';
import { useSidebarState } from './sidebar-context';
import { tr } from '../../i18n/translate';
import { ICON_SIZE } from '../../design/sizes';

// V77 (FR-77-27): the four daily destinations in the sidebar's own order:
// run the day, do the tasks, work the map, see where you stand. Everything else
// lives behind More, which opens the full drawer. Icons come from the same
// concept vocabulary as the sidebar (docs/uxui-icons.md).
const TABS: { to: string; label: string; icon: typeof TodayIcon; signal?: NavSignal }[] = [
  { to: '/today', label: tr('Today'), icon: TodayIcon, signal: 'today' },
  { to: '/tasks', label: tr('Tasks'), icon: TasksIcon },
  { to: '/vision-map', label: tr('Map'), icon: VisionMapIcon },
  { to: '/', label: tr('Dashboard'), icon: DashboardIcon },
];

/**
 * Mobile-only bottom tab bar (hidden ≥md, where the sidebar rail takes over).
 * On a phone the rest of the sidebar sits behind More; the four core
 * destinations deserve to be one thumb-tap away. Today shows its signal.
 */
export function BottomNav() {
  const { t } = useI18n();
  const location = useLocation();
  const { toggle } = useSidebarState();
  const pathname = navPathname(location.pathname);
  const attention = useNavAttention();
  const { choices } = useSidebarChoices(null);
  const bar = useRef<HTMLElement>(null);

  // V76 (FR-76-54): long labels wrap and make the bar taller; a page's own bottom bar sits above it.
  useEffect(() => {
    if (!bar.current || typeof ResizeObserver === 'undefined') {
      return undefined;
    }
    const element = bar.current;
    const observer = new ResizeObserver(() => document.documentElement.style.setProperty('--bottom-nav-height', `${element.offsetHeight}px`));
    observer.observe(element);
    return () => {
      observer.disconnect();
      document.documentElement.style.removeProperty('--bottom-nav-height');
    };
  }, []);

  return (
    <nav ref={bar} className="bottom-nav" aria-label={tr('Primary')}>
      {TABS.map((tab) => {
        const active = tab.to === '/' ? pathname === '/' : pathname.startsWith(tab.to);
        const signal = signalFor(tab.signal, attention, choices.signalsOff);
        const name = t(tab.label);
        return (
          <NavLink
            key={tab.to}
            to={tab.to}
            className={`bottom-nav-item${active ? ' bottom-nav-item--active' : ''}`}
            aria-current={active ? 'page' : undefined}
          >
            <span className="bottom-nav-icon">
              <tab.icon size={ICON_SIZE.bar} aria-hidden />
              {signal && <span className="bottom-nav-signal" aria-hidden>{signal.text}</span>}
            </span>
            <span>{name}{signal && <span className="sr-only">, {signal.spoken}</span>}</span>
          </NavLink>
        );
      })}
      <button type="button" className="bottom-nav-item" onClick={toggle} aria-label={tr('More navigation')}>
        <MoreIcon size={ICON_SIZE.bar} aria-hidden />
        <span>{tr('More')}</span>
      </button>
    </nav>
  );
}
