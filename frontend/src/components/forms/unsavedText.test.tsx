import { act, fireEvent, renderHook, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { listDreams, updateDream } from '../../api/dreamApi';
import { renderPage } from '../../test/render';
import type { Dream, VisionArea } from '../../types/vision';
import { useMessageForm } from '../communication/useMessageForm';
import { EditDreamDialog } from '../growth/EditDreamDialog';
import { useObstacleForm } from '../obstacles/useObstacleForm';
import { usePartnerForm } from '../partners/usePartnerForm';
import { DreamEditDialog } from '../vision-map/DreamEditDialog';
import { DreamWizard } from './DreamWizard';
import { HelperForm } from './HelperForm';
import { VisionAreaWizard } from './VisionAreaWizard';

vi.mock('../../api/dreamApi', () => ({ createDream: vi.fn(), listDreams: vi.fn(), updateDream: vi.fn() }));

const dream = {
  id: 4, code: 'D-004', visionAreaId: 1, title: 'Own a home', description: '', whyImportant: 'Family', successDefinition: 'Keys in hand',
  dreamType: 'LONG_TERM', priority: 'HIGH', status: 'IDEA', moonshot: false, scheduleMode: 'BOTTOM_UP', targetDate: '2030-01-01', archived: false,
} as unknown as Dream;
const area = { id: 1, name: 'Career' } as VisionArea;
const nothing = () => undefined;
const nothingLater = async () => undefined;

type Case = { name: string; field: RegExp; saved: string; form: () => ReactElement };

const FORMS: Case[] = [
  { name: 'the dream guide', field: /What exactly|dream/i, saved: '', form: () => <DreamWizard token="token" visionAreas={[area]} onClose={nothing} onSkip={nothing} onCreated={nothing} /> },
  { name: 'the vision area guide', field: /name|area/i, saved: '', form: () => <VisionAreaWizard token="token" onClose={nothing} onSkip={nothing} onCreated={nothing} /> },
  { name: 'a new resource', field: /^Name/, saved: '', form: () => <HelperForm helper={null} category="MONEY" partners={[]} onSave={nothingLater} onCancel={nothing} /> },
  { name: 'a dream on the Vision Map', field: /^Title/, saved: 'Own a home', form: () => <DreamEditDialog token="token" dream={dream} onClose={nothing} onSaved={nothing} /> },
  { name: 'the vision of a dream', field: /title|dream/i, saved: 'Own a home', form: () => <EditDreamDialog token="token" dreamId={4} onClose={nothing} onSaved={nothingLater} /> },
];

describe('unsaved text outside the list pages (V98 FR-98-13 to FR-98-16)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
    vi.mocked(listDreams).mockResolvedValue([dream]);
  });

  const field = async (name: RegExp) => (await screen.findAllByRole('textbox', { name }))[0];

  it.each(FORMS)('$name opens as saved, and restores or discards what was typed', async ({ field: name, saved, form }) => {
    const first = renderPage(form());
    expect(screen.queryByRole('button', { name: 'Restore what you typed' })).not.toBeInTheDocument();
    fireEvent.change(await field(name), { target: { value: 'Typed but not saved' } });
    first.unmount();

    const second = renderPage(form());
    expect(await field(name)).toHaveValue(saved);
    await userEvent.click(await screen.findByRole('button', { name: 'Restore what you typed' }));
    expect(await field(name)).toHaveValue('Typed but not saved');
    second.unmount();

    const third = renderPage(form());
    await userEvent.click(await screen.findByRole('button', { name: 'Discard' }));
    expect(await field(name)).toHaveValue(saved);
    third.unmount();

    renderPage(form());
    expect(await field(name)).toHaveValue(saved);
    expect(screen.queryByRole('button', { name: 'Restore what you typed' })).not.toBeInTheDocument();
  });

  it('forgets the text of a dream once it is saved, and keeps it when the save fails', async () => {
    const onClose = vi.fn();
    const form = () => <DreamEditDialog token="token" dream={dream} onClose={onClose} onSaved={nothing} />;
    vi.mocked(updateDream).mockRejectedValueOnce(new Error('No connection'));
    const first = renderPage(form());
    const dialog = () => screen.getByRole('dialog');
    fireEvent.change(await field(/^Title/), { target: { value: 'Own a house' } });
    await userEvent.click(within(dialog()).getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByText('No connection')).toBeInTheDocument();
    first.unmount();

    vi.mocked(updateDream).mockResolvedValue(dream);
    const second = renderPage(form());
    await userEvent.click(screen.getByRole('button', { name: 'Restore what you typed' }));
    await userEvent.click(within(dialog()).getByRole('button', { name: 'Save changes' }));
    await vi.waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(vi.mocked(updateDream).mock.lastCall?.[2]).toMatchObject({ title: 'Own a house', whyImportant: 'Family' });
    second.unmount();

    renderPage(form());
    expect(screen.queryByRole('button', { name: 'Restore what you typed' })).not.toBeInTheDocument();
  });
});

describe('what the forms of Obstacles, People and Requests keep (V98 FR-98-13)', () => {
  it('a message: its fields, status and tone', () => {
    const { result: typed } = renderHook(() => useMessageForm([]));
    act(() => {
      typed.current.set('subject')('Two talks');
      typed.current.setStatus('SENT');
    });
    const { result: next } = renderHook(() => useMessageForm([]));
    act(() => next.current.restoreKept(typed.current.kept));
    expect(next.current.kept).toEqual(typed.current.kept);
    expect(next.current.toRequest()).toMatchObject({ subject: 'Two talks', status: 'SENT' });
  });

  it('an obstacle: everything but the private note, which stays as it was', () => {
    const { result: typed } = renderHook(() => useObstacleForm());
    act(() => {
      typed.current.set('title')('No time');
      typed.current.set('conflictPrivateNote')('Only for me');
      typed.current.setSeverity('CRITICAL');
    });
    expect(JSON.stringify(typed.current.kept)).not.toContain('Only for me');
    const { result: next } = renderHook(() => useObstacleForm());
    act(() => next.current.restoreKept(typed.current.kept));
    expect(next.current.text).toMatchObject({ title: 'No time', conflictPrivateNote: '' });
    expect(next.current.severity).toBe('CRITICAL');
  });

  it('a person: the fields and the choices', () => {
    const { result: typed } = renderHook(() => usePartnerForm());
    act(() => {
      typed.current.set('name')('Dr Lina');
      typed.current.setSupportType('EXPERT');
    });
    const { result: next } = renderHook(() => usePartnerForm());
    act(() => next.current.restoreKept(typed.current.kept));
    expect(next.current.kept).toEqual(typed.current.kept);
    expect(next.current.values.name).toBe('Dr Lina');
    expect(next.current.supportType).toBe('EXPERT');
  });
});
