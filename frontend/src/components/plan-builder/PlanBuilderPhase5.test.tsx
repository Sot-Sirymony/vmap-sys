import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { draftOutreach } from '../../api/aiDailyApi';
import { NewContactsOutreach } from './NewContactsOutreach';
import { helperFromSuggestion, removeHelper, riskFromSuggestion } from './draftModel';

vi.mock('../../api/aiDailyApi', () => ({ draftOutreach: vi.fn() }));

describe('Build my plan, phase 5', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('forgets a removed helper on the risks that named it', () => {
    const helper = helperFromSuggestion({ role: 'Adviser', supportType: 'ADVISOR', matches: [] }, 1);
    const risk = riskFromSuggestion({ title: 'Unsure', obstacleType: 'DECISION', severity: 'LOW', helperType: 'ADVISOR', fromFears: false },
      [helper], 1);
    expect(helper.partnerId).toBeNull();
    expect(risk.helperKey).toBe(helper.key);
    const next = removeHelper({ goals: [], helpers: [helper], risks: [risk] }, helper.key);
    expect(next.helpers).toEqual([]);
    expect(next.risks?.[0].helperKey).toBeNull();
  });

  it('drafts a message for a new contact, to copy and send yourself (PB-FR-27)', async () => {
    vi.mocked(draftOutreach).mockResolvedValue({ subject: 'Could you advise me?', message: 'Dear adviser, ...' });
    render(<NewContactsOutreach contacts={[{ partnerId: 41, name: 'Property lawyer', role: 'Property lawyer' }]}
      dreamId={5} dreamTitle="Own a home" token="t" language="en" />);

    await userEvent.click(screen.getByRole('button', { name: 'Draft a message' }));
    expect(draftOutreach).toHaveBeenCalledWith('t', expect.objectContaining({ partnerId: 41, relatedDreamId: 5 }), 'en');
    expect(await screen.findByDisplayValue('Could you advise me?')).toBeInTheDocument();
    expect(screen.getByText('Copy the message and send it yourself. Nothing is sent from here.')).toBeInTheDocument();
  });
});
