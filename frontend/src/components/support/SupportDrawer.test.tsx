import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as communicationApi from '../../api/communicationApi';
import * as followUpsDueApi from '../../api/followUpsDueApi';
import * as helperApi from '../../api/helperApi';
import * as obstacleApi from '../../api/obstacleApi';
import * as partnerApi from '../../api/partnerApi';
import * as storyApi from '../../api/storyApi';
import { pageOf } from '../../test/apiMocks';
import { aPartner, anObstacle } from '../../test/builders';
import { currentLocation, renderPage } from '../../test/render';
import type { CommunicationMessage, Helper, Story, SupportKind } from '../../types/vision';
import { FollowUpsDueLink, JourneyHeader } from './JourneyHeader';
import { changeNote } from './changeNotes';
import { MAILTO_LIMIT, mailtoLink, messageText } from './mailto';
import { showDay } from './storyLine';
import { useSupportDrawer } from './useSupportDrawer';

vi.mock('../../api/communicationApi');
vi.mock('../../api/followUpsDueApi');
vi.mock('../../api/helperApi');
vi.mock('../../api/obstacleApi');
vi.mock('../../api/partnerApi');
vi.mock('../../api/storyApi');

const story = (kind: SupportKind, id: number, overrides: Partial<Story> = {}): Story => ({
  kind, id, obstacles: [], helpers: [], partners: [], messages: [], contacts: [], actions: [], ...overrides,
});

const lina: Helper = {
  id: 61, code: 'H-061', category: 'KNOWLEDGE', kind: 'PERSON', name: 'Lina Chan', partnerId: null, partnerName: null,
  partnerArchived: false, archived: false, openObstacles: 1, toAsk: 1, asked: 0, helping: 0, done: 0,
};
const draft = {
  id: 9, subject: 'Sample size help', messageBody: 'Dear Lina, could you look at my sample size?', status: 'DRAFT', partnerId: 5, archived: false,
} as CommunicationMessage;

/** A page with the drawer, opened at a record by its address, like the four pages. */
function Harness({ onEdit }: Readonly<{ onEdit?: (kind: SupportKind, id: number) => boolean }>) {
  const drawer = useSupportDrawer({ onEdit });
  return (
    <>
      <button type="button" onClick={() => drawer.open('obstacle', 44)}>Open obstacle</button>
      {drawer.drawer}
    </>
  );
}

describe('the record drawer and its story (V48, FR-48-02 to FR-48-04)', { timeout: 30000 }, () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(obstacleApi.getObstacle).mockResolvedValue(anObstacle({ id: 44, title: 'Cannot size the sample', obstacleType: 'KNOWLEDGE', solution: 'Ask a statistician' }));
    vi.mocked(helperApi.getHelper).mockResolvedValue(lina);
    vi.mocked(communicationApi.getCommunicationMessage).mockResolvedValue(draft);
    vi.mocked(partnerApi.getPartner).mockResolvedValue(aPartner({ id: 5, name: 'Dr Lina Chan', email: 'lina@example.org' }));
    vi.mocked(storyApi.getStory).mockImplementation(async (_token, kind, id) => story(kind, id, {
      obstacles: [{ id: 44, title: 'Cannot size the sample', obstacleType: 'KNOWLEDGE', status: 'OPEN' }],
      helpers: [{ helperId: 61, obstacleId: 44, name: 'Lina Chan', kind: 'PERSON', helpStatus: 'ASKED', askedOn: '2026-12-09' }],
      partners: [{ id: 5, code: 'P-005', name: 'Dr Lina Chan', email: 'lina@example.org', status: 'CONTACTED' }],
      messages: [{ id: 9, subject: 'Sample size help', status: 'SENT', partnerId: 5, partnerName: 'Dr Lina Chan', sentOn: '2026-12-09', followUpDate: '2099-12-13' }],
      contacts: [{ id: 3, partnerId: 5, partnerName: 'Dr Lina Chan', channel: 'CALL', occurredOn: '2026-12-10', summary: 'Agreed to look' }],
      actions: [{ id: 2, sourceType: 'OBSTACLE', sourceId: 44, kind: 'TASK', recordId: 31, title: 'Book a call', status: 'IN_PROGRESS', open: true }],
    }));
  });

  it('opens an obstacle with its facts and story, and moves to another record from a story link', async () => {
    const user = userEvent.setup();
    renderPage(<Harness />, { route: '/obstacles', path: '/obstacles' });
    await user.click(screen.getByRole('button', { name: 'Open obstacle' }));
    const drawer = await screen.findByRole('dialog', { name: 'Cannot size the sample' });
    expect(currentLocation()).toBe('/obstacles?open=44&openKind=obstacle');
    expect(within(drawer).getByText('Ask a statistician')).toBeInTheDocument();
    const panel = within(drawer).getByRole('region', { name: 'The story so far' });
    expect(within(panel).getByText(/^You asked Dr Lina Chan on .+\. Follow up on .+\.$/)).toBeInTheDocument();
    expect(within(panel).getByText(/Asked since/)).toBeInTheDocument();
    expect(within(panel).getByText(/Agreed to look/)).toBeInTheDocument();
    expect(within(panel).getByRole('link', { name: 'Book a call' })).toHaveAttribute('href', '/tasks?open=31');
    // The obstacle itself is not linked from its own story.
    expect(within(panel).queryByRole('button', { name: 'Cannot size the sample' })).not.toBeInTheDocument();

    await user.click(within(panel).getByRole('button', { name: 'Sample size help' }));
    expect(await screen.findByRole('dialog', { name: 'Sample size help' })).toBeInTheDocument();
    expect(currentLocation()).toBe('/obstacles?open=9&openKind=message');
  });

  it('edits on the page that shows it, or goes to the record\'s own page', async () => {
    const user = userEvent.setup();
    const onEdit = vi.fn((kind: SupportKind) => kind === 'obstacle');
    const { unmount } = renderPage(<Harness onEdit={onEdit} />, { route: '/obstacles?open=44&openKind=obstacle', path: '/obstacles' });
    const drawer = await screen.findByRole('dialog', { name: 'Cannot size the sample' });
    await user.click(within(drawer).getByRole('button', { name: 'Edit' }));
    expect(onEdit).toHaveBeenCalledWith('obstacle', 44);
    await waitFor(() => expect(currentLocation()).toBe('/obstacles'));
    unmount();

    renderPage(<Harness onEdit={onEdit} />, { route: '/obstacles?open=9&openKind=message', path: '*' });
    const message = await screen.findByRole('dialog', { name: 'Sample size help' });
    await user.click(within(message).getByRole('button', { name: 'Edit' }));
    expect(currentLocation()).toBe('/communication?edit=9');
  });

  it('ignores an address that names no known record', async () => {
    renderPage(<Harness />, { route: '/obstacles?open=abc&openKind=obstacle', path: '/obstacles' });
    await screen.findByRole('button', { name: 'Open obstacle' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('shows why a record could not be loaded', async () => {
    vi.mocked(obstacleApi.getObstacle).mockRejectedValue(new Error('Not found'));
    renderPage(<Harness />, { route: '/obstacles?open=44&openKind=obstacle', path: '/obstacles' });
    expect(await screen.findByText('Not found')).toBeInTheDocument();
  });

  it('closes and gives focus back to what opened it', async () => {
    const user = userEvent.setup();
    renderPage(<Harness />, { route: '/obstacles', path: '/obstacles' });
    const opener = screen.getByRole('button', { name: 'Open obstacle' });
    await user.click(opener);
    const drawer = await screen.findByRole('dialog', { name: 'Cannot size the sample' });
    await user.click(within(drawer).getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await waitFor(() => expect(opener).toHaveFocus());
  });

  it('links an unlinked person helper to a new partner, so Write a message can follow (AC-48-14)', async () => {
    const user = userEvent.setup();
    vi.mocked(helperApi.linkHelperToPartner).mockResolvedValue({ ...lina, partnerId: 7, partnerName: 'Lina Chan' });
    vi.mocked(partnerApi.listPartners).mockResolvedValue(pageOf([aPartner({ id: 5, name: 'Dr Lina Chan' })]));
    renderPage(<Harness />, { route: '/helpers?open=61&openKind=helper', path: '/helpers' });
    const drawer = await screen.findByRole('dialog', { name: 'Lina Chan' });
    await user.click(within(drawer).getByRole('button', { name: 'Link to a partner' }));
    const group = within(drawer).getByRole('group', { name: 'Link to a partner' });
    expect(within(group).getByRole('combobox', { name: 'Partner' })).toHaveTextContent('Make a partner from Lina Chan');
    await user.click(within(group).getByRole('button', { name: 'Link' }));
    expect(helperApi.linkHelperToPartner).toHaveBeenCalledWith('token', 61, undefined);
    expect(await screen.findByText('Lina Chan is now linked to a partner.')).toBeInTheDocument();
  });

  it('offers Write a message for a helper who stands for a partner, on its one obstacle', async () => {
    const user = userEvent.setup();
    vi.mocked(helperApi.getHelper).mockResolvedValue({ ...lina, partnerId: 5, partnerName: 'Dr Lina Chan', partnerEmail: 'lina@example.org', partnerStatus: 'CONTACTED' });
    renderPage(<Harness />, { route: '/helpers?open=61&openKind=helper', path: '*' });
    const drawer = await screen.findByRole('dialog', { name: 'Lina Chan' });
    expect(within(drawer).getByText('lina@example.org')).toBeInTheDocument();
    await user.click(within(drawer).getByRole('button', { name: 'Write a message' }));
    expect(currentLocation()).toBe('/communication?create=message&partnerId=5&helperId=61&obstacleId=44');
  });

  it('offers Write a message for a partner', async () => {
    const user = userEvent.setup();
    renderPage(<Harness />, { route: '/partners?open=5&openKind=partner', path: '*' });
    const drawer = await screen.findByRole('dialog', { name: 'Dr Lina Chan' });
    await user.click(within(drawer).getByRole('button', { name: 'Write a message' }));
    expect(currentLocation()).toBe('/communication?create=message&partnerId=5');
  });
});

describe('sending a message from VMS (V48, FR-48-10 to FR-48-12)', { timeout: 30000 }, () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(communicationApi.getCommunicationMessage).mockResolvedValue(draft);
    vi.mocked(storyApi.getStory).mockResolvedValue(story('message', 9, {
      partners: [{ id: 5, code: 'P-005', name: 'Dr Lina Chan', email: 'lina@example.org', status: 'TO_CONTACT' }],
    }));
  });

  it('copies the subject and message as plain text, and says so', async () => {
    const user = userEvent.setup();
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
    renderPage(<Harness />, { route: '/communication?open=9&openKind=message', path: '/communication' });
    const drawer = await screen.findByRole('dialog', { name: 'Sample size help' });
    await user.click(within(drawer).getByRole('button', { name: 'Copy message' }));
    expect(writeText).toHaveBeenCalledWith('Sample size help\n\nDear Lina, could you look at my sample size?');
    expect(within(drawer).getByRole('status')).toHaveTextContent('Copied');
  });

  it('says when copying failed', async () => {
    const user = userEvent.setup();
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('denied'));
    renderPage(<Harness />, { route: '/communication?open=9&openKind=message', path: '/communication' });
    const drawer = await screen.findByRole('dialog', { name: 'Sample size help' });
    await user.click(within(drawer).getByRole('button', { name: 'Copy message' }));
    expect(within(drawer).getByRole('status')).toHaveTextContent('Could not copy. Select the message and copy it.');
  });

  it('opens the email app with To, Subject and Body filled (AC-48-01)', async () => {
    renderPage(<Harness />, { route: '/communication?open=9&openKind=message', path: '/communication' });
    const drawer = await screen.findByRole('dialog', { name: 'Sample size help' });
    expect(within(drawer).getByRole('link', { name: 'Open in email' })).toHaveAttribute('href',
      'mailto:lina%40example.org?subject=Sample%20size%20help&body=Dear%20Lina%2C%20could%20you%20look%20at%20my%20sample%20size%3F');
  });

  it('offers only Copy when the partner has no email (AC-48-03), and says when the message is too long for email', async () => {
    vi.mocked(storyApi.getStory).mockResolvedValue(story('message', 9, {
      partners: [{ id: 5, code: 'P-005', name: 'Dr Lina Chan', email: null, status: 'TO_CONTACT' }],
    }));
    const { unmount } = renderPage(<Harness />, { route: '/communication?open=9&openKind=message', path: '/communication' });
    const drawer = await screen.findByRole('dialog', { name: 'Sample size help' });
    expect(within(drawer).queryByRole('link', { name: 'Open in email' })).not.toBeInTheDocument();
    expect(within(drawer).getByRole('button', { name: 'Copy message' })).toBeInTheDocument();
    unmount();

    vi.mocked(storyApi.getStory).mockResolvedValue(story('message', 9, {
      partners: [{ id: 5, code: 'P-005', name: 'Dr Lina Chan', email: 'lina@example.org', status: 'TO_CONTACT' }],
    }));
    vi.mocked(communicationApi.getCommunicationMessage).mockResolvedValue({ ...draft, messageBody: 'x'.repeat(MAILTO_LIMIT) });
    renderPage(<Harness />, { route: '/communication?open=9&openKind=message', path: '/communication' });
    const long = await screen.findByRole('dialog', { name: 'Sample size help' });
    expect(within(long).getByText('This message is too long to open in email. Copy it instead.')).toBeInTheDocument();
    expect(within(long).queryByRole('link', { name: 'Open in email' })).not.toBeInTheDocument();
  });

  it('marks it sent, names every change, and undoes them (AC-48-02)', async () => {
    const user = userEvent.setup();
    const undo = { followUpDate: null, obstacleId: 44, helperId: 61, helpStatus: 'TO_ASK' as const, partnerId: 5, partnerStatus: 'TO_CONTACT' as const };
    vi.mocked(communicationApi.markMessageSent).mockResolvedValue({
      message: { ...draft, status: 'SENT' },
      changes: [
        { kind: 'MESSAGE', id: 9, name: 'Sample size help', from: 'DRAFT', to: 'SENT' },
        { kind: 'HELPER', id: 61, name: 'Lina Chan', from: 'TO_ASK', to: 'ASKED' },
        { kind: 'PARTNER', id: 5, name: 'Dr Lina Chan', from: 'TO_CONTACT', to: 'CONTACTED' },
      ],
      undo,
    });
    vi.mocked(communicationApi.undoMessageSent).mockResolvedValue(draft);
    renderPage(<Harness />, { route: '/communication?open=9&openKind=message', path: '/communication' });
    const drawer = await screen.findByRole('dialog', { name: 'Sample size help' });
    await user.click(within(drawer).getByRole('button', { name: 'I sent it' }));
    expect(communicationApi.markMessageSent).toHaveBeenCalledWith('token', 9);
    const note = 'Message marked Sent. Lina Chan is now Asked. Dr Lina Chan is now Contacted.';
    expect(await within(drawer).findByRole('status')).toHaveTextContent(note);
    // The drawer is modal, so Undo is in it as well as in the note.
    await user.click(within(drawer).getByRole('button', { name: 'Undo' }));
    expect(communicationApi.undoMessageSent).toHaveBeenCalledTimes(1);
    expect(communicationApi.undoMessageSent).toHaveBeenCalledWith('token', 9, undo);
    await waitFor(() => expect(within(drawer).getByRole('status')).toHaveTextContent('Undone. The message is a draft again.'));
    expect(within(drawer).queryByRole('button', { name: 'Undo' })).not.toBeInTheDocument();
  });

  it('shows why marking it sent failed', async () => {
    const user = userEvent.setup();
    vi.mocked(communicationApi.markMessageSent).mockRejectedValue(new Error('Only a draft can be marked sent.'));
    renderPage(<Harness />, { route: '/communication?open=9&openKind=message', path: '/communication' });
    const drawer = await screen.findByRole('dialog', { name: 'Sample size help' });
    await user.click(within(drawer).getByRole('button', { name: 'I sent it' }));
    expect(await screen.findByText('Only a draft can be marked sent.')).toBeInTheDocument();
  });

  it('offers no I sent it once a message is sent', async () => {
    vi.mocked(communicationApi.getCommunicationMessage).mockResolvedValue({ ...draft, status: 'SENT', sentOn: '2026-12-09', followUpDate: '2026-12-12' });
    renderPage(<Harness />, { route: '/communication?open=9&openKind=message', path: '/communication' });
    const drawer = await screen.findByRole('dialog', { name: 'Sample size help' });
    expect(within(drawer).getByText(showDay('2026-12-09'))).toBeInTheDocument();
    expect(within(drawer).queryByRole('button', { name: 'I sent it' })).not.toBeInTheDocument();
  });
});

describe('the journey header and the Dashboard link (V48, FR-48-01, FR-48-13)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('says how the page fits, counts follow-ups due and opens Get help on Obstacles', async () => {
    const user = userEvent.setup();
    vi.mocked(followUpsDueApi.listFollowUpsDue).mockResolvedValue([{ type: 'MESSAGE', recordId: 1 }, { type: 'PARTNER', recordId: 2 }]);
    renderPage(<JourneyHeader page="partners" token="token" />, { route: '/partners', path: '*' });
    expect(screen.getByText('Partners: the people who can help. Start from Get help when you are stuck.')).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: 'Follow-ups due (2)' })).toHaveAttribute('href', '/communication?tab=follow-ups');
    await user.click(screen.getByRole('button', { name: 'Get help' }));
    expect(currentLocation()).toBe('/obstacles?getHelp=new');
  });

  it('shows no count when the count could not be loaded', async () => {
    vi.mocked(followUpsDueApi.listFollowUpsDue).mockRejectedValue(new Error('offline'));
    const onGetHelp = vi.fn();
    renderPage(<JourneyHeader page="obstacles" token="token" onGetHelp={onGetHelp} />);
    await waitFor(() => expect(followUpsDueApi.listFollowUpsDue).toHaveBeenCalled());
    expect(screen.getByRole('link', { name: 'Follow-ups due' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Get help' }));
    expect(onGetHelp).toHaveBeenCalled();
  });

  it('links the Dashboard to follow-ups only when some are due', async () => {
    vi.mocked(followUpsDueApi.listFollowUpsDue).mockResolvedValue([{ type: 'MESSAGE', recordId: 1 }]);
    const { unmount } = renderPage(<FollowUpsDueLink token="token" />);
    expect(await screen.findByRole('link', { name: '1 follow-up is due' })).toHaveAttribute('href', '/communication?tab=follow-ups');
    unmount();

    vi.mocked(followUpsDueApi.listFollowUpsDue).mockResolvedValue([{ type: 'MESSAGE', recordId: 1 }, { type: 'MESSAGE', recordId: 2 }]);
    const second = renderPage(<FollowUpsDueLink token="token" />);
    expect(await screen.findByRole('link', { name: '2 follow-ups are due' })).toBeInTheDocument();
    second.unmount();

    vi.mocked(followUpsDueApi.listFollowUpsDue).mockResolvedValue([]);
    renderPage(<FollowUpsDueLink token="token" />);
    await waitFor(() => expect(followUpsDueApi.listFollowUpsDue).toHaveBeenCalledTimes(3));
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });
});

describe('change notes and email links (V48)', () => {
  it('names each change in one line, using the status labels', () => {
    expect(changeNote([
      { kind: 'MESSAGE', id: 1, from: 'DRAFT', to: 'SENT' },
      { kind: 'HELPER', id: 2, name: 'Sok', from: 'TO_ASK', to: 'ASKED' },
      { kind: 'PARTNER', id: 3, name: 'Dr Lina', from: 'TO_CONTACT', to: 'CONTACTED' },
    ])).toBe('Message marked Sent. Sok is now Asked. Dr Lina is now Contacted.');
    expect(changeNote([{ kind: 'PARTNER', id: 3, name: null, from: 'X', to: 'SOMETHING_NEW' }])).toBe(' is now SOMETHING_NEW.');
  });

  it('builds a mailto link within the safe length, else none', () => {
    expect(mailtoLink(' a@b.org ', 'Hi', 'Line 1\nLine 2')).toBe('mailto:a%40b.org?subject=Hi&body=Line%201%0ALine%202');
    expect(mailtoLink('a@b.org', 'Hi', 'x'.repeat(MAILTO_LIMIT))).toBeNull();
    expect(messageText(' Hi ', '')).toBe('Hi');
  });
});
