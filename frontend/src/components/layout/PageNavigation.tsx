import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router';
import { browserName, pageFor, pageKey, shortTitle } from '../../config/pageNames';
import { useRecordTitle, useShownMessage } from '../../hooks/usePageTitle';
import { useI18n } from '../../i18n/I18nContext';
import { focusQuietly, keepsFocus, pageTarget, settlePage } from './pageFocus';

/** FR-101-01 to FR-101-04: the name of the open page in the browser tab, the history and bookmarks. */
function useBrowserName() {
  const { pathname, search } = useLocation();
  const { t } = useI18n();
  const recordTitle = useRecordTitle();
  const message = useShownMessage();
  const page = pageFor(pathname, search);
  const ownName = page.ownTitle && recordTitle ? shortTitle(recordTitle) : t(page.name, page.params);
  const name = browserName(message ?? ownName);
  useLayoutEffect(() => {
    document.title = name;
  }, [name]);
}

/** FR-101-07: where each page of this visit was scrolled to, by the key of its history entry. */
function useScrollPlaces(): Map<string, number> {
  const places = useRef(new Map<string, number>());
  useEffect(() => {
    const saved = places.current;
    // The browser restores the place before the page has its data, so the app does it. After a reload, or
    // coming back from another site, the browser does it as before.
    const byApp = () => {
      window.history.scrollRestoration = 'manual';
    };
    const byBrowser = () => {
      window.history.scrollRestoration = 'auto';
    };
    const remember = () => {
      // The first entry of a visit has no key; the router calls it "default".
      saved.set((window.history.state as { key?: string } | null)?.key ?? 'default', window.scrollY);
    };
    byApp();
    window.addEventListener('pageshow', byApp);
    window.addEventListener('pagehide', byBrowser);
    window.addEventListener('scroll', remember, { passive: true });
    return () => {
      byBrowser();
      window.removeEventListener('pageshow', byApp);
      window.removeEventListener('pagehide', byBrowser);
      window.removeEventListener('scroll', remember);
    };
  }, []);
  return places.current;
}

/** FR-101-06, FR-101-07: the focus and the place on the page after a real change of page. */
function usePageChange() {
  const location = useLocation();
  const how = useNavigationType();
  const places = useScrollPlaces();
  const key = pageKey(location.pathname, location.search);
  const previousKey = useRef(key);
  const stop = useRef<() => void>(undefined);
  const acted = useRef(false);
  // Read while rendering: what had the focus before the new page is on the screen.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const before = useMemo(() => document.activeElement, [key]);

  // Until the person does something, a page that sends on to another (Start on Today) is still the first
  // page: the browser starts at the top, with the skip link as the first stop.
  useEffect(() => {
    const act = () => {
      acted.current = true;
    };
    const events = ['keydown', 'pointerdown', 'click', 'popstate'];
    events.forEach((name) => window.addEventListener(name, act, { capture: true, once: true, passive: true }));
    return () => {
      events.forEach((name) => window.removeEventListener(name, act, true));
      stop.current?.();
    };
  }, []);

  useEffect(() => {
    if (previousKey.current === key) return;
    previousKey.current = key;
    stop.current?.();
    if (!acted.current || (how !== 'POP' && keepsFocus(location.state))) return;
    const place = how === 'POP' ? places.get(location.key) ?? 0 : 0;
    // A link to a section (#id) scrolls to it itself.
    stop.current = settlePage(before, location.hash ? null : place);
  }, [key, before, how, location, places]);
}

/** FR-101-05: the first stop of the keyboard on every page. Shown only while it has the focus. */
function SkipLink() {
  const { t } = useI18n();
  return (
    <button type="button" className="skip-link" onClick={() => {
      const main = document.querySelector<HTMLElement>('main') ?? pageTarget();
      if (main) {
        focusQuietly(main);
        window.scrollTo(0, 0);
      }
    }}>
      {t('Skip to the page')}
    </button>
  );
}

/** V101 WP1: names, skip link and focus for every page, also the ones before sign-in. */
export function PageNavigation() {
  useBrowserName();
  usePageChange();
  return <SkipLink />;
}
