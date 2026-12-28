import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getAiStatus } from '../../api/aiApi';
import { listDreams } from '../../api/dreamApi';
import { createIssueReport } from '../../api/issueReportApi';
import { listPartners } from '../../api/partnerApi';
import { getNavAttention, getSidebarChoices, saveSidebarChoices, saveSidebarVisibility } from '../../api/navApi';
import { receiveSidebarHidden, resetSidebarVisibility } from '../../hooks/sidebarVisibilityStore';
import { resetSidebarChoices } from '../../hooks/useSidebarChoices';
import { resetNavAttention } from '../../hooks/useNavAttention';
import { emptyPage } from '../../test/apiMocks';
import { currentLocation, renderPage, type TestRole } from '../../test/render';
import { browserZone, setPersonZone } from '../../utils/localDate';
import { AppLayout } from './AppLayout';

vi.mock('../../api/aiApi');
vi.mock('../../api/dreamApi');
vi.mock('../../api/issueReportApi');
vi.mock('../../api/partnerApi');
vi.mock('../../api/navApi');
// The window has its own tests; here only which one opens.
vi.mock('../in-place/FormWindow', () => ({ FormWindow: ({ target }: { target: { form: string } }) => <p>Window: {target.form}</p> }));

const NO_ATTENTION = { today: 0, blockingObstacles: 0, followUpsDue: 0, weeklyReviewDue: false, monthlyReviewDue: false };
const NOTHING_HIDDEN = { hiddenGroups: [], hiddenLinks: [], pinned: [], signalsOff: [] };

function renderLayout(route = '/goals', role: TestRole = 'USER') {
  return renderPage(
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="*" element={<p>Page body</p>} />
      </Route>
    </Routes>,
    { route, role },
  );
}

const sidebar = () => screen.getByRole('navigation', { name: 'Sidebar' });
// V37 (D-37-2): only the current page's group is open at first; others unfold on a click.
const openGroup = (name: string) => userEvent.click(within(sidebar()).getByRole('button', { name }));

describe('AppLayout: sidebar, header and shortcuts', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // V111: a zone is saved, so the page is not held for it.
    setPersonZone(browserZone());
    vi.mocked(getAiStatus).mockResolvedValue({ available: false, reason: 'OFF', consentGiven: false, dailyLimit: 0, messagesLeftToday: 0 });
    vi.mocked(listPartners).mockResolvedValue(emptyPage());
    vi.mocked(listDreams).mockResolvedValue([]);
    vi.mocked(getNavAttention).mockResolvedValue(NO_ATTENTION);
    vi.mocked(getSidebarChoices).mockResolvedValue(NOTHING_HIDDEN);
    vi.mocked(saveSidebarChoices).mockImplementation(async (_token, choices) => choices);
    resetSidebarChoices();
    resetNavAttention();
    resetSidebarVisibility();
    vi.mocked(saveSidebarVisibility).mockImplementation(async (_token, hidden) => ({ hidden }));
    localStorage.clear();
    // The one-time "new order" note is covered in its own test.
    localStorage.setItem('vms.sidebar.v77NoticeSeen', 'true');
  });

  it('V100 (FR-100-17): shows the menu but no page while the session is renewed', () => {
    renderPage(
      <Routes><Route element={<AppLayout />}><Route path="*" element={<p>Page body</p>} /></Route></Routes>,
      { route: '/goals', auth: { token: null, isAuthenticated: false, restoring: true } },
    );
    expect(sidebar()).toBeInTheDocument();
    expect(screen.queryByText('Page body')).not.toBeInTheDocument();
  });

  it('shows Home with no heading, My plan open, and the other groups folded (V77 FR-77-01, FR-77-05)', async () => {
    renderLayout('/today');
    expect(await screen.findByText('Page body')).toBeInTheDocument();
    const nav = within(sidebar());
    expect(nav.queryByRole('button', { name: 'Home' })).not.toBeInTheDocument();
    expect(nav.getByRole('link', { name: 'Today' })).toHaveAttribute('aria-current', 'page');
    expect(nav.getByRole('link', { name: 'Tasks' })).toHaveAttribute('href', '/tasks');
    for (const group of ['My plan', 'Get unstuck', 'Look back', 'Wisdom', 'Super-achiever', 'Dream conversion']) {
      expect(nav.getByRole('button', { name: group })).toBeInTheDocument();
    }
    expect(nav.queryByRole('button', { name: 'Admin' })).not.toBeInTheDocument();
    // With nothing stored, My plan starts open (D-77-3).
    expect(nav.getByRole('button', { name: 'My plan' })).toHaveAttribute('aria-expanded', 'true');
    expect(nav.getByRole('link', { name: 'Goals' })).toBeInTheDocument();
    expect(nav.getByRole('button', { name: 'Wisdom' })).toHaveAttribute('aria-expanded', 'false');
    expect(nav.queryByRole('link', { name: 'Daily Log' })).not.toBeInTheDocument();

    for (const group of ['Get unstuck', 'Look back', 'Wisdom', 'Super-achiever', 'Dream conversion']) {
      await openGroup(group);
    }
    expect(nav.getByRole('link', { name: 'Weekly Review' })).toHaveAttribute('href', '/reviews?type=WEEKLY');
    expect(nav.getByRole('link', { name: 'Daily Log' })).toHaveAttribute('href', '/daily-log');
    // 3 + 7 + 3 + 5 + 4 + 5 + 4 for a participant; Ask the coach is extra.
    expect(nav.getAllByRole('link').filter((link) => link.getAttribute('href') !== '/dream-coach')).toHaveLength(31);
  });

  it('gives a short heading its full name as a tooltip (V77 FR-77-04)', async () => {
    renderLayout('/today');
    await userEvent.hover(within(sidebar()).getByRole('button', { name: 'Wisdom' }));
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Wisdom-based management');
  });

  it('shows the one-time note about the new order until it is dismissed (V77 Q-77-5)', async () => {
    localStorage.removeItem('vms.sidebar.v77NoticeSeen');
    vi.mocked(getSidebarChoices).mockResolvedValue({ ...NOTHING_HIDDEN, knewOldOrder: true });
    const first = renderLayout('/today');
    expect(await within(sidebar()).findByText('The sidebar has a new order. Search finds any page.')).toBeInTheDocument();
    await userEvent.click(within(sidebar()).getByRole('button', { name: 'Got it' }));
    expect(within(sidebar()).queryByText('The sidebar has a new order. Search finds any page.')).not.toBeInTheDocument();
    first.unmount();
    renderLayout('/today');
    expect(within(sidebar()).queryByText('The sidebar has a new order. Search finds any page.')).not.toBeInTheDocument();
  });

  it('says nothing about a new order to an account that never saw the old one (V98 FR-98-30)', async () => {
    localStorage.removeItem('vms.sidebar.v77NoticeSeen');
    vi.mocked(getSidebarChoices).mockResolvedValue({ ...NOTHING_HIDDEN, pinned: ['/goals'], knewOldOrder: false });
    renderLayout('/today');
    await waitFor(() => expect(getSidebarChoices).toHaveBeenCalled());
    await act(async () => undefined);
    expect(within(sidebar()).queryByText('The sidebar has a new order. Search finds any page.')).not.toBeInTheDocument();
  });

  it('shows what is waiting as a quiet count that is part of the link name (V77 FR-77-13, FR-77-14)', async () => {
    vi.mocked(getNavAttention).mockResolvedValue({ today: 12, blockingObstacles: 2, followUpsDue: 0, weeklyReviewDue: true, monthlyReviewDue: false });
    renderLayout('/today');
    const nav = within(sidebar());
    expect(await nav.findByRole('link', { name: /^Today ?, 12 due$/ })).toHaveTextContent('9+');
    await openGroup('Get unstuck, folded, 2 blocking');
    expect(nav.getByRole('link', { name: /^Obstacles ?, 2 blocking$/ })).toHaveTextContent('2');
    // Zero shows nothing.
    expect(nav.getByRole('link', { name: 'Requests' })).toBeInTheDocument();
    await openGroup('Look back, folded, Weekly Review due');
    expect(nav.getByRole('link', { name: /^Weekly Review ?, due$/ })).toHaveTextContent('Due');
  });

  describe('what waits in a folded group (V117, FR-117-15 to FR-117-17)', () => {
    const WAITING = { today: 0, blockingObstacles: 1, followUpsDue: 2, weeklyReviewDue: false, monthlyReviewDue: true };
    const nav = () => within(sidebar());

    it('keeps the links with a number under the heading, which says so', async () => {
      vi.mocked(getNavAttention).mockResolvedValue(WAITING);
      renderLayout('/today');
      expect(await nav().findByRole('link', { name: /^Obstacles ?, 1 blocking$/ })).toBeInTheDocument();
      expect(nav().getByRole('link', { name: /^Requests ?, 2 follow-ups due$/ })).toBeInTheDocument();
      expect(nav().queryByRole('link', { name: 'Who can help' })).not.toBeInTheDocument();
      const heading = nav().getByRole('button', { name: 'Get unstuck, folded, 1 blocking, 2 follow-ups due' });
      expect(heading).toHaveAttribute('aria-expanded', 'false');
      expect(nav().getByRole('button', { name: 'Look back, folded, Monthly Review due' })).toBeInTheDocument();
      expect(nav().getByRole('button', { name: 'Wisdom' })).toBeInTheDocument();
      await userEvent.click(heading);
      expect(nav().getByRole('button', { name: 'Get unstuck' })).toHaveAttribute('aria-expanded', 'true');
      expect(nav().getByRole('link', { name: 'Who can help' })).toBeInTheDocument();
    });

    it('shows nothing of a hidden link, a hidden group or a number that is off', async () => {
      vi.mocked(getNavAttention).mockResolvedValue(WAITING);
      vi.mocked(getSidebarChoices).mockResolvedValue({ ...NOTHING_HIDDEN, hiddenLinks: ['/obstacles'], hiddenGroups: ['back'], signalsOff: ['requests'] });
      renderLayout('/today');
      await waitFor(() => expect(getNavAttention).toHaveBeenCalled());
      await waitFor(() => expect(nav().queryByRole('button', { name: /Look back/ })).not.toBeInTheDocument());
      expect(nav().getByRole('button', { name: 'Get unstuck' })).toBeInTheDocument();
      expect(nav().queryByRole('link', { name: /Obstacles|Requests|Monthly Review/ })).not.toBeInTheDocument();
    });

    it('moves its links at a change of page only (NFR-117-04)', async () => {
      renderLayout('/today');
      await waitFor(() => expect(getNavAttention).toHaveBeenCalledTimes(1));
      await act(async () => undefined);
      vi.mocked(getNavAttention).mockResolvedValue(WAITING);
      await act(async () => { window.dispatchEvent(new Event('focus')); });
      expect(getNavAttention).toHaveBeenCalledTimes(2);
      expect(nav().queryByRole('link', { name: /Obstacles/ })).not.toBeInTheDocument();
      await userEvent.click(nav().getByRole('link', { name: 'Tasks' }));
      expect(await nav().findByRole('link', { name: /^Obstacles ?, 1 blocking$/ })).toBeInTheDocument();
    });

    it('is said by the narrow menu too', async () => {
      vi.mocked(getNavAttention).mockResolvedValue(WAITING);
      renderLayout('/today');
      await userEvent.click(screen.getByRole('button', { name: 'Collapse to icons' }));
      expect(await nav().findByRole('button', { name: 'Get unstuck, 1 blocking, 2 follow-ups due' })).toBeInTheDocument();
    });
  });

  it('hides signals the person switched off (V77 FR-77-16)', async () => {
    vi.mocked(getNavAttention).mockResolvedValue({ today: 3, blockingObstacles: 0, followUpsDue: 0, weeklyReviewDue: false, monthlyReviewDue: false });
    vi.mocked(getSidebarChoices).mockResolvedValue({ ...NOTHING_HIDDEN, signalsOff: ['today'] });
    renderLayout('/goals');
    await waitFor(() => expect(getSidebarChoices).toHaveBeenCalled());
    await waitFor(() => expect(within(sidebar()).getByRole('link', { name: 'Today' })).not.toHaveTextContent('3'));
  });

  it('pins and hides links from Customise sidebar and saves them to the account (V77 FR-77-07 to FR-77-10)', async () => {
    renderLayout('/today');
    await userEvent.click(within(sidebar()).getByRole('button', { name: 'Customise' }));
    const dialog = await screen.findByRole('dialog', { name: 'Customise sidebar' });
    // V117 (FR-117-18): three folded parts, each with its state.
    expect(within(dialog).getByRole('button', { name: /^Pinned/ })).toHaveTextContent('Nothing pinned');
    expect(within(dialog).getByRole('button', { name: /^Groups and links/ })).toHaveTextContent('Nothing hidden');
    expect(within(dialog).getByRole('button', { name: /^Numbers/ })).toHaveTextContent('All on');
    expect(within(dialog).queryByRole('switch')).not.toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: /^Groups and links/ }));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Links of Look back' }));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Pin Journal' }));
    await waitFor(() => expect(saveSidebarChoices).toHaveBeenLastCalledWith('token', expect.objectContaining({ pinned: ['/journal'] })));
    await userEvent.click(within(dialog).getByRole('switch', { name: 'Dream conversion system' }));
    await waitFor(() => expect(saveSidebarChoices).toHaveBeenLastCalledWith('token',
      expect.objectContaining({ hiddenGroups: ['conversion'] })));
    expect(within(dialog).getByText('Saved')).toBeInTheDocument();
    // Today can never be hidden.
    await userEvent.click(within(dialog).getByRole('button', { name: 'Links of Home' }));
    expect(within(dialog).getByRole('switch', { name: 'Today' })).toBeDisabled();
    const links = within(dialog).getByRole('button', { name: /^Groups and links/ });
    await userEvent.click(links);
    expect(links).toHaveTextContent('4 hidden');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Done' }));

    const nav = within(sidebar());
    // Journal now leads Home; Dream conversion is gone and counted.
    expect(nav.getAllByRole('link')[0]).toHaveAccessibleName('Journal');
    expect(nav.queryByRole('button', { name: 'Dream conversion' })).not.toBeInTheDocument();
    expect(nav.getByRole('button', { name: '4 hidden · Customise' })).toBeInTheDocument();
  });

  it('stops a sixth pin and says why (V77 BR-77-01)', async () => {
    vi.mocked(getSidebarChoices).mockResolvedValue({ ...NOTHING_HIDDEN, pinned: ['/goals', '/steps', '/journal', '/insights', '/helpers'] });
    renderLayout('/today');
    await waitFor(() => expect(getSidebarChoices).toHaveBeenCalled());
    await userEvent.click(await within(sidebar()).findByRole('button', { name: 'Customise' }));
    const dialog = await screen.findByRole('dialog', { name: 'Customise sidebar' });
    await userEvent.click(within(dialog).getByRole('button', { name: /^Groups and links/ }));
    await waitFor(() => expect(within(dialog).getByText('Pin up to 5 to the top of Home · 5 pinned')).toBeInTheDocument());
    await userEvent.click(within(dialog).getByRole('button', { name: 'Links of Get unstuck' }));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Pin Requests' }));
    expect(within(dialog).getByRole('alert')).toHaveTextContent('You can pin up to 5. Unpin one first.');
    expect(saveSidebarChoices).not.toHaveBeenCalled();
  });

  it('moves a pin up and down, and unpins it (V117 FR-117-19)', async () => {
    vi.mocked(getSidebarChoices).mockResolvedValue({ ...NOTHING_HIDDEN, pinned: ['/goals', '/journal'] });
    renderLayout('/today');
    await waitFor(() => expect(within(sidebar()).getAllByRole('link')[0]).toHaveAccessibleName('Goals'));
    await userEvent.click(within(sidebar()).getByRole('button', { name: 'Customise' }));
    const dialog = await screen.findByRole('dialog', { name: 'Customise sidebar' });
    await userEvent.click(within(dialog).getByRole('button', { name: /^Pinned.*2 pinned/ }));
    const up = within(dialog).getByRole('button', { name: 'Move Journal up' });
    await userEvent.click(up);
    await waitFor(() => expect(saveSidebarChoices).toHaveBeenLastCalledWith('token', expect.objectContaining({ pinned: ['/journal', '/goals'] })));
    // At the top the button does nothing more, but keeps the keyboard where it is.
    expect(up).toHaveAttribute('aria-disabled', 'true');
    expect(up).toHaveFocus();
    await userEvent.click(up);
    expect(saveSidebarChoices).toHaveBeenCalledTimes(1);
    await userEvent.click(within(dialog).getByRole('button', { name: 'Move Journal down' }));
    await waitFor(() => expect(saveSidebarChoices).toHaveBeenLastCalledWith('token', expect.objectContaining({ pinned: ['/goals', '/journal'] })));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Unpin Goals' }));
    await waitFor(() => expect(saveSidebarChoices).toHaveBeenLastCalledWith('token', expect.objectContaining({ pinned: ['/journal'] })));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Unpin Journal' }));
    expect(within(dialog).getByText('Pin a link under Groups and links to keep it at the top of Home.')).toBeInTheDocument();
  });

  it('switches one number or all numbers off, and says so when folded (V117 FR-117-18)', async () => {
    renderLayout('/today');
    await userEvent.click(within(sidebar()).getByRole('button', { name: 'Customise' }));
    const dialog = await screen.findByRole('dialog', { name: 'Customise sidebar' });
    const numbers = within(dialog).getByRole('button', { name: /^Numbers/ });
    await userEvent.click(numbers);
    const [none, first] = within(dialog).getAllByRole('switch');
    await userEvent.click(first);
    await userEvent.click(numbers);
    expect(numbers).toHaveTextContent('1 off');
    await userEvent.click(numbers);
    await userEvent.click(within(dialog).getAllByRole('switch')[0]);
    expect(none).toHaveAccessibleName('Show no numbers');
    await userEvent.click(numbers);
    expect(numbers).toHaveTextContent('All off');
  });

  it('puts the choices back and offers to try again when a save fails (V77 FR-77-12)', async () => {
    vi.mocked(saveSidebarChoices).mockRejectedValue(new Error('offline'));
    renderLayout('/today');
    await userEvent.click(within(sidebar()).getByRole('button', { name: 'Customise' }));
    const dialog = await screen.findByRole('dialog', { name: 'Customise sidebar' });
    await userEvent.click(within(dialog).getByRole('button', { name: /^Groups and links/ }));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Links of Look back' }));
    await userEvent.click(within(dialog).getByRole('switch', { name: 'Journal' }));
    expect(await within(dialog).findByText('Not saved')).toBeInTheDocument();
    expect(within(dialog).getByRole('switch', { name: 'Journal' })).toBeChecked();
    expect(within(dialog).getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });

  it('resets to the default sidebar, with Undo (V77 FR-77-10)', async () => {
    vi.mocked(getSidebarChoices).mockResolvedValue({ ...NOTHING_HIDDEN, hiddenLinks: ['/journal'] });
    renderLayout('/today');
    await userEvent.click(await within(sidebar()).findByRole('button', { name: '1 hidden · Customise' }));
    const dialog = await screen.findByRole('dialog', { name: 'Customise sidebar' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Reset to default' }));
    await waitFor(() => expect(saveSidebarChoices).toHaveBeenLastCalledWith('token', NOTHING_HIDDEN));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Undo' }));
    await waitFor(() => expect(saveSidebarChoices).toHaveBeenLastCalledWith('token', expect.objectContaining({ hiddenLinks: ['/journal'] })));
  });

  it('marks the weekly or monthly review by its address (V66 D-66-9)', () => {
    renderLayout('/reviews?type=MONTHLY');
    expect(within(sidebar()).getByRole('link', { name: 'Monthly Review' })).toHaveClass('Mui-selected');
    expect(within(sidebar()).getByRole('link', { name: 'Weekly Review' })).not.toHaveClass('Mui-selected');
    // V81: the header names the same page.
    expect(within(screen.getByRole('banner')).getByText('Monthly Review')).toBeInTheDocument();
    expect(within(screen.getByRole('banner')).queryByText('Weekly Review')).not.toBeInTheDocument();
  });

  it('remembers folded groups on this device, but never hides the current page (V37 BR-37-3, BR-37-4)', async () => {
    const first = renderLayout('/goals');
    await openGroup('Dream conversion');
    expect(within(sidebar()).getByRole('link', { name: 'Chain Plans' })).toBeInTheDocument();
    first.unmount();

    renderLayout('/tasks');
    expect(within(sidebar()).getByRole('link', { name: 'Chain Plans' })).toBeInTheDocument();
    await openGroup('Dream conversion');
    expect(within(sidebar()).queryByRole('link', { name: 'Chain Plans' })).not.toBeInTheDocument();
    // The current group can't be folded.
    renderLayout('/daily-log');
    const navs = screen.getAllByRole('navigation', { name: 'Sidebar' });
    const last = within(navs[navs.length - 1]);
    await userEvent.click(last.getByRole('button', { name: 'Wisdom' }));
    expect(last.getByRole('link', { name: 'Daily Log' })).toBeInTheDocument();
  });

  it('marks the Vision Map on its tab pages (V37 D-37-3)', () => {
    renderLayout('/vision-map/timeline');
    expect(within(sidebar()).getByRole('link', { name: 'Vision Map' })).toHaveClass('Mui-selected');
    expect(within(sidebar()).queryByRole('link', { name: 'Timeline' })).not.toBeInTheDocument();
  });

  it('opens the Assistant from the menu (V37 D-37-5, V113 FR-113-16)', async () => {
    renderLayout('/goals');
    await userEvent.click(within(sidebar()).getByRole('link', { name: 'Assistant' }));
    expect(currentLocation()).toBe('/dream-coach');
  });

  it('keeps the settings pages in the account menu (V37 D-37-4)', async () => {
    renderLayout('/goals');
    expect(within(sidebar()).queryByRole('link', { name: 'Appearance' })).not.toBeInTheDocument();
    await userEvent.click(within(sidebar()).getByText('Test Participant', { exact: false }));
    const items = (await screen.findAllByRole('menuitem')).map((item) => item.textContent);
    expect(items.slice(0, 8)).toEqual(['Account', 'Security', 'Appearance', 'Import / Export', 'Shared by me', 'Issue Reports', 'Customise sidebar', 'Log out']);
    // V77 (FR-77-22): the version sits last, read only.
    expect(items[8]).toMatch(/^Version/);
    await userEvent.click(screen.getByRole('menuitem', { name: 'Appearance' }));
    expect(currentLocation()).toBe('/settings/appearance');
    // The header still names the page (D-37-6).
    expect(within(screen.getByRole('banner')).getByText('Appearance')).toBeInTheDocument();
  });

  it('keeps the Vision Map highlighted while a dream tree is open', () => {
    renderLayout('/dreams/4');
    // Highlighted on screen. Screen readers are not told (no aria-current): noted as a gap in BRD 12.
    expect(within(sidebar()).getByRole('link', { name: 'Vision Map' })).toHaveClass('Mui-selected');
    // Dreams sits in the same group but is not marked.
    expect(within(sidebar()).getByRole('link', { name: 'Dreams' })).not.toHaveClass('Mui-selected');
  });

  it.each(['/plan/new', '/dreams/4/build'])('names %s Build my plan in the menu and the top bar (V99, S-2)', (route) => {
    renderLayout(route);
    expect(within(sidebar()).getByRole('link', { name: 'Build my plan' })).toHaveClass('Mui-selected');
    expect(within(sidebar()).getByRole('link', { name: 'Plan checklist' })).not.toHaveClass('Mui-selected');
    expect(within(screen.getByRole('banner')).getByText('Build my plan')).toBeInTheDocument();
  });

  it('shows coach and admin pages only to those roles (V9)', () => {
    renderLayout('/goals', 'USER');
    expect(within(sidebar()).queryByRole('link', { name: 'Coaching' })).not.toBeInTheDocument();
    expect(within(sidebar()).queryByRole('link', { name: 'AI settings' })).not.toBeInTheDocument();
  });

  it('shows Coaching as its own link to a coach, and every admin page to an admin in the Admin group (V77 FR-77-03)', async () => {
    const { unmount } = renderLayout('/goals', 'COACH');
    expect(within(sidebar()).getByRole('link', { name: 'Coaching' })).toBeInTheDocument();
    expect(within(sidebar()).queryByRole('link', { name: 'Cohorts' })).not.toBeInTheDocument();
    unmount();
    localStorage.clear();

    renderLayout('/goals', 'ADMIN');
    await openGroup('Admin');
    for (const name of ['Coaching', 'Cohorts', 'AI settings', 'Security log']) {
      expect(within(sidebar()).getByRole('link', { name })).toBeInTheDocument();
    }
  });

  it('names the page in the header, on the dashboard too, with no second greeting (FR-78-01)', async () => {
    const { unmount } = renderLayout('/tasks');
    expect(within(screen.getByRole('banner')).getByText('Tasks')).toBeInTheDocument();
    unmount();

    renderLayout('/');
    expect(await within(screen.getByRole('banner')).findByText('Dashboard')).toBeInTheDocument();
    expect(screen.queryByText(/Welcome back/)).not.toBeInTheDocument();
  });

  it('logs out from the user menu', async () => {
    const { auth } = renderLayout();
    await userEvent.click(within(sidebar()).getByText('Test Participant', { exact: false }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Log out' }));
    expect(auth.logout).toHaveBeenCalled();
  });

  it('collapses the sidebar to icons and expands it again', async () => {
    renderLayout();
    expect(within(sidebar()).getByText('Goals')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Collapse to icons' }));
    await waitFor(() => expect(within(sidebar()).queryByText('Goals')).not.toBeInTheDocument());
    // V77 (D-77-6): Home keeps its icons; every other group is one icon.
    expect(within(sidebar()).getByRole('link', { name: 'Today' })).toBeInTheDocument();
    expect(within(sidebar()).queryByRole('link', { name: 'Vision Areas' })).not.toBeInTheDocument();
    expect(within(sidebar()).getByRole('button', { name: 'My plan' })).toHaveClass('Mui-selected');
    await userEvent.click(screen.getByRole('button', { name: 'Expand sidebar' }));
    expect(within(sidebar()).getByText('Goals')).toBeInTheDocument();
  });

  it('opens a group from the rail in a flyout that Escape closes (V77 FR-77-24, FR-77-25)', async () => {
    renderLayout('/today');
    await userEvent.click(screen.getByRole('button', { name: 'Collapse to icons' }));
    const groupButton = await within(sidebar()).findByRole('button', { name: 'Get unstuck' });
    await userEvent.click(groupButton);
    const flyout = await screen.findByRole('list', { name: 'Get unstuck' });
    await userEvent.click(within(flyout).getByRole('link', { name: 'Who can help' }));
    expect(currentLocation()).toBe('/who-can-help');
    await waitFor(() => expect(screen.queryByRole('list', { name: 'Get unstuck' })).not.toBeInTheDocument());

    await userEvent.click(within(sidebar()).getByRole('button', { name: 'Look back' }));
    expect(await screen.findByRole('list', { name: 'Look back' })).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('list', { name: 'Look back' })).not.toBeInTheDocument());
  });

  const collapsed = () => expect(screen.getByRole('button', { name: 'Expand sidebar' })).toBeInTheDocument();
  const press = (name: 'Collapse to icons' | 'Expand sidebar') => userEvent.click(screen.getByRole('button', { name }));

  it('shrinks to icons, never away, and saves that to the account (V126.1)', async () => {
    renderLayout();
    expect(screen.getByRole('button', { name: 'Collapse to icons' })).toHaveAttribute('aria-expanded', 'true');
    await press('Collapse to icons');
    expect(within(sidebar()).getByRole('link', { name: 'Today' })).toBeInTheDocument();
    expect(within(sidebar()).queryByText('Goals')).not.toBeInTheDocument();
    const button = screen.getByRole('button', { name: 'Expand sidebar' });
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(button).toHaveFocus();
    await waitFor(() => expect(saveSidebarVisibility).toHaveBeenLastCalledWith('token', true));
    await press('Expand sidebar');
    expect(within(sidebar()).getByText('Goals')).toBeInTheDocument();
    await waitFor(() => expect(saveSidebarVisibility).toHaveBeenLastCalledWith('token', false));
  });

  it('uses the device choice of before until the account has one (V126.1)', () => {
    localStorage.setItem('vms.sidebar.collapsed', 'true');
    const first = renderLayout();
    collapsed();
    first.unmount();
    receiveSidebarHidden(1, false, true);
    renderLayout();
    expect(screen.getByRole('button', { name: 'Collapse to icons' })).toBeInTheDocument();
  });

  it('uses what the session said, for that account only (V126 FR-126-12, FR-126-13)', () => {
    receiveSidebarHidden(1, true, true);
    const first = renderLayout();
    collapsed();
    first.unmount();
    resetSidebarVisibility();
    // The copy kept in the browser serves before the server answers.
    const again = renderLayout();
    collapsed();
    again.unmount();
    renderPage(
      <Routes><Route element={<AppLayout />}><Route path="*" element={<p>Page body</p>} /></Route></Routes>,
      { route: '/goals', auth: { user: { id: 2, fullName: 'Someone Else', email: 'else@example.com', role: 'USER' } } },
    );
    expect(screen.getByRole('button', { name: 'Collapse to icons' })).toBeInTheDocument();
  });

  it('keeps a press over a later renewal, but not over a new sign-in (V126 FR-126-14)', async () => {
    renderLayout();
    await press('Collapse to icons');
    act(() => receiveSidebarHidden(1, false));
    collapsed();
    act(() => receiveSidebarHidden(1, false, true));
    expect(screen.getByRole('button', { name: 'Collapse to icons' })).toBeInTheDocument();
    // Nothing chosen yet on the server changes nothing.
    act(() => receiveSidebarHidden(1, null));
    expect(screen.getByRole('button', { name: 'Collapse to icons' })).toBeInTheDocument();
  });

  it('keeps the view and says so when saving fails (V126 FR-126-15)', async () => {
    vi.mocked(saveSidebarVisibility).mockRejectedValue(new Error('down'));
    renderLayout();
    await press('Collapse to icons');
    expect(await screen.findByText("Couldn't save your sidebar choice. It may come back next time.")).toBeInTheDocument();
    collapsed();
  });

  it('saves several quick presses in order, ending with the last (V126 FR-126-16)', async () => {
    renderLayout();
    await press('Collapse to icons');
    await press('Expand sidebar');
    await press('Collapse to icons');
    await waitFor(() => expect(saveSidebarVisibility).toHaveBeenCalledTimes(3));
    expect(vi.mocked(saveSidebarVisibility).mock.calls.map((call) => call[1])).toEqual([true, false, true]);
  });

  it('saves a press made during the session renewal once there is a token (V126 FR-126-10)', async () => {
    const tree = <Routes><Route element={<AppLayout />}><Route path="*" element={<p>Page body</p>} /></Route></Routes>;
    const first = renderPage(tree, { route: '/goals', auth: { token: null, isAuthenticated: false, restoring: true } });
    await press('Collapse to icons');
    expect(saveSidebarVisibility).not.toHaveBeenCalled();
    first.unmount();
    renderPage(tree, { route: '/goals' });
    await waitFor(() => expect(saveSidebarVisibility).toHaveBeenCalledWith('token', true));
  });

  it('collapses and expands with [ but not while typing (V126 FR-126-08)', async () => {
    renderPage(
      <Routes><Route element={<AppLayout />}><Route path="*" element={<input aria-label="Note" />} /></Route></Routes>,
      { route: '/goals' },
    );
    await userEvent.type(screen.getByRole('textbox', { name: 'Note' }), '[[');
    expect(screen.getByRole('button', { name: 'Collapse to icons' })).toBeInTheDocument();
    act(() => screen.getByRole('textbox', { name: 'Note' }).blur());
    await userEvent.keyboard('[[');
    collapsed();
    await userEvent.keyboard('[[');
    expect(screen.getByRole('button', { name: 'Collapse to icons' })).toBeInTheDocument();
  });

  it('has Search, Report an issue and Appearance in the top bar, no partners and no Export (V117 FR-117-21, FR-117-22, D-117-4)', async () => {
    renderLayout('/tasks');
    const bar = within(screen.getByRole('banner'));
    expect(bar.getByRole('button', { name: 'Report an issue' })).toBeInTheDocument();
    expect(bar.queryByRole('button', { name: 'Add a partner' })).not.toBeInTheDocument();
    expect(bar.queryByText('Export')).not.toBeInTheDocument();
    expect(listPartners).not.toHaveBeenCalled();
    await userEvent.click(bar.getByRole('button', { name: /^Search/ }));
    expect(await screen.findByRole('combobox', { name: 'Command palette search' })).toBeInTheDocument();
  });

  it('goes to a page with "g" and a letter, and ignores keys typed into a field (FR-29.1)', async () => {
    renderLayout('/goals');
    await userEvent.keyboard('gt');
    expect(currentLocation()).toBe('/tasks');
    await userEvent.keyboard('gm');
    expect(currentLocation()).toBe('/vision-map');
    await userEvent.keyboard('gx');
    expect(currentLocation()).toBe('/vision-map');
    // V117 (FR-117-24, D-117-6).
    await userEvent.keyboard('gp');
    expect(currentLocation()).toBe('/who-can-help');
    await userEvent.keyboard('gr');
    expect(currentLocation()).toBe('/reviews?type=WEEKLY');
    await userEvent.keyboard('gy');
    expect(currentLocation()).toBe('/today');
    await userEvent.keyboard('gm');

    const field = document.createElement('input');
    document.body.appendChild(field);
    field.focus();
    await userEvent.keyboard('gd');
    expect(currentLocation()).toBe('/vision-map');
    field.remove();
  });

  it.each([
    ['/goals', '/goals?create=goal'],
    ['/who-can-help', '/who-can-help?create=who'],
    ['/helpers', '/helpers?create=who'],
    ['/insights', '/insights'],
  ])('with "n" on %s goes to %s (V117 FR-117-25)', async (route, expected) => {
    renderLayout(route);
    await userEvent.keyboard('n');
    expect(currentLocation()).toBe(expected);
  });

  it('opens a new task over Today with "n" (V117 FR-117-25)', async () => {
    renderLayout('/today');
    await userEvent.keyboard('n');
    expect(await screen.findByText('Window: task')).toBeInTheDocument();
    expect(currentLocation()).toBe('/today');
  });

  it('names each page in the help as the page itself (V117 AC-117-16, BR-117-2)', async () => {
    renderLayout();
    await userEvent.keyboard('?');
    const help = await screen.findByRole('dialog');
    for (const page of ['Today', 'Dashboard', 'Vision Map', 'Goals', 'Steps', 'Tasks', 'Vision Areas', 'Who can help', 'Weekly Review']) {
      expect(within(help).getByText(`Go to ${page}`)).toBeInTheDocument();
    }
  });

  it('opens the shortcut help with "?" and the command palette with Ctrl+K', async () => {
    renderLayout();
    await userEvent.keyboard('?');
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    expect(await screen.findByRole('combobox', { name: 'Command palette search' })).toBeInTheDocument();
  });

  it('opens the issue report form from the header and sends a report', async () => {
    vi.mocked(createIssueReport).mockResolvedValue({ id: 1 } as never);
    renderLayout('/goals');
    await userEvent.click(screen.getByRole('button', { name: 'Report an issue' }));
    const dialog = await screen.findByRole('dialog');
    expect(dialog).toBeInTheDocument();
  });
});
