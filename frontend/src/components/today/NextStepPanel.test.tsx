import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import type { DailyPlanItem } from '../../types/vision';
import { NextStepPanel } from './NextStepPanel';

const TODAY = '2026-12-18';
const item = (more: Partial<DailyPlanItem> = {}): DailyPlanItem => ({
  kind: 'TASK', id: 7, code: 'T-007', title: 'Call the bank', owner: 'Me', priority: 'HIGH', dueDate: TODAY, status: 'NOT_STARTED',
  overdue: false, dreamId: 1, dreamTitle: 'Own a home', ...more,
});

function renderPanel(row: DailyPlanItem, more: Partial<Parameters<typeof NextStepPanel>[0]> = {}) {
  const handlers = { onStart: vi.fn(), onOpen: vi.fn(), onDone: vi.fn(), onStuck: vi.fn() };
  render(<MemoryRouter><NextStepPanel item={row} today={TODAY} {...handlers} {...more} /></MemoryRouter>);
  return handlers;
}

describe('NextStepPanel (V71)', () => {
  it('shows the title, the dream, the due words and the hours (FR-71-01)', () => {
    renderPanel(item({ details: { helpers: 0, helpersAsked: 0, estimatedHours: 2, dreamWhy: 'A safe place.' } }));
    const panel = screen.getByTestId('next-step');
    expect(screen.getByRole('heading', { name: 'Your next step' })).toBeInTheDocument();
    expect(panel).toHaveTextContent('Call the bank');
    expect(screen.getByRole('link', { name: 'Own a home' })).toHaveAttribute('href', '/dreams/1');
    expect(panel).toHaveTextContent('Due today');
    expect(panel).toHaveTextContent('About 2 h');
    expect(screen.getByTestId('next-step-why')).toHaveTextContent('A safe place.');
  });

  it('starts a new item and opens it; one in progress only opens (FR-71-02)', async () => {
    const first = renderPanel(item());
    await userEvent.click(screen.getByRole('button', { name: 'Start this task' }));
    expect(first.onStart).toHaveBeenCalledTimes(1);
    expect(first.onOpen).toHaveBeenCalledTimes(1);
  });

  it('says Continue for an item in progress and does not start it again', async () => {
    const handlers = renderPanel(item({ kind: 'STEP', status: 'IN_PROGRESS', dueDate: '2026-12-15' }));
    expect(screen.getByTestId('next-step')).toHaveTextContent('3 days late');
    await userEvent.click(screen.getByRole('button', { name: 'Continue' }));
    expect(handlers.onStart).not.toHaveBeenCalled();
    expect(handlers.onOpen).toHaveBeenCalledTimes(1);
  });

  it('names Start this step for a step, and has one primary button (AC-71-04)', () => {
    renderPanel(item({ kind: 'STEP', code: 'S-003' }));
    expect(screen.getByRole('button', { name: 'Start this step' })).toBeInTheDocument();
    expect(document.querySelectorAll('.MuiButton-contained')).toHaveLength(1);
  });

  it('marks done, reports stuck and opens the record from the title (FR-71-03)', async () => {
    const handlers = renderPanel(item());
    await userEvent.click(screen.getByRole('button', { name: 'Mark done: Call the bank' }));
    expect(handlers.onDone).toHaveBeenCalledWith(expect.objectContaining({ id: 7 }));
    await userEvent.click(screen.getByRole('button', { name: "I'm stuck on this" }));
    expect(handlers.onStuck).toHaveBeenCalledTimes(1);
    await userEvent.click(screen.getByRole('button', { name: 'Call the bank' }));
    expect(handlers.onOpen).toHaveBeenCalledTimes(1);
  });

  it('hides the why line when asked, and shows a refused tick with Try again (FR-52-09)', async () => {
    const retry = vi.fn();
    renderPanel(item({ details: { helpers: 0, helpersAsked: 0, dreamWhy: 'A safe place.' } }), { showWhy: false, error: { message: 'Not allowed yet.', retry } });
    expect(screen.queryByTestId('next-step-why')).not.toBeInTheDocument();
    expect(screen.getByText('Not allowed yet.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(retry).toHaveBeenCalledTimes(1);
  });
});
