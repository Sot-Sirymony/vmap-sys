import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as dreamApi from '../api/dreamApi';
import * as goalApi from '../api/goalApi';
import * as visionAreaApi from '../api/visionAreaApi';
import { mockArchiveApi } from '../test/archive';
import { answerEmptyLists } from '../test/apiMocks';
import { aDream, aVisionArea } from '../test/builders';
import { renderPage } from '../test/render';
import { VisionAreasPage } from './VisionAreasPage';

vi.mock('../api/archiveApi');
vi.mock('../api/dreamApi');
vi.mock('../api/goalApi');
vi.mock('../api/visionAreaApi');

async function show(view?: 'board') {
  if (view) localStorage.setItem('vms-view-vision-areas', JSON.stringify(view));
  renderPage(<VisionAreasPage />);
  await screen.findByText('Career');
}

describe('Vision Areas board and list (BRD V145)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockArchiveApi();
    localStorage.clear();
    answerEmptyLists([dreamApi, goalApi, visionAreaApi]);
    vi.mocked(visionAreaApi.listVisionAreas).mockResolvedValue([aVisionArea({ id: 1, code: 'VA-001', name: 'Career' })]);
    vi.mocked(dreamApi.listDreams).mockResolvedValue([aDream({ id: 1, visionAreaId: 1 })]);
  });

  it('draws a card with its dreams and View, and has no quick create (FR-145-09, AC-145-03)', async () => {
    await show('board');
    const card = screen.getByRole('article');
    expect(await within(card).findByText('1 dream')).toBeInTheDocument();
    expect(within(card).getByText('VA-001')).toBeInTheDocument();
    expect(within(card).getByRole('button', { name: 'View vision area' })).toBeInTheDocument();
    expect(within(card).getByRole('combobox', { name: 'Move to status' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Create vision area in / })).not.toBeInTheDocument();
  });

  it('has View on each row and a remembered density (FR-145-20, FR-145-24)', async () => {
    await show();
    expect(screen.getByRole('button', { name: 'View vision area' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Columns' }));
    await userEvent.click(screen.getByRole('menuitemradio', { name: 'Compact' }));
    expect(localStorage.getItem('vms-density-vision-areas')).toBe('"compact"');
    expect(document.querySelector('.planning-list-card')).toHaveClass('planning-list-card--compact');
  });
});
