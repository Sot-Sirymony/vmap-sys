import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Link, Route, Routes } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';
import { useFailureCare } from '../../hooks/useFailureCare';
import { openTab, releasedBuild } from '../../test/release';
import { renderPage } from '../../test/render';
import { CHECK_EVERY_MS } from '../../utils/release';
import { ReleaseWatcher } from './ReleaseWatcher';

function App() {
  useFailureCare();
  return (
    <>
      <ReleaseWatcher />
      <input aria-label="Coach" />
      <Routes>
        <Route path="/goals" element={<><input aria-label="Title" /><Link to="/steps">Steps</Link></>} />
        <Route path="/steps" element={<Link to="/goals">Goals</Link>} />
      </Routes>
    </>
  );
}

/** The tab is used again after a while, and the check has been answered. */
async function comeBack() {
  await act(async () => {
    fireEvent(window, new Event('focus'));
    await new Promise((resolve) => { setTimeout(resolve, 20); });
  });
}

describe('ReleaseWatcher (V100, D-100-3)', () => {
  let reload: MockInstance;
  beforeEach(() => { reload = openTab(CHECK_EVERY_MS); });
  afterEach(() => { vi.restoreAllMocks(); });

  it('loads the new version at the next change of page, and not before (AC-100-04)', async () => {
    releasedBuild({ build: 'new' });
    renderPage(<App />, { route: '/goals' });
    await comeBack();
    expect(reload).not.toHaveBeenCalled();
    expect(screen.queryByText('A new version is ready')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('link', { name: 'Steps' }));
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('text typed on the page that is left does not hold the new version back', async () => {
    releasedBuild({ build: 'new' });
    renderPage(<App />, { route: '/goals' });
    await userEvent.type(screen.getByLabelText('Title'), 'x');
    await comeBack();
    await userEvent.click(screen.getByRole('link', { name: 'Steps' }));
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('with text not saved it only offers Update, and asks before the text is lost (AC-100-05)', async () => {
    releasedBuild({ build: 'new' });
    renderPage(<App />, { route: '/goals' });
    await comeBack();
    await userEvent.type(screen.getByLabelText('Coach'), 'Half a question');
    expect(screen.getAllByText('A new version is ready')).toHaveLength(1);
    await userEvent.click(screen.getByRole('link', { name: 'Steps' }));
    expect(reload).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Coach')).toHaveValue('Half a question');

    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
    await userEvent.click(screen.getByRole('button', { name: 'Update' }));
    expect(confirm).toHaveBeenCalledWith('Text you have not saved will be lost. Update now?');
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('does nothing while the version is the same', async () => {
    const fetched = releasedBuild({ build: 'old' });
    renderPage(<App />, { route: '/goals' });
    await userEvent.click(screen.getByRole('link', { name: 'Steps' }));
    await waitFor(() => expect(fetched).toHaveBeenCalledTimes(1));
    await userEvent.click(screen.getByRole('link', { name: 'Goals' }));
    fireEvent(document, new Event('visibilitychange'));
    expect(reload).not.toHaveBeenCalled();
    expect(fetched).toHaveBeenCalledTimes(1);
  });
});
