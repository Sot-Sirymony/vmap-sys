import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { renderPage } from '../../test/render';
import type { FollowUp } from '../../types/vision';
import { FollowUpHistoryButton, followUpsBySource } from './FollowUpHistory';

/** BRD 44 (FR-05) — every action a source has had. */
const row = (id: number, title: string, open: boolean, extra: Partial<FollowUp> = {}): FollowUp => ({
  id, sourceType: 'OBSTACLE', sourceId: 4, parentId: null, sourceLabel: 'No data', sourceArchived: false, kind: 'TASK',
  recordId: id + 10, recordCode: null, title, status: open ? 'IN_PROGRESS' : 'COMPLETED', date: '2026-12-20',
  recordArchived: false, open, createdAt: '2026-12-01T00:00:00Z', ...extra,
});

describe('FollowUpHistoryButton', () => {
  it('lists every action, newest first as given, with its status and a link', async () => {
    renderPage(<FollowUpHistoryButton followUps={[row(2, 'Second try', true), row(1, 'First try', false)]} sourceName="No data" />);
    await userEvent.click(screen.getByRole('button', { name: 'Actions for No data: 2 in all, 1 open' }));
    const dialog = screen.getByRole('dialog', { name: 'Actions for No data' });
    const links = within(dialog).getAllByRole('link');
    expect(links.map((link) => link.textContent)).toEqual(['Second try', 'First try']);
    expect(links[0]).toHaveAttribute('href', '/tasks/12');
  });

  it('shows nothing for a source with no actions, and groups rows by source', () => {
    const { container } = renderPage(<FollowUpHistoryButton followUps={[]} sourceName="x" />);
    expect(container.querySelector('button')).toBeNull();
    const grouped = followUpsBySource([row(1, 'a', true), row(2, 'b', true, { sourceType: 'OBSTACLE_HELPER', sourceId: 7, parentId: 4 })]);
    expect([...grouped.keys()]).toEqual(['OBSTACLE:4', 'OBSTACLE_HELPER:7:4']);
  });
});
