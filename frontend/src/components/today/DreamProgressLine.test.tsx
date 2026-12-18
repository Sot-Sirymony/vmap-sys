import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { getDashboardSummary } from '../../api/dashboardApi';
import { DreamProgressLine } from './DreamProgressLine';

vi.mock('../../api/dashboardApi', () => ({ getDashboardSummary: vi.fn() }));

const renderLine = () => render(<MemoryRouter><DreamProgressLine token="token" /></MemoryRouter>);

describe('DreamProgressLine (V71 FR-71-09)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('shows progress by area and a link to the plan', async () => {
    vi.mocked(getDashboardSummary).mockResolvedValue({ visionAreaProgress: [
      { name: 'Home', progress: 41.6 }, { name: 'Health', progress: 10 },
    ] } as never);
    renderLine();
    const line = await screen.findByTestId('dream-progress-line');
    expect(line).toHaveTextContent('Progress by area: Home 42% · Health 10%');
    expect(screen.getByRole('link', { name: 'Open my plan' })).toHaveAttribute('href', '/vision-map');
  });

  it('shows nothing when there is no area or the request fails', async () => {
    vi.mocked(getDashboardSummary).mockResolvedValueOnce({ visionAreaProgress: [] } as never);
    const { unmount } = renderLine();
    await waitFor(() => expect(getDashboardSummary).toHaveBeenCalled());
    expect(screen.queryByTestId('dream-progress-line')).not.toBeInTheDocument();
    unmount();

    vi.mocked(getDashboardSummary).mockRejectedValueOnce(new Error('offline'));
    renderLine();
    await waitFor(() => expect(getDashboardSummary).toHaveBeenCalledTimes(2));
    expect(screen.queryByTestId('dream-progress-line')).not.toBeInTheDocument();
  });
});
