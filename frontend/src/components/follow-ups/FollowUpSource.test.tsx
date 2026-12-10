import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderPage } from '../../test/render';
import type { FollowUp } from '../../types/vision';
import { actionIsOpen, followUpDateAhead } from '../obstacles/HelperAction';
import { nudgeObstacleAfterComplete } from '../../utils/followUpNudge';
import { FollowUpSourceIcon, FollowUpSourceLink, sourcePath, sourceSentence } from './FollowUpSource';

/** BRD 42 — follow-up sources, the open-action rule and the Resolve suggestion. */
const fromMessage: FollowUp = {
  id: 1, sourceType: 'MESSAGE', sourceId: 8, parentId: null, sourceLabel: 'Ask Dr Lim for the dataset', sourceArchived: false,
  kind: 'TASK', recordId: 12, recordCode: 'T-012', title: 'Follow up with Dr Lim', status: 'NOT_STARTED', date: '2027-01-10',
  recordArchived: false, open: true, createdAt: '2026-12-10T08:00:00Z',
};

describe('follow-up sources (D-42-7)', () => {
  it('says where a follow-up came from and links to it', () => {
    expect(sourceSentence(fromMessage)).toBe('From message: Ask Dr Lim for the dataset');
    expect(sourceSentence({ ...fromMessage, sourceArchived: true })).toBe('From message: Ask Dr Lim for the dataset (archived)');
    expect(sourcePath({ ...fromMessage, sourceType: 'OBSTACLE', sourceId: 4 })).toBe('/obstacles?edit=4');
    expect(sourcePath({ ...fromMessage, sourceType: 'OBSTACLE_HELPER', sourceId: 5, parentId: 4 })).toBe('/obstacles?edit=4');
    expect(sourcePath({ ...fromMessage, sourceType: 'PARTNER', sourceId: 9 })).toBe('/partners/9');
    expect(sourcePath(fromMessage)).toBe('/communication');
  });

  it('renders the icon with the sentence as its name, and the Created from line', () => {
    renderPage(<><FollowUpSourceIcon followUp={fromMessage} /><FollowUpSourceLink followUp={{ ...fromMessage, sourceType: 'PARTNER', sourceLabel: 'Dr Sok' }} /></>);
    expect(screen.getByRole('link', { name: 'From message: Ask Dr Lim for the dataset' })).toHaveAttribute('href', '/communication');
    expect(screen.getByText('Partner:')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Dr Sok' })).toBeInTheDocument();
  });
});

describe('one open action at a time (D-42-3)', () => {
  const action = { kind: 'TASK' as const, id: 1, title: 'x', status: 'IN_PROGRESS' as const, progressPercent: 0, archived: false, stepId: 1, goalId: 1, dreamId: 1 };
  it('counts only a live, unfinished action as open', () => {
    expect(actionIsOpen(null)).toBe(false);
    expect(actionIsOpen(action)).toBe(true);
    expect(actionIsOpen({ ...action, status: 'COMPLETED' })).toBe(false);
    expect(actionIsOpen({ ...action, archived: true })).toBe(false);
  });

  it('uses a follow-up date only when it is still ahead (D-42-6)', () => {
    expect(followUpDateAhead('2099-01-01')).toBe('2099-01-01');
    expect(followUpDateAhead('2000-01-01')).toBeUndefined();
    expect(followUpDateAhead(null)).toBeUndefined();
  });
});

describe('Resolve suggestion (D-42-4)', () => {
  it('asks about the obstacle after its action is done, and opens it on request', () => {
    const showToast = vi.fn();
    const open = vi.fn();
    nudgeObstacleAfterComplete({ ...fromMessage, sourceType: 'OBSTACLE', sourceId: 4, sourceLabel: 'No data access' }, showToast, open);
    expect(showToast).toHaveBeenCalledWith('Done. Is the obstacle "No data access" resolved?', expect.objectContaining({ action: expect.any(Object) }));
    showToast.mock.calls[0][1].action.onClick();
    expect(open).toHaveBeenCalledWith('/obstacles?edit=4');
  });

  it('stays quiet for other sources and archived obstacles', () => {
    const showToast = vi.fn();
    nudgeObstacleAfterComplete(fromMessage, showToast, vi.fn());
    nudgeObstacleAfterComplete({ ...fromMessage, sourceType: 'OBSTACLE', sourceArchived: true }, showToast, vi.fn());
    nudgeObstacleAfterComplete(undefined, showToast, vi.fn());
    expect(showToast).not.toHaveBeenCalled();
  });
});
