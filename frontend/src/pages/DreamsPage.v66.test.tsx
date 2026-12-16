import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as aiApi from '../api/aiApi';
import * as aiPlanApi from '../api/aiPlanApi';
import * as dreamApi from '../api/dreamApi';
import * as goalApi from '../api/goalApi';
import * as growthApi from '../api/growthApi';
import * as visionAreaApi from '../api/visionAreaApi';
import { answerEmptyLists } from '../test/apiMocks';
import { aDream, aVisionArea } from '../test/builders';
import { renderPage } from '../test/render';
import { DreamsPage } from './DreamsPage';

vi.mock('../api/aiApi');
vi.mock('../api/aiPlanApi');
vi.mock('../api/dreamApi');
vi.mock('../api/goalApi');
vi.mock('../api/growthApi');
vi.mock('../api/visionAreaApi');

const row = (title: string) => screen.getByText(title).closest('tr') as HTMLElement;

describe('DreamsPage current dream (GS-FR-04, D-66-3)', { timeout: 30000 }, () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    answerEmptyLists([aiPlanApi, dreamApi, goalApi, visionAreaApi]);
    vi.mocked(aiApi.getAiStatus).mockResolvedValue({ available: false, reason: 'OFF', consentGiven: false, dailyLimit: 0, messagesLeftToday: 0 });
    vi.mocked(visionAreaApi.listVisionAreas).mockResolvedValue([aVisionArea({ id: 1, name: 'Career' })]);
    vi.mocked(dreamApi.listDreams).mockResolvedValue([
      aDream({ id: 1, title: 'Open a clinic', current: true }),
      aDream({ id: 2, title: 'Write a book', sortOrder: 1 }),
    ]);
  });

  it('marks the current dream and moves the mark to another dream', async () => {
    vi.mocked(growthApi.markCurrentDream).mockResolvedValue(undefined as never);
    renderPage(<DreamsPage />);
    await screen.findByText('Open a clinic');
    expect(within(row('Open a clinic')).getByText('Current dream')).toBeInTheDocument();

    await userEvent.click(within(row('Open a clinic')).getByRole('button', { name: 'Dream actions' }));
    expect(screen.queryByRole('menuitem', { name: 'Make this my current dream' })).not.toBeInTheDocument();
    await userEvent.keyboard('{Escape}');

    await userEvent.click(within(row('Write a book')).getByRole('button', { name: 'Dream actions' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Make this my current dream' }));
    expect(growthApi.markCurrentDream).toHaveBeenCalledWith('token', 2);
    await waitFor(() => expect(dreamApi.listDreams).toHaveBeenCalledTimes(2));
  });

  it('says why a dream cannot become current', async () => {
    vi.mocked(growthApi.markCurrentDream).mockRejectedValue(new Error('Write why this dream matters first.'));
    renderPage(<DreamsPage />);
    await screen.findByText('Write a book');
    await userEvent.click(within(row('Write a book')).getByRole('button', { name: 'Dream actions' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Make this my current dream' }));
    expect(await screen.findByText('Write why this dream matters first.')).toBeInTheDocument();
  });
});
