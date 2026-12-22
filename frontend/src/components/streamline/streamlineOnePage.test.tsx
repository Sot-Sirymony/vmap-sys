import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderPage } from '../../test/render';
import type { StreamlineGround, StreamlineReview } from '../../types/streamline';
import { onePageText, StreamlineOnePage, StreamlineRealLimits } from './StreamlineOnePage';

function ground(overrides: Partial<StreamlineGround> = {}): StreamlineGround {
  return {
    state: 'DONE', reason: null, realGoal: 'Own a home by June', usualCost: 600, costUnit: 'MONEY',
    beliefs: [
      { id: 1, text: 'The bank needs three meetings', basis: 'INHERITED', limit: false, limitSource: null, ownerName: null, ownerUnnamed: false, itemId: 2, itemCode: 'T-005' },
      { id: 2, text: 'A deposit must be 10%', basis: 'CHECKED', limit: true, limitSource: 'LAW_OR_SAFETY', ownerName: null, ownerUnnamed: false, itemId: null, itemCode: null },
      { id: 3, text: 'The agent decides the date', basis: 'NOT_SURE', limit: true, limitSource: 'PERSON', ownerName: 'Vanna', ownerUnnamed: false, itemId: null, itemCode: null },
    ],
    parts: [{ id: 1, name: 'Fees', cost: 30 }, { id: 2, name: 'Survey', cost: 20 }, { id: 3, name: 'Legal', cost: 30 }],
    options: [{ id: 4, text: 'Ask for a smaller deposit', nobodyUses: true, testTaskId: 70, testStepId: null, testCode: 'T-070', testStatus: 'IN_PROGRESS', testDueDate: '2026-12-28' }],
    partsTotal: 80, gap: 520, sharePercent: 13, missing: [], ...overrides,
  };
}

function review(value: StreamlineGround | null = ground()): StreamlineReview {
  return {
    id: 9, code: 'SR-001', anchorType: 'STEP', goalId: 3, stepId: 5, anchorCode: 'S-001', anchorTitle: 'Get a mortgage', status: 'COMPLETED',
    currentStage: 5, stages: [], ground: value,
    items: [{ id: 2, code: 'T-005', verdict: 'NOT_SURE', simplified: true, speedLevers: [] }],
    summary: { deleted: 1, merged: 0, kept: 2, repeating: 0, reminders: 1, delegated: 0 },
  } as unknown as StreamlineReview;
}

describe('On one page (FR-82-22)', () => {
  it('shows the real goal, beliefs in words, the gap, the tests and the five stages', () => {
    renderPage(<StreamlineOnePage review={review()} />);
    const page = screen.getByTestId('one-page');
    expect(page).toHaveTextContent('The real goal: Own a home by June');
    expect(page).toHaveTextContent('The bank needs three meetings · Inherited');
    expect(screen.getByText('The bank needs three meetings')).toHaveStyle({ textDecoration: 'line-through' });
    expect(page).toHaveTextContent('Limit: A person (Vanna)');
    expect(page).toHaveTextContent('The parts come to 80 of a usual 600: 13%.');
    expect(page).toHaveTextContent('Ask for a smaller deposit · Test T-070: In progress');
    expect(page).toHaveTextContent('Delete: 1 deleted · 0 combined · 2 kept');
  });

  it('copies the same page as text', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    renderPage(<StreamlineOnePage review={review()} />);
    await user.click(screen.getByRole('button', { name: 'Copy as text' }));
    expect(writeText).toHaveBeenCalledWith(onePageText(review()));
    expect(onePageText(review())).toContain('- The bank needs three meetings (Inherited)');
    expect(screen.getByRole('button', { name: 'Print' })).toBeInTheDocument();
  });

  it('is left out for a review before V82, or a skipped stage with nothing in it', () => {
    const { unmount } = renderPage(<StreamlineOnePage review={review(null)} />);
    expect(screen.queryByTestId('one-page')).not.toBeInTheDocument();
    unmount();
    renderPage(<StreamlineOnePage review={review(ground({ state: 'NOT_NEEDED', realGoal: null, beliefs: [], options: [] }))} />);
    expect(screen.queryByTestId('one-page')).not.toBeInTheDocument();
  });
});

describe('Your real limits (FR-82-21)', () => {
  it('lists only checked limits, folded', async () => {
    const user = userEvent.setup();
    renderPage(<StreamlineRealLimits review={review()} />);
    const toggle = screen.getByRole('button', { name: 'Your real limits (1)' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await user.click(toggle);
    expect(screen.getByText('A deposit must be 10% · Law or safety')).toBeVisible();
    expect(screen.queryByText(/The agent decides the date/)).not.toBeInTheDocument();
  });
});
