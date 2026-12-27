import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Suspense, useState } from 'react';
import { Link, Route, Routes, useNavigate } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';
import { recordClientError } from '../../api/clientErrorApi';
import { afterReload, openTab, releasedBuild } from '../../test/release';
import { renderPage } from '../../test/render';
import { setFailureLogToken } from '../../utils/pageFailures';
import { claimUnsaved } from '../../utils/unsavedWork';
import { AppErrorBoundary } from './AppErrorBoundary';
import { lazyPart } from './lazyPart';
import { Modal } from './Modal';
import { PageErrorBoundary } from './PageErrorBoundary';
import { PartErrorBoundary } from './PartErrorBoundary';

vi.mock('../../api/clientErrorApi');

const missing = () => Promise.reject(new TypeError('Failed to fetch dynamically imported module'));

function Back() {
  const navigate = useNavigate();
  return <button type="button" onClick={() => navigate(-1)}>Back</button>;
}

/** A menu that must never go away, and a page area with one good page and the one under test. */
function renderApp(page: React.ReactNode, { route = '/start', auth = {} } = {}) {
  return renderPage(
    <>
      <nav><Link to="/start">Start</Link><Link to="/steps">Steps</Link><Back /></nav>
      <PageErrorBoundary>
        <Suspense fallback={<p>Loading page</p>}>
          <Routes>
            <Route path="/start" element={<p>Start page</p>} />
            <Route path="/today" element={<p>Today page</p>} />
            <Route path="/login" element={<p>Sign-in page</p>} />
            <Route path="/steps" element={page} />
          </Routes>
        </Suspense>
      </PageErrorBoundary>
    </>,
    { route, auth },
  );
}

function online(value: boolean) {
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(value);
}

describe('PageErrorBoundary (V100)', () => {
  let reload: MockInstance;
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.mocked(recordClientError).mockReset().mockResolvedValue(true);
    setFailureLogToken('token');
    reload = openTab();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('offline: says so, keeps the menu, and opens the page by itself when the connection is back (AC-100-01, AC-100-02)', async () => {
    online(false);
    const load = vi.fn(missing as () => Promise<{ default: () => React.JSX.Element }>);
    const Steps = lazyPart(load);
    renderApp(<Steps />);
    await userEvent.click(screen.getByRole('link', { name: 'Steps' }));

    expect(await screen.findByText('You are offline. This page opens when the connection is back.')).toBeInTheDocument();
    // The focus moves just after the message is drawn.
    await waitFor(() => expect(screen.getByRole('heading', { name: 'This page could not be opened' })).toHaveFocus());
    expect(screen.getByRole('link', { name: 'Start' })).toBeInTheDocument();
    expect(document.title).toContain('This page could not be opened');
    expect(reload).not.toHaveBeenCalled();

    load.mockResolvedValue({ default: () => <p>Steps page</p> });
    online(true);
    fireEvent(window, new Event('online'));
    expect(await screen.findByText('Steps page')).toBeInTheDocument();
  });

  it('another page and Back work from the message, and the failed page can be opened again (FR-100-03)', async () => {
    online(false);
    const load = vi.fn(missing as () => Promise<{ default: () => React.JSX.Element }>);
    const Steps = lazyPart(load);
    renderApp(<Steps />);
    await userEvent.click(screen.getByRole('link', { name: 'Steps' }));
    await screen.findByRole('heading', { name: 'This page could not be opened' });
    await userEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(await screen.findByText('Start page')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('link', { name: 'Steps' }));
    await screen.findByRole('heading', { name: 'This page could not be opened' });
    await userEvent.click(screen.getByRole('button', { name: 'Go to Today' }));
    expect(await screen.findByText('Today page')).toBeInTheDocument();
    load.mockResolvedValue({ default: () => <p>Steps page</p> });
    await userEvent.click(screen.getByRole('link', { name: 'Steps' }));
    expect(await screen.findByText('Steps page')).toBeInTheDocument();
  });

  it('a lost connection the device does not notice: asks every few seconds and opens the page', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    online(true);
    releasedBuild('offline');
    const load = vi.fn(missing as () => Promise<{ default: () => React.JSX.Element }>);
    const Steps = lazyPart(load);
    renderApp(<Steps />, { route: '/steps' });
    expect(await screen.findByText('The connection was lost. Your saved work is safe.')).toBeInTheDocument();
    load.mockResolvedValue({ default: () => <p>Steps page</p> });
    await act(() => vi.advanceTimersByTimeAsync(6000));
    expect(screen.queryByText('Steps page')).not.toBeInTheDocument();
    releasedBuild({ build: 'old' });
    await act(() => vi.advanceTimersByTimeAsync(6000));
    expect(await screen.findByText('Steps page')).toBeInTheDocument();
    expect(reload).not.toHaveBeenCalled();
  });

  it('a file that is gone after a release: one reload, then the message, never a circle (FR-100-08, FR-100-11)', async () => {
    releasedBuild({ build: 'new' });
    const first = renderApp(<LazyMissing />, { route: '/steps' });
    await waitFor(() => expect(reload).toHaveBeenCalledTimes(1));
    first.unmount();

    // The reload brought the old build again, so the file is still missing.
    for (let round = 0; round < 3; round += 1) {
      afterReload();
      const again = renderApp(<LazyMissing />, { route: '/steps' });
      expect(await screen.findByText('A new version is ready. Update to open this page.')).toBeInTheDocument();
      again.unmount();
    }
    expect(reload).toHaveBeenCalledTimes(1);

    afterReload();
    renderApp(<LazyMissing />, { route: '/steps' });
    await userEvent.click(await screen.findByRole('button', { name: 'Update' }));
    expect(reload).toHaveBeenCalledTimes(2);
  });

  it('does not reload while text is not saved, and Try again then only loads the page again', async () => {
    releasedBuild({ build: 'old' });
    const end = claimUnsaved(() => true);
    renderApp(<LazyMissing />, { route: '/steps' });
    expect(await screen.findByText('Its file could not be loaded. Your saved work is safe.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('Its file could not be loaded. Your saved work is safe.')).toBeInTheDocument();
    expect(reload).not.toHaveBeenCalled();
    end();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('a page that fails while it is drawn: the reference, Try again, and an entry in the log (FR-100-04, FR-100-07)', async () => {
    let broken = true;
    const Page = () => {
      if (broken) throw new RangeError('My secret dream');
      return <p>Steps page</p>;
    };
    renderApp(<Page />, { route: '/steps' });
    expect(await screen.findByRole('heading', { name: 'Something went wrong on this page' })).toHaveFocus();
    const [, entry] = vi.mocked(recordClientError).mock.calls[0];
    expect(entry).toMatchObject({ page: 'page-draw', status: 0 });
    expect(entry.message).not.toContain('secret');
    expect(screen.getByText(`Reference: ${entry.reference}`)).toBeInTheDocument();
    broken = false;
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('Steps page')).toBeInTheDocument();
  });

  it('leads to sign-in for someone who is not signed in', async () => {
    const Page = () => { throw new Error('x'); };
    renderApp(<Page />, { route: '/steps', auth: { token: null, isAuthenticated: false } });
    await userEvent.click(await screen.findByRole('button', { name: 'Go to sign in' }));
    expect(await screen.findByText('Sign-in page')).toBeInTheDocument();
  });
});

function LazyMissing() {
  const [Part] = useState(() => lazyPart(missing as () => Promise<{ default: () => null }>));
  return <Suspense fallback={null}><Part /></Suspense>;
}

describe('PartErrorBoundary and AppErrorBoundary (V100)', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.mocked(recordClientError).mockReset().mockResolvedValue(true);
  });
  afterEach(() => { vi.restoreAllMocks(); });

  it('only the failed part shows the message, and Retry draws it again (FR-100-06)', async () => {
    let broken = true;
    const Chart = () => {
      if (broken) throw new Error('x');
      return <p>The chart</p>;
    };
    render(<><p>Rest of the page</p><PartErrorBoundary><Chart /></PartErrorBoundary></>);
    expect(screen.getByRole('alert')).toHaveTextContent('This part could not be shown.');
    expect(screen.getByText('Rest of the page')).toBeInTheDocument();
    broken = false;
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(screen.getByText('The chart')).toBeInTheDocument();
  });

  it('a window whose content fails can still be closed', async () => {
    const Broken = () => { throw new Error('x'); };
    const close = vi.fn();
    render(<Modal title="Edit goal" onClose={close}><Broken /></Modal>);
    expect(screen.getByText('This part could not be shown.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(close).toHaveBeenCalled();
  });

  it('a missing file of a part asks whether there is a new release', async () => {
    openTab();
    const fetched = releasedBuild({ build: 'new' });
    render(<PartErrorBoundary><LazyMissing /></PartErrorBoundary>);
    await screen.findByText('This part could not be shown.');
    await waitFor(() => expect(fetched).toHaveBeenCalled());
  });

  it('when everything fails, a simple page with Reload is left (FR-100-05)', async () => {
    const reload = openTab();
    const Broken = () => { throw new Error('x'); };
    render(<AppErrorBoundary><Broken /></AppErrorBoundary>);
    expect(screen.getByRole('heading', { name: 'Vision Map could not be shown' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Reload' }));
    expect(reload).toHaveBeenCalledTimes(1);
  });
});
