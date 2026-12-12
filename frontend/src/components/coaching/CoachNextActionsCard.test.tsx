import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import * as followUpApi from '../../api/followUpApi';
import { renderPage } from '../../test/render';
import { CoachNextActionsCard } from './CoachNextActionsCard';

vi.mock('../../api/followUpApi');

/** BRD 44 (FR-34) — a participant's next actions, read-only for the coach. */
describe('CoachNextActionsCard', () => {
  it('shows the counts and each follow-up with its source, and no controls', async () => {
    vi.mocked(followUpApi.getCoachNextActions).mockResolvedValue({
      obstaclesWithoutNextAction: 2, partnersWithoutNextAction: 1,
      followUps: [{ id: 1, sourceType: 'OBSTACLE', sourceId: 4, parentId: null, sourceLabel: 'No data', sourceArchived: false,
        kind: 'TASK', recordId: 9, recordCode: 'T-009', title: 'Ask the ethics office', status: 'IN_PROGRESS', date: null,
        recordArchived: false, open: true, createdAt: '' }],
    });
    renderPage(<CoachNextActionsCard token="token" participantId={3} />);
    expect(await screen.findByText('Ask the ethics office')).toBeInTheDocument();
    expect(screen.getByText('From obstacle: No data')).toBeInTheDocument();
    expect(screen.getByText('2 open obstacles have no next action')).toBeInTheDocument();
    expect(screen.getByText('1 partners need a follow-up')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(followUpApi.getCoachNextActions).toHaveBeenCalledWith('token', 3);
  });
});
