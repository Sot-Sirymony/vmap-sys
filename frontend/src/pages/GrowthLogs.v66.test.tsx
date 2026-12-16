import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as goalApi from '../api/goalApi';
import * as growthApi from '../api/growthApi';
import { aGoal } from '../test/builders';
import { renderPage } from '../test/render';
import { CharacterLogPage } from './CharacterLogPage';
import { CriticismLogPage } from './CriticismLogPage';
import { RelationshipLogPage } from './RelationshipLogPage';
import { SetbacksPage } from './SetbacksPage';

vi.mock('../api/growthApi');
vi.mock('../api/goalApi');

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(goalApi.listGoals).mockResolvedValue([aGoal({ id: 4, title: 'Find a building' })]);
});

describe('SetbacksPage (GS-FR-23)', () => {
  it('logs an attempt against a goal and sends blank choices as null', async () => {
    vi.mocked(growthApi.listSetbacks).mockResolvedValue([]);
    vi.mocked(growthApi.createSetback).mockResolvedValue({} as never);
    renderPage(<SetbacksPage />);
    expect(await screen.findByText(/No attempts logged yet/)).toBeInTheDocument();
    expect(screen.getByText('Only you can see these entries. Your coach and the AI never read them.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Log an attempt' }));
    const save = screen.getByRole('button', { name: 'Save' });
    expect(save).toBeDisabled();
    await userEvent.type(screen.getByRole('textbox', { name: 'What I tried, or what happened' }), 'Asked the bank');
    await userEvent.click(save);
    expect(growthApi.createSetback).toHaveBeenCalledWith('token', expect.objectContaining({
      goalId: null, entryDate: null, whatHappened: 'Asked the bank', status: 'OPEN',
    }));
    await waitFor(() => expect(growthApi.listSetbacks).toHaveBeenCalledTimes(2));
  });

  it('edits an entry, shows a save error, and archives', async () => {
    vi.mocked(growthApi.listSetbacks).mockResolvedValue([{
      id: 3, goalId: 4, goalTitle: 'Find a building', entryDate: '2026-12-10', whatHappened: 'Asked the bank', result: 'No',
      causes: null, lesson: 'Bring a plan', nextTry: 'Another bank', status: 'COMPLETE',
    }]);
    vi.mocked(growthApi.updateSetback).mockRejectedValue(new Error('A lesson and next try are needed'));
    vi.mocked(growthApi.archiveSetback).mockResolvedValue(undefined as never);
    renderPage(<SetbacksPage />);
    expect(await screen.findByText('Asked the bank')).toBeInTheDocument();
    expect(screen.getByText('Complete')).toBeInTheDocument();
    expect(screen.getByText('Goal: Find a building')).toBeInTheDocument();
    expect(screen.getByText('Lesson: Bring a plan')).toBeInTheDocument();
    expect(screen.getByText('Next try: Another bank')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Edit' }));
    expect(screen.getByRole('textbox', { name: 'Causes' })).toHaveValue('');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(growthApi.updateSetback).toHaveBeenCalledWith('token', 3, expect.objectContaining({ goalId: '4', status: 'COMPLETE' }));
    expect(await screen.findByText('A lesson and next try are needed')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    await userEvent.click(screen.getByRole('button', { name: 'Archive' }));
    expect(growthApi.archiveSetback).toHaveBeenCalledWith('token', 3);
  });

  it('shows load and archive errors', async () => {
    vi.mocked(growthApi.listSetbacks).mockResolvedValueOnce([{
      id: 3, entryDate: '2026-12-10', whatHappened: 'Asked', status: 'OPEN',
    }]);
    vi.mocked(growthApi.archiveSetback).mockRejectedValue(new Error('Not yours'));
    renderPage(<SetbacksPage />);
    expect(await screen.findByText('Open')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Archive' }));
    expect(await screen.findByText('Not yours')).toBeInTheDocument();
  });
});

describe('RelationshipLogPage (GS-FR-29)', () => {
  it('shows the four steps and saves the checklist', async () => {
    vi.mocked(growthApi.listRelationships).mockResolvedValue([{
      id: 2, entryDate: '2026-12-12', person: 'Dara', whatHappened: 'We argued about money', listenedFirst: true, answeredGently: false,
      admittedPart: true, didGood: false, status: 'RESOLVED',
    }]);
    vi.mocked(growthApi.createRelationship).mockResolvedValue({} as never);
    renderPage(<RelationshipLogPage />);
    expect(await screen.findByText('Dara: We argued about money')).toBeInTheDocument();
    expect(screen.getByText('Resolved')).toBeInTheDocument();
    expect(screen.getByText('✓ Listened first')).toBeInTheDocument();
    expect(screen.getByText('○ Answered gently')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Log a moment' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Person' }), 'Sokha');
    await userEvent.type(screen.getByRole('textbox', { name: 'What happened' }), 'Late again');
    await userEvent.click(screen.getByRole('checkbox', { name: 'I listened first' }));
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(growthApi.createRelationship).toHaveBeenCalledWith('token', expect.objectContaining({
      person: 'Sokha', whatHappened: 'Late again', listenedFirst: true, answeredGently: false, status: 'OPEN',
    }));
  });

  it('loads checkboxes when editing', async () => {
    vi.mocked(growthApi.listRelationships).mockResolvedValue([{
      id: 2, entryDate: '2026-12-12', person: 'Dara', whatHappened: 'Argued', listenedFirst: true, answeredGently: false,
      admittedPart: false, didGood: false, status: 'OPEN',
    }]);
    renderPage(<RelationshipLogPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Edit' }));
    expect(screen.getByRole('checkbox', { name: 'I listened first' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'I did good to them' })).not.toBeChecked();
  });
});

describe('CriticismLogPage and CharacterLogPage (GS-FR-26, GS-FR-28)', () => {
  it('lists criticism entries and adds one', async () => {
    vi.mocked(growthApi.listCriticism).mockResolvedValue([{ id: 1, entryDate: '2026-12-01', source: 'My boss', whatSaid: 'Too slow' }]);
    vi.mocked(growthApi.createCriticism).mockResolvedValue({} as never);
    renderPage(<CriticismLogPage />);
    expect(await screen.findByText('My boss: Too slow')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Log criticism' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Who said it' }), 'A friend');
    await userEvent.type(screen.getByRole('textbox', { name: 'What was said' }), 'You never listen');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(growthApi.createCriticism).toHaveBeenCalledWith('token', expect.objectContaining({ source: 'A friend', whatSaid: 'You never listen' }));
  });

  it('lists character entries and shows a load error', async () => {
    vi.mocked(growthApi.listCharacter).mockResolvedValueOnce([{ id: 1, entryDate: '2026-12-01', quality: 'Patience', situation: 'Traffic' }]);
    const { unmount } = renderPage(<CharacterLogPage />);
    expect(await screen.findByText('Patience: Traffic')).toBeInTheDocument();
    unmount();
    vi.mocked(growthApi.listCharacter).mockRejectedValueOnce(new Error('Down'));
    renderPage(<CharacterLogPage />);
    expect(await screen.findByText('Down')).toBeInTheDocument();
  });
});
