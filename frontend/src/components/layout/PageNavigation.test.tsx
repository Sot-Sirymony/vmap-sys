import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useEffect, useRef, useState } from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes, useNavigate, useSearchParams } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useMessageName, usePageTitle } from '../../hooks/usePageTitle';
import { I18nProvider, useI18n } from '../../i18n/I18nContext';
import { setCurrentLanguage } from '../../i18n/translate';
import { PageNavigation } from './PageNavigation';
import { KEEP_FOCUS } from './pageFocus';

vi.mock('../../api/uiTextApi', () => ({ getUiTextOverrides: vi.fn(async () => ({})) }));

/** A list page with a filter in the address, as Goals has. */
function Goals() {
  const [params, setParams] = useSearchParams();
  return (
    <main>
      <h1>Goals</h1>
      <input aria-label="Search" value={params.get('q') ?? ''}
        onChange={(event) => setParams({ q: event.target.value }, { replace: true })} />
      <Link to="/goals/5">Open the goal</Link>
    </main>
  );
}

/** A record page whose heading and title come with the data. */
function Goal({ title }: Readonly<{ title: string }>) {
  const [loaded, setLoaded] = useState(false);
  usePageTitle(loaded ? title : undefined);
  return <main>{loaded ? <h1>Goal</h1> : <button type="button" onClick={() => setLoaded(true)}>Load</button>}</main>;
}

function Partner() {
  usePageTitle('Dara the Mentor');
  return <main><h1>Dara the Mentor</h1></main>;
}

function Dream() {
  const navigate = useNavigate();
  return (
    <main>
      <h1>Vision Map</h1>
      <select aria-label="Dream" onChange={(event) => navigate(`/dreams/${event.target.value}`, { state: KEEP_FOCUS })}>
        <option>1</option><option>2</option>
      </select>
    </main>
  );
}

function OwnFocus() {
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => field.current?.focus(), []);
  return <main><h1>Journal</h1><input ref={field} aria-label="Fear" /></main>;
}

/** A page that was replaced by a message of the app (V100). */
function Broken() {
  useMessageName('This page could not be opened');
  return <main><h1>This page could not be opened</h1></main>;
}

function LanguageButton() {
  const { setLanguage } = useI18n();
  return <button type="button" onClick={() => setLanguage('km')}>Khmer</button>;
}

function show(path: string, title = 'Save a deposit') {
  window.history.replaceState(null, '', path);
  return render(
    <I18nProvider>
      <BrowserRouter>
        <PageNavigation />
        <nav>
          <LanguageButton />
          <Link to="/">Dashboard</Link>
          <Link to="/goals">Goals menu</Link>
          <Link to="/partners/5">Partner menu</Link>
          <Link to="/journal">Journal menu</Link>
          <Link to="/partners">People menu</Link>
          <Link to="/helpers">Resources menu</Link>
        </nav>
        <Routes>
          <Route path="/" element={<Navigate to="/today" replace />} />
          <Route path="/today" element={<main><h1>Today</h1><button type="button">First button</button></main>} />
          <Route path="/goals" element={<Goals />} />
          <Route path="/goals/:recordId" element={<Goal title={title} />} />
          <Route path="/partners/:partnerId" element={<Partner />} />
          <Route path="/partners" element={<main><h1>Who can help</h1></main>} />
          <Route path="/helpers" element={<main><h1>Who can help</h1></main>} />
          <Route path="/dreams/:dreamId" element={<Dream />} />
          <Route path="/journal" element={<OwnFocus />} />
        </Routes>
      </BrowserRouter>
    </I18nProvider>,
  );
}

const heading = (name: string) => screen.getByRole('heading', { level: 1, name });

beforeEach(() => {
  localStorage.clear();
  setCurrentLanguage('en');
  window.scrollTo = vi.fn();
});

describe('the browser name (V101 FR-101-01 to FR-101-04)', () => {
  it('names the page, and the record once it is loaded', async () => {
    show('/goals');
    expect(document.title).toBe('Goals | Vision Map');
    await userEvent.click(screen.getByRole('link', { name: 'Open the goal' }));
    expect(document.title).toBe('Goal | Vision Map');
    await userEvent.click(screen.getByRole('button', { name: 'Load' }));
    expect(document.title).toBe('Save a deposit | Vision Map');
    await userEvent.click(screen.getByRole('link', { name: 'Goals menu' }));
    expect(document.title).toBe('Goals | Vision Map');
  });

  it('never shows a partner, whatever the page asks for (BR-101-1)', async () => {
    show('/goals');
    await userEvent.click(screen.getByRole('link', { name: 'Partner menu' }));
    expect(heading('Dara the Mentor')).toBeInTheDocument();
    expect(document.title).toBe('Partner | Vision Map');
  });

  it('follows the language', async () => {
    show('/goals');
    await userEvent.click(screen.getByRole('button', { name: 'Khmer' }));
    expect(document.title).toBe('គោលដៅ | Vision Map');
  });
});

describe('the skip link (V101 FR-101-05)', () => {
  it('is the first stop and leads to the first button of the page', async () => {
    show('/');
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'Skip to the page' })).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(screen.getByRole('main')).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'First button' })).toHaveFocus();
  });
});

describe('the focus after a change of page (V101 FR-101-06, FR-101-07)', () => {
  it('goes to the heading, without a frame, and to the top of the page', async () => {
    show('/today');
    await userEvent.click(screen.getByRole('link', { name: 'Goals menu' }));
    expect(heading('Goals')).toHaveFocus();
    expect(heading('Goals').style.outline).toContain('none');
    expect(window.scrollTo).toHaveBeenLastCalledWith(0, 0);
    await userEvent.tab();
    expect(screen.getByRole('textbox', { name: 'Search' })).toHaveFocus();
  });

  it('stays in the search box while a search word changes the address', async () => {
    show('/goals');
    const search = screen.getByRole('textbox', { name: 'Search' });
    await userEvent.type(search, 'bank');
    expect(window.location.search).toBe('?q=bank');
    expect(search).toHaveFocus();
    expect(window.scrollTo).not.toHaveBeenCalled();
  });

  it('stays on a filter that is part of the path, and on a tab inside a page', async () => {
    show('/dreams/1');
    const picker = screen.getByRole('combobox', { name: 'Dream' });
    await userEvent.selectOptions(picker, '2');
    expect(window.location.pathname).toBe('/dreams/2');
    picker.focus();
    expect(picker).toHaveFocus();
    await userEvent.click(screen.getByRole('link', { name: 'People menu' }));
    expect(heading('Who can help')).toHaveFocus();
    await userEvent.click(screen.getByRole('link', { name: 'Resources menu' }));
    expect(screen.getByRole('link', { name: 'Resources menu' })).toHaveFocus();
  });

  it('waits on the page until the heading is there, unless the person goes on', async () => {
    show('/goals');
    await userEvent.click(screen.getByRole('link', { name: 'Open the goal' }));
    expect(screen.getByRole('main')).toHaveFocus();
    act(() => screen.getByRole('button', { name: 'Load' }).click());
    await waitFor(() => expect(heading('Goal')).toHaveFocus());

    await userEvent.click(screen.getByRole('link', { name: 'Goals menu' }));
    await userEvent.click(screen.getByRole('link', { name: 'Open the goal' }));
    await userEvent.tab();
    const load = screen.getByRole('button', { name: 'Load' });
    expect(load).toHaveFocus();
    act(() => load.click());
    await screen.findByRole('heading', { level: 1, name: 'Goal' });
    expect(heading('Goal')).not.toHaveFocus();
  });

  it('comes back to the page when a closing menu takes the focus back to its button', async () => {
    show('/today');
    await userEvent.click(screen.getByRole('link', { name: 'Goals menu' }));
    act(() => screen.getByRole('button', { name: 'Khmer' }).focus());
    expect(heading('Goals')).toHaveFocus();
  });

  it('leaves the focus where the page itself puts it', async () => {
    show('/goals');
    await userEvent.click(screen.getByRole('link', { name: 'Journal menu' }));
    expect(screen.getByRole('textbox', { name: 'Fear' })).toHaveFocus();
  });

  it('does not move on the first page, also when that sends on to another', () => {
    show('/');
    expect(window.location.pathname).toBe('/today');
    expect(document.body).toHaveFocus();
  });

  it('goes back to where the person was', async () => {
    show('/goals');
    Object.defineProperty(window, 'scrollY', { value: 640, configurable: true });
    act(() => {
      window.dispatchEvent(new Event('scroll'));
    });
    await userEvent.click(screen.getByRole('link', { name: 'Open the goal' }));
    Object.defineProperty(window, 'scrollY', { value: 0, configurable: true });
    act(() => window.history.back());
    await waitFor(() => expect(window.scrollTo).toHaveBeenLastCalledWith(0, 640));
    expect(heading('Goals')).toHaveFocus();
  });

  it('leaves reloads and other sites to the browser', () => {
    const { unmount } = show('/goals');
    expect(window.history.scrollRestoration).toBe('manual');
    window.dispatchEvent(new Event('pagehide'));
    expect(window.history.scrollRestoration).toBe('auto');
    window.dispatchEvent(new Event('pageshow'));
    expect(window.history.scrollRestoration).toBe('manual');
    unmount();
    expect(window.history.scrollRestoration).toBe('auto');
  });

  it('is named after the message that stands in the place of a page, until it is gone (with V100)', () => {
    window.history.pushState(null, '', '/tasks');
    const shell = (broken: boolean) => (
      <I18nProvider><BrowserRouter><PageNavigation />{broken && <Broken />}</BrowserRouter></I18nProvider>
    );
    const { rerender } = render(shell(true));
    expect(document.title).toBe('This page could not be opened | Vision Map');
    rerender(shell(false));
    expect(document.title).toBe('Tasks | Vision Map');
  });
});
