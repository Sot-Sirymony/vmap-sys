import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GlobalShortcuts } from '../components/layout/GlobalShortcuts';
import { CommandPaletteProvider } from '../components/layout/command-palette-context';
import { Modal } from '../components/common/Modal';
import { setSingleKeys } from '../utils/singleKeys';
import { ToastProvider, useToast } from './ToastContext';

// Only its keys are tried here; the search window itself needs a signed-in person.
vi.mock('../components/common/CommandPalette', () => ({ CommandPalette: () => null }));

/** V116 (WP1): one place for messages, which no window hides, and Undo with one key. */
const undone = vi.fn<(name: string) => void>();

function Page({ windowOpen = false }: Readonly<{ windowOpen?: boolean }>) {
  const { showToast } = useToast();
  const archive = (name: string) => showToast(`${name} archived`, { duration: 8000, action: { label: 'Undo', onClick: () => undone(name) } });
  const buttons = (
    <>
      <button type="button" onClick={() => archive('First')}>first</button>
      <button type="button" onClick={() => archive('Second')}>second</button>
      <button type="button" onClick={() => showToast('Not saved', { kind: 'error' })}>fail</button>
      <input aria-label="Name" />
    </>
  );
  return windowOpen ? <Modal title="A task" onClose={vi.fn()}>{buttons}</Modal> : <main>{buttons}</main>;
}

const show = (windowOpen = false) => render(
  <MemoryRouter><CommandPaletteProvider><ToastProvider><GlobalShortcuts /><Page windowOpen={windowOpen} /></ToastProvider></CommandPaletteProvider></MemoryRouter>,
);
const places = () => [...document.querySelectorAll('.toast-place')];

describe('messages (FR-116-01, FR-116-02)', () => {
  beforeEach(() => undone.mockClear());
  afterEach(() => act(() => setSingleKeys(true)));

  it('are added to places that were there before, calm ones apart from errors', async () => {
    show();
    const [calm, urgent] = places();
    expect(calm).toHaveAttribute('aria-live', 'polite');
    expect(urgent).toHaveAttribute('aria-live', 'assertive');
    await userEvent.click(screen.getByText('first'));
    await userEvent.click(screen.getByText('fail'));
    expect(places()).toEqual([calm, urgent]);
    expect(calm).toHaveTextContent('First archivedPress u to undo.Undo');
    expect(urgent).toHaveTextContent('Not saved');
    expect(screen.getByRole('alert')).toBe(urgent);
  });

  it('are not hidden by an open window, and u undoes there too (AC-116-01)', async () => {
    show(true);
    await userEvent.click(screen.getByText('first'));
    const stack = document.querySelector('.toast-stack') as HTMLElement;
    stack.setAttribute('aria-hidden', 'true');
    await vi.waitFor(() => expect(stack).not.toHaveAttribute('aria-hidden'));
    await userEvent.keyboard('u');
    expect(undone).toHaveBeenCalledWith('First');
    expect(screen.getByRole('dialog', { name: 'A task' })).toBeInTheDocument();
  });

  it('u undoes the newest one only, and is a letter in a field or an open menu (FR-116-03, FR-116-04)', async () => {
    show();
    await userEvent.click(screen.getByText('first'));
    await userEvent.click(screen.getByText('second'));
    await userEvent.type(screen.getByLabelText('Name'), 'u');
    expect(undone).not.toHaveBeenCalled();
    screen.getByText('first').focus();
    const menu = document.body.appendChild(document.createElement('div'));
    menu.setAttribute('role', 'menu');
    await userEvent.keyboard('u');
    expect(undone).not.toHaveBeenCalled();
    // Closed, and still fading out.
    menu.setAttribute('aria-hidden', 'true');
    await userEvent.keyboard('u');
    expect(undone.mock.calls).toEqual([['Second']]);
    menu.remove();
  });

  it('u does nothing, and is not offered, while single letters are off (FR-116-27)', async () => {
    act(() => setSingleKeys(false));
    show();
    await userEvent.click(screen.getByText('first'));
    expect(screen.queryByText('Press u to undo.')).not.toBeInTheDocument();
    await userEvent.keyboard('u');
    expect(undone).not.toHaveBeenCalled();
  });

  it('stay while the pointer or the focus is on them (FR-116-05)', () => {
    vi.useFakeTimers();
    try {
      show();
      act(() => screen.getByText('first').click());
      const flag = screen.getByText('First archived').closest('.toast') as HTMLElement;
      act(() => vi.advanceTimersByTime(7000));
      fireEvent.mouseEnter(flag);
      act(() => vi.advanceTimersByTime(60_000));
      expect(screen.getByText('First archived')).toBeInTheDocument();
      fireEvent.mouseLeave(flag);
      const undo = screen.getByRole('button', { name: 'Undo' });
      act(() => undo.focus());
      act(() => vi.advanceTimersByTime(60_000));
      expect(screen.getByText('First archived')).toBeInTheDocument();
      act(() => undo.blur());
      act(() => vi.advanceTimersByTime(60_000));
      expect(screen.queryByText('First archived')).not.toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });
});
