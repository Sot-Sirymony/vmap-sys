import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { aDream, aGoal, anObstacle, aPartner, aReview, aStep, aTask, aVisionArea } from '../test/builders';
import { expectErrorInDialog, serve } from '../test/dialogErrors';
import { renderPage } from '../test/render';
import { CommunicationBuilderPage } from './CommunicationBuilderPage';
import { DreamsPage } from './DreamsPage';
import { GoalsPage } from './GoalsPage';
import { ObstaclesPage } from './ObstaclesPage';
import { PartnersPage } from './PartnersPage';
import { ReviewsHistoryPage } from './ReviewsHistoryPage';
import { StepsPage } from './StepsPage';
import { TasksBoardPage } from './TasksBoardPage';
import { VisionAreasPage } from './VisionAreasPage';

// V130: pickers ask for task names; the made-up server here does not answer that call.
vi.mock('../api/planNamesApi', () => ({
  listTaskLinks: async () => [],
}));

/**
 * V94 (AC-94-05, FR-94-40): group A, the nine pages with a create and edit
 * form. Only the network is replaced, so the server's own 400 answer is read
 * the way the app reads it.
 */
const message = {
  id: 1, partnerId: 1, audience: 'Mentor', purpose: 'Feedback', subject: 'My concept note', hook: 'Hello', problem: 'A gap',
  request: 'Thirty minutes', benefitToPartner: 'A study', expectedOutcome: 'A clear plan', messageBody: 'Dear mentor', status: 'DRAFT', archived: false,
};

const RECORDS = {
  'daily-log/top-three': { items: [] },
  'vision-areas': [aVisionArea()],
  dreams: [aDream()],
  goals: [aGoal()],
  steps: [aStep()],
  tasks: [aTask()],
  partners: [aPartner()],
  obstacles: [anObstacle({ relatedStepId: 1 })],
  'communication-messages': [message],
  reviews: [aReview({ reviewType: 'DAILY', reviewDate: '2026-11-01T08:00:00' })],
};

const PAGES: [string, ReactElement, string][] = [
  ['Vision Areas', <VisionAreasPage key="a" />, 'name'],
  ['Dreams', <DreamsPage key="d" />, 'title'],
  ['Goals', <GoalsPage key="g" />, 'title'],
  ['Steps', <StepsPage key="s" />, 'title'],
  ['Tasks', <TasksBoardPage key="t" />, 'title'],
  ['Partners', <PartnersPage key="p" />, 'name'],
  ['Obstacles', <ObstaclesPage key="o" />, 'title'],
  ['Messages', <CommunicationBuilderPage key="m" />, 'subject'],
  ['Reviews', <ReviewsHistoryPage key="r" />, 'reviewDate'],
];

async function chooseRowAction(page: ReactElement, action: string) {
  renderPage(page);
  const [menu] = await screen.findAllByRole('button', { name: /^(Vision area|Dream|Goal|Step|Task|Partner|Person|Obstacle|Message|Review) actions$/ }, { timeout: 5000 });
  await userEvent.click(menu);
  await userEvent.click(await screen.findByRole('menuitem', { name: action }));
}

async function openEdit(page: ReactElement) {
  await chooseRowAction(page, 'Edit');
  return screen.findByRole('dialog');
}

const saveChanges = () => fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Save changes' }));

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe.each(PAGES)('%s: a refused save (V94)', (name, page, field) => {
  it('says why in the form, keeps it open, and leaves nothing on the page', async () => {
    const server = serve(RECORDS);
    await openEdit(page);
    server.refuse('Validation failed', 400, [{ field, message: 'size must be between 0 and 220', rule: 'Size', max: 220 }]);
    saveChanges();
    const marked = await screen.findByText('Use at most 220 characters.');
    expect(marked.closest('[role="dialog"]')).not.toBeNull();
    const dialog = await expectErrorInDialog('Check the marked fields.');
    expect(marked.closest('label')!.querySelector('[aria-invalid="true"]')).not.toBeNull();

    server.refuse('It is archived. Restore it first.');
    saveChanges();
    await expectErrorInDialog('It is archived. Restore it first.');
    expect(screen.queryByText('Use at most 220 characters.')).not.toBeInTheDocument();
    expect(server.sent).toHaveBeenCalledTimes(2);

    await userEvent.click(dialog.getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(screen.queryByText('It is archived. Restore it first.')).not.toBeInTheDocument();
  }, 20_000);

  it('says VMS could not be reached, and closes once a second try is saved', async () => {
    const server = serve(RECORDS);
    await openEdit(page);
    server.goOffline();
    saveChanges();
    await expectErrorInDialog('VMS could not be reached. Check your internet connection and try again. Your text is still here.');
    server.accept();
    saveChanges();
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(server.sent).toHaveBeenCalledTimes(2);
  }, 20_000);

  it('keeps the Archive question open with the reason (AC-94-07)', async () => {
    const server = serve(RECORDS);
    if (name === 'Tasks') {
      // V102 (FR-102-09): one press and no question, so the reason is a message.
      server.refuse('It is still in use.');
      await chooseRowAction(page, 'Archive');
      expect(await screen.findByRole('alert')).toHaveTextContent('It is still in use.');
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      return;
    }
    await chooseRowAction(page, 'Archive');
    const question = within(await screen.findByRole('dialog'));
    server.refuse('It is still in use.');
    await userEvent.click(question.getByRole('button', { name: 'Archive' }));
    await expectErrorInDialog('It is still in use.');
    server.accept();
    await userEvent.click(question.getByRole('button', { name: 'Archive' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(server.sent).toHaveBeenCalledTimes(2);
  }, 20_000);
});
