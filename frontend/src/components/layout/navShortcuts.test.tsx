import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { moveNavFocus, openFocusedNavItem, toggleFocusedNavItem } from './navShortcuts';
import { BannerProvider, useBanner } from '../../context/BannerContext';
import { SystemBanner } from './SystemBanner';
import { ToastProvider, useToast } from '../../context/ToastContext';

/** BRD 41 §5.3 and §5.4 — list keys, flags and banners. */
function List({ onOpen }: { onOpen: (name: string) => void }) {
  return (
    <main>
      {['One', 'Two', 'Three'].map((name) => (
        <div key={name} data-nav-item="" tabIndex={-1} data-testid={name}>
          <button type="button" className="record-open" onClick={() => onOpen(name)}>{name}</button>
          <input type="checkbox" aria-label={`Select ${name}`} />
        </div>
      ))}
    </main>
  );
}

describe('list keys (§5.4)', () => {
  it('moves focus with j / k, opens with Enter / o and selects with x', () => {
    const onOpen = vi.fn();
    render(<List onOpen={onOpen} />);
    expect(moveNavFocus(1)).toBe(true);
    expect(screen.getByTestId('One')).toHaveFocus();
    moveNavFocus(1);
    expect(screen.getByTestId('Two')).toHaveFocus();
    moveNavFocus(-1);
    expect(screen.getByTestId('One')).toHaveFocus();
    expect(openFocusedNavItem()).toBe(true);
    expect(onOpen).toHaveBeenCalledWith('One');
    screen.getByTestId('One').focus();
    expect(toggleFocusedNavItem()).toBe(true);
    expect(screen.getByLabelText('Select One')).toBeChecked();
  });

  it('does nothing when the page has no list', () => {
    render(<main><p>Nothing</p></main>);
    expect(moveNavFocus(1)).toBe(false);
    expect(openFocusedNavItem()).toBe(false);
    expect(toggleFocusedNavItem()).toBe(false);
  });
});

function FlagButtons() {
  const { showToast } = useToast();
  return (
    <>
      <button type="button" onClick={() => showToast('Task saved')}>plain</button>
      <button type="button" onClick={() => showToast('Step archived', { action: { label: 'Undo', onClick: () => undefined } })}>undo</button>
    </>
  );
}

describe('flags (§5.3)', () => {
  it('closes a plain flag after 6 seconds and keeps a flag with an action until closed', () => {
    vi.useFakeTimers();
    try {
      render(<ToastProvider><FlagButtons /></ToastProvider>);
      act(() => screen.getByText('plain').click());
      act(() => screen.getByText('undo').click());
      expect(within(screen.getByRole('status')).getAllByRole('button', { name: 'Dismiss' })).toHaveLength(2);
      act(() => vi.advanceTimersByTime(5900));
      expect(screen.getByText('Task saved')).toBeInTheDocument();
      act(() => vi.advanceTimersByTime(200));
      expect(screen.queryByText('Task saved')).not.toBeInTheDocument();
      act(() => vi.advanceTimersByTime(60000));
      expect(screen.getByText('Step archived')).toBeInTheDocument();
      act(() => screen.getByRole('button', { name: 'Dismiss' }).click());
      expect(screen.queryByText('Step archived')).not.toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });
});

function BannerButtons() {
  const { showBanner, clearBanner } = useBanner();
  return (
    <>
      <button type="button" onClick={() => showBanner({ id: 'a', tone: 'warning', message: 'Maintenance tonight' })}>first</button>
      <button type="button" onClick={() => showBanner({ id: 'b', tone: 'error', message: 'AI budget used up' })}>second</button>
      <button type="button" onClick={() => clearBanner('b')}>clear</button>
    </>
  );
}

describe('banners (§5.3)', () => {
  it('shows one banner at a time, the newest, and can be dismissed', async () => {
    const user = userEvent.setup();
    render(<BannerProvider><SystemBanner /><BannerButtons /></BannerProvider>);
    await user.click(screen.getByText('first'));
    expect(screen.getByRole('status')).toHaveTextContent('Maintenance tonight');
    await user.click(screen.getByText('second'));
    expect(screen.getByRole('alert')).toHaveTextContent('AI budget used up');
    expect(screen.queryByText('Maintenance tonight')).not.toBeInTheDocument();
    await user.click(screen.getByText('clear'));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    await user.click(screen.getByText('first'));
    await user.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(screen.queryByText('Maintenance tonight')).not.toBeInTheDocument();
  });
});
