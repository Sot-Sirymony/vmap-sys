import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { listCoachParticipants } from '../api/cohortApi';
import type { CoachParticipant } from '../types/vision';
import { CoachPage } from './CoachPage';

let role = 'COACH';
vi.mock('../context/AuthContext', () => ({ useAuth: () => ({ token: 'token', user: { role } }) }));
vi.mock('../api/cohortApi', () => ({ listCoachParticipants: vi.fn() }));
vi.mock('../api/aiApi', () => ({
  listAiSafetyAlerts: vi.fn().mockResolvedValue([]),
  acknowledgeAiSafetyAlert: vi.fn(),
  getAiStatus: vi.fn().mockResolvedValue({ available: false, reason: 'OFF', consentGiven: false, dailyLimit: 10, messagesLeftToday: 10 }),
}));

function participant(fullName: string, daysInactive: number): CoachParticipant {
  return {
    userId: daysInactive + 1,
    fullName,
    email: `${fullName}@example.com`,
    cohortId: 1,
    cohortName: 'Pilot',
    lastActiveAt: '2026-11-01T00:00:00Z',
    daysInactive,
    atRisk: daysInactive >= 7,
    metrics: { metrics: [{ id: 'BO-01', label: 'Dreams written and ranked', value: '1', target: 'At least 1', met: true }] },
    riskReasons: [],
    riskCodes: [],
    lastCommentAt: null,
    neverStarted: false,
    joinedAt: '2026-09-01T00:00:00Z',
    journalsShared: false,
    aiConsent: true,
  };
}

const page = () => render(<MemoryRouter><CoachPage /></MemoryRouter>);

describe('CoachPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    role = 'COACH';
  });

  it('turns away someone who is not a coach without loading anything', () => {
    role = 'USER';
    page();
    expect(screen.getByText('Only a coach can open the coach workspace.')).toBeInTheDocument();
    expect(listCoachParticipants).not.toHaveBeenCalled();
  });

  const nameLinks = () => screen.queryAllByRole('link').map((link) => link.textContent).filter((text) => text !== 'Cohorts');

  it('puts those who need the coach first, with the count (V104 FR-104-01, FR-104-02)', async () => {
    vi.mocked(listCoachParticipants).mockResolvedValue([participant('Active', 0), participant('Quiet', 9)]);
    page();

    expect(await screen.findByText('Needs you: 1 of 2')).toBeInTheDocument();
    expect(screen.getByText('Everyone else')).toBeInTheDocument();
    expect(nameLinks()).toEqual(['Quiet', 'Active']);
  });

  it('finds a person by name without putting the name in the address (FR-104-04, BR-104-4)', async () => {
    vi.mocked(listCoachParticipants).mockResolvedValue([participant('Active', 0), participant('Quiet', 9)]);
    page();
    await screen.findByText('Needs you: 1 of 2');
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search participants' }), 'quiet');
    await waitFor(() => expect(nameLinks()).toEqual(['Quiet']));
  });
});
