import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as communicationApi from '../api/communicationApi';
import * as obstacleApi from '../api/obstacleApi';
import * as followUpApi from '../api/followUpApi';
import { anObstacle } from '../test/builders';
import { currentLocation, renderPage } from '../test/render';
import type { FollowUp } from '../types/vision';
import { isSnoozed, NextActionPromptProvider, useNextActionPrompts } from './NextActionPromptContext';

vi.mock('../api/communicationApi');
vi.mock('../api/obstacleApi');
vi.mock('../api/followUpApi');

/** V44 (FR-30 to FR-32) — closing the loop after a follow-up is done. */
const obstacleFollowUp: FollowUp = {
  id: 1, sourceType: 'OBSTACLE', sourceId: 44, parentId: null, sourceLabel: 'Statistics skills gap', sourceArchived: false,
  kind: 'TASK', recordId: 12, recordCode: 'T-012', title: 'Book one session to learn statistics', status: 'COMPLETED',
  date: '2027-01-10', recordArchived: false, open: false, createdAt: '2026-12-10T08:00:00Z',
};

function Trigger({ followUp }: { followUp: FollowUp }) {
  const { afterComplete } = useNextActionPrompts();
  return <button type="button" onClick={() => afterComplete(followUp)}>complete</button>;
}

const open = (followUp: FollowUp) => renderPage(<NextActionPromptProvider><Trigger followUp={followUp} /></NextActionPromptProvider>);

describe('close the loop (FR-30, FR-31)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    vi.mocked(obstacleApi.getObstacle).mockResolvedValue(anObstacle({ id: 44, title: 'Statistics skills gap', status: 'IN_PROGRESS', rootCause: '' }));
    vi.mocked(obstacleApi.updateObstacle).mockResolvedValue(anObstacle({ id: 44, status: 'RESOLVED' }));
    vi.mocked(followUpApi.answerFollowUp).mockResolvedValue(undefined);
  });

  it('asks whether the obstacle is resolved, and Yes resolves it with a root cause', async () => {
    const user = userEvent.setup();
    open(obstacleFollowUp);
    await user.click(screen.getByText('complete'));
    expect(screen.getByRole('dialog', { name: 'Is "Statistics skills gap" resolved?' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Yes' }));
    await user.click(await screen.findByRole('button', { name: 'Resolve' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Say what the root cause was');
    await user.type(screen.getByRole('textbox', { name: 'Root cause' }), 'Never practised');
    await user.click(screen.getByRole('button', { name: 'Resolve' }));
    await waitFor(() => expect(obstacleApi.updateObstacle).toHaveBeenCalledWith('token', 44, expect.objectContaining({
      status: 'RESOLVED', rootCause: 'Never practised',
    })));
    // NFR-07: the answer is kept in the audit trail.
    await waitFor(() => expect(followUpApi.answerFollowUp).toHaveBeenCalledWith('token', 1, 'RESOLVED'));
  });

  it('puts the question off for three days with Not yet, and never asks twice in a session', async () => {
    const user = userEvent.setup();
    open(obstacleFollowUp);
    await user.click(screen.getByText('complete'));
    await user.click(screen.getByRole('button', { name: 'Not yet' }));
    expect(isSnoozed(44)).toBe(true);
    expect(followUpApi.answerFollowUp).toHaveBeenCalledWith('token', 1, 'NOT_YET');
    await user.click(screen.getByText('complete'));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('opens the obstacle\'s next action with Add next action', async () => {
    const user = userEvent.setup();
    open(obstacleFollowUp);
    await user.click(screen.getByText('complete'));
    await user.click(screen.getByRole('button', { name: 'Add next action' }));
    expect(currentLocation()).toBe('/obstacles?act=44');
    expect(followUpApi.answerFollowUp).toHaveBeenCalledWith('token', 1, 'ADD_NEXT');
  });

  it('offers to log the contact after a partner follow-up (FR-32)', async () => {
    const user = userEvent.setup();
    open({ ...obstacleFollowUp, sourceType: 'PARTNER', sourceId: 9, sourceLabel: 'Dr Lina' });
    await user.click(screen.getByText('complete'));
    expect(screen.getByText('Done. Log how the contact went?')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Log contact' }));
    expect(currentLocation()).toBe('/partners/9?log=1');
  });

  it('stays quiet for messages and archived sources', async () => {
    const user = userEvent.setup();
    open({ ...obstacleFollowUp, sourceArchived: true });
    await user.click(screen.getByText('complete'));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

describe('change notes (V48, FR-48-14)', () => {
  it('says what a message became when its Send task is completed', async () => {
    vi.mocked(communicationApi.getCommunicationMessage).mockResolvedValue({ id: 8, subject: 'Survey review', status: 'SENT' } as never);
    const user = userEvent.setup();
    open({ ...obstacleFollowUp, sourceType: 'MESSAGE', sourceId: 8, sourceLabel: 'Survey review' });
    await user.click(screen.getByText('complete'));
    expect(communicationApi.getCommunicationMessage).toHaveBeenCalledWith('token', 8);
    expect(await screen.findByText('Message "Survey review" is now Sent.')).toBeInTheDocument();
  });
});
