import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as contactLogApi from '../../api/contactLogApi';
import * as dreamApi from '../../api/dreamApi';
import * as followUpApi from '../../api/followUpApi';
import * as followUpsDueApi from '../../api/followUpsDueApi';
import * as goalApi from '../../api/goalApi';
import * as helperApi from '../../api/helperApi';
import * as idealPartnerProfileApi from '../../api/idealPartnerProfileApi';
import * as partnerApi from '../../api/partnerApi';

import * as stepApi from '../../api/stepApi';
import * as storyApi from '../../api/storyApi';
import * as taskApi from '../../api/taskApi';
import * as visionAreaApi from '../../api/visionAreaApi';
import { answerEmptyLists, emptyPage } from '../../test/apiMocks';
import { aDream, aPartner, aVisionArea } from '../../test/builders';
import { answerRecordChanges } from '../../test/recordChanges';
import { currentLocation, renderPage } from '../../test/render';
import { InPlaceProvider } from './InPlaceProvider';
import { PlaceLink } from './PlaceLink';
import { useGo } from './useGo';

vi.mock('../../api/contactLogApi');
vi.mock('../../api/dreamApi');
vi.mock('../../api/followUpApi');
vi.mock('../../api/followUpsDueApi');
vi.mock('../../api/goalApi');
vi.mock('../../api/helperApi');
vi.mock('../../api/idealPartnerProfileApi');
vi.mock('../../api/partnerApi');
vi.mock('../../api/recordChangeApi');
vi.mock('../../api/stepApi');
vi.mock('../../api/storyApi');
vi.mock('../../api/taskApi');
vi.mock('../../api/planNamesApi', () => ({
  listTaskLinks: async () => [],
}));
vi.mock('../../api/visionAreaApi');

const mentor = aPartner({ id: 5, name: 'Dr Mentor' });

/** A page without a drawer of its own, with one of each way of opening something in place. */
function Page() {
  const go = useGo();
  return (
    <>
      <button type="button" onClick={() => go('/partners?create=partner&relatedTaskId=9')}>Add partner here</button>
      <button type="button" onClick={() => go('/dreams/1?edit=dream')}>Edit the dream</button>
      <button type="button" onClick={() => go('/partners/5?log=1')}>Log contact here</button>
      <button type="button" onClick={() => go('/partners?edit=999')}>Edit a partner that is gone</button>
      <button type="button" onClick={() => go('/vision-map')}>Go to the map</button>
      <PlaceLink to="/partners/5">Dr Mentor</PlaceLink>
    </>
  );
}

const show = () => {
  renderPage(<InPlaceProvider><Page /></InPlaceProvider>, { route: '/today', path: '*' });
  return userEvent.setup();
};

describe('what opens over the page (V121)', { timeout: 30000 }, () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    answerEmptyLists([dreamApi, followUpApi, goalApi, idealPartnerProfileApi, stepApi, taskApi, visionAreaApi]);
    answerRecordChanges();
    vi.mocked(followUpsDueApi.listFollowUpsDue).mockResolvedValue([]);
    vi.mocked(helperApi.listHelpers).mockResolvedValue(emptyPage());
    vi.mocked(partnerApi.listPartners).mockResolvedValue(emptyPage());
    vi.mocked(partnerApi.getPartner).mockResolvedValue(mentor);
    vi.mocked(partnerApi.createPartner).mockResolvedValue(mentor);
    vi.mocked(contactLogApi.listContactLogs).mockResolvedValue([]);
    vi.mocked(dreamApi.listDreams).mockResolvedValue([aDream({ id: 1, title: 'Own a home' })]);
    vi.mocked(visionAreaApi.listVisionAreas).mockResolvedValue([aVisionArea({ id: 1, name: 'Career' })]);
    vi.mocked(storyApi.getStory).mockRejectedValue(new Error('no story'));

  });

  it('shows the list page’s own form, saves it and offers to show what was added', async () => {
    const user = show();
    await user.click(screen.getByRole('button', { name: 'Add partner here' }));
    // The first opening loads the window and the page on demand, which can outlast the default second on a busy runner.
    const form = await screen.findByRole('dialog', { name: 'Add person' }, { timeout: 10000 });
    expect(currentLocation()).toBe('/today');

    await user.type(within(form).getByRole('textbox', { name: /^Name/ }), 'Dr Mentor');
    await user.click(within(form).getByRole('button', { name: 'Add person' }));
    await waitFor(() => expect(partnerApi.createPartner).toHaveBeenCalledWith('token', expect.objectContaining({ relatedTaskId: 9 }), expect.any(String)));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Add person' })).not.toBeInTheDocument());

    await user.click(await screen.findByRole('button', { name: 'Show' }));
    // The router moves on after the click, which a busy runner can show a moment later.
    await waitFor(() => expect(currentLocation()).toBe('/today?open=5&openKind=partner'));
  });

  it('opens a linked record in the shared drawer', async () => {
    const user = show();
    await user.click(screen.getByRole('link', { name: 'Dr Mentor' }));
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    expect(currentLocation()).toBe('/today?open=5&openKind=partner');
  });

  it('edits a dream over the page, with a way to its map', async () => {
    const user = show();
    await user.click(screen.getByRole('button', { name: 'Edit the dream' }));
    const form = await screen.findByRole('dialog', { name: 'Edit Dream' });
    expect(within(form).getByRole('link', { name: 'Open the map' })).toHaveAttribute('href', '/dreams/1');
    await user.click(within(form).getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(currentLocation()).toBe('/today');
  });

  it('logs a contact over the page', async () => {
    const user = show();
    await user.click(screen.getByRole('button', { name: 'Log contact here' }));
    const form = await screen.findByRole('dialog');
    await user.click(within(form).getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(currentLocation()).toBe('/today');
  });

  it('follows an address that names nothing to show', async () => {
    const user = show();
    await user.click(screen.getByRole('button', { name: 'Go to the map' }));
    expect(currentLocation()).toBe('/vision-map');
  });
});
