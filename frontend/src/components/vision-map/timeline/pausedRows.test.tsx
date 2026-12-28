import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '../../../i18n/I18nContext';
import { aDream, aGoal, aStep } from '../../../test/builders';
import { buildDreamTimeline, toDay } from '../../../utils/timeline';
import { TimelineAgenda } from '../TimelineAlternateViews';

const TODAY = toDay('2026-12-15');
const paused = aDream({ id: 1, status: 'PAUSED', targetDate: '2027-06-30' });
const goal = aGoal({ id: 10, dreamId: 1, targetDate: '2026-12-01' });
const step = aStep({ id: 20, goalId: 10, targetDate: '2026-11-01', startsAfterStepId: 19 });

describe('a paused dream on the Timeline (V112, FR-112-31)', () => {
  it('has no late rows and says Paused', async () => {
    const { rows } = buildDreamTimeline(paused, [goal], [step], [], TODAY);
    expect(rows.every((row) => row.resting && row.overdueDays === 0)).toBe(true);
    expect(rows.find((row) => row.key === 'step-20')?.startsAfterKey).toBe('step-19');

    render(<MemoryRouter><I18nProvider>
      <TimelineAgenda rows={rows} markers={[]} markerText={() => ''} today={TODAY} onOpen={vi.fn()} />
    </I18nProvider></MemoryRouter>);
    // Past work that is not late is folded away with the rest of the past.
    await userEvent.click(screen.getByRole('button', { name: /Show earlier/ }));
    expect(screen.getAllByText('Paused', { selector: '.map-marker' })).toHaveLength(2);
    expect(screen.queryByText(/day\(s\) late|days late/)).not.toBeInTheDocument();
  });
});
