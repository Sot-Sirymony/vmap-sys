import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { completeModuleActionStep } from '../api/growthApi';
import { completeModule, getModule, listModules } from '../api/moduleApi';
import type { LearningModuleDetail } from '../types/vision';
import { ModuleDetailPage } from './ModuleDetailPage';

vi.mock('../context/AuthContext', () => ({ useAuth: () => ({ token: 'token', user: { id: 7 } }) }));
vi.mock('../api/moduleApi', () => ({ getModule: vi.fn(), completeModule: vi.fn(), listModules: vi.fn() }));
vi.mock('../api/growthApi', () => ({ completeModuleActionStep: vi.fn() }));

const base: LearningModuleDetail = {
  number: 1, position: 2, stage: 'BREAK_CHAINS', title: 'Rewrite Limiting Beliefs', summary: 'Summary', guidance: 'Guidance',
  exerciseInstructions: 'Instructions', linkPath: null, fields: [], rows: [], requirementMessage: null, status: 'AVAILABLE', completedAt: null,
};

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/modules/1']}>
      <Routes><Route path="/modules/:moduleNumber" element={<ModuleDetailPage />} /></Routes>
    </MemoryRouter>,
  );
}

describe('ModuleDetailPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(listModules).mockResolvedValue([]);
  });

  it('saves a form exercise with the rows the user typed', async () => {
    const fields = [{ key: 'belief', label: 'Limiting belief', type: 'text' }];
    vi.mocked(getModule).mockResolvedValue({ ...base, fields });
    vi.mocked(completeModule).mockResolvedValue({ ...base, fields, status: 'COMPLETED' });
    renderPage();

    await userEvent.type(await screen.findByLabelText('Limiting belief'), 'Too late');
    await userEvent.click(screen.getByRole('button', { name: 'Save exercise' }));

    await waitFor(() => expect(completeModule).toHaveBeenCalledWith('token', 1, [{ belief: 'Too late' }], 'en'));
    expect(await screen.findByText('Saved.')).toBeInTheDocument();
  });

  it('has the name of the top bar as its heading, and its title below (V117 FR-117-26)', async () => {
    vi.mocked(getModule).mockResolvedValue(base);
    renderPage();
    expect(await screen.findByRole('heading', { level: 2, name: 'Rewrite Limiting Beliefs' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Module 1' })).toBeInTheDocument();
  });

  it('blocks a data-proven module and says what is missing', async () => {
    vi.mocked(getModule).mockResolvedValue({ ...base, number: 2, linkPath: '/journal', requirementMessage: 'Log at least one fear first.' });
    renderPage();

    expect(await screen.findByText('Still to do: Log at least one fear first.')).toBeInTheDocument();
    // V107 (FR-107-32): one button, to the page where it is done.
    expect(screen.queryByRole('button', { name: 'Finish this lesson' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Open Journal' })).toBeEnabled();
  });

  it('shows why a locked module cannot open', async () => {
    vi.mocked(getModule).mockRejectedValue(new Error('Finish the earlier modules to unlock this one.'));
    renderPage();

    expect(await screen.findByText('Finish the earlier modules to unlock this one.')).toBeInTheDocument();
  });

  it('completes the action step with an optional note, which opens the next module (V66 GS-FR-19, V68 GM-FR-01)', async () => {
    vi.mocked(getModule).mockResolvedValue({ ...base, actionStep: 'Tell one person your dream this week.', actionDoneAt: null });
    vi.mocked(completeModuleActionStep)
      .mockRejectedValueOnce(new Error('Try again later.'))
      .mockResolvedValueOnce({ ...base, actionStep: 'Tell one person your dream this week.', actionDoneAt: '2026-12-16T09:00:00',
        actionNote: 'Called two people' })
      .mockResolvedValueOnce({ ...base, actionStep: 'Tell one person your dream this week.', actionDoneAt: '2026-12-16T09:00:00',
        actionNote: 'Called three people' });
    renderPage();

    expect(await screen.findByText('Tell one person your dream this week.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'I did this action step' }));
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Try again later.')).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Note (optional)'), 'Called two people');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Done on 2026-12-16. The next module is open.')).toBeInTheDocument();
    expect(screen.getByText('Your note: Called two people')).toBeInTheDocument();
    expect(completeModuleActionStep).toHaveBeenLastCalledWith('token', 1, 'en', 'Called two people');

    // AC-68-02: Edit note keeps the date and shows the new note.
    await userEvent.click(screen.getByRole('button', { name: 'Edit note' }));
    const box = screen.getByLabelText('Note (optional)');
    await userEvent.clear(box);
    await userEvent.type(box, 'Called three people');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Your note: Called three people')).toBeInTheDocument();
  });
});
