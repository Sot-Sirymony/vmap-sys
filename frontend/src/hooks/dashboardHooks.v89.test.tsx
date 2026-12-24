import { act, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useScrollToSection } from './useScrollToSection';
import { useSeenOnce } from './useSeenOnce';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

function Probe({ waiting }: { waiting: boolean }) {
  const { ref, seen } = useSeenOnce(waiting);
  return <div ref={ref}>{seen ? 'seen' : 'waiting'}</div>;
}

describe('useSeenOnce (V89, NFR-89-03)', () => {
  it('waits until the element comes near the screen, then stops watching', () => {
    let tell: (entries: Array<{ isIntersecting: boolean }>) => void = () => undefined;
    const disconnect = vi.fn();
    vi.stubGlobal('IntersectionObserver', class {
      constructor(callback: typeof tell) { tell = callback; }
      observe = vi.fn();
      disconnect = disconnect;
    });
    render(<Probe waiting />);
    act(() => tell([{ isIntersecting: false }]));
    expect(screen.getByText('waiting')).toBeInTheDocument();
    act(() => tell([{ isIntersecting: true }]));
    expect(screen.getByText('seen')).toBeInTheDocument();
    expect(disconnect).toHaveBeenCalled();
  });

  it('is seen at once when it need not wait, or the browser cannot tell', () => {
    vi.stubGlobal('IntersectionObserver', undefined);
    render(<Probe waiting />);
    expect(screen.getByText('seen')).toBeInTheDocument();
  });
});

function Section() {
  useScrollToSection('reminders');
  return <div><p>above</p><div id="reminders">here</div></div>;
}

describe('useScrollToSection (V89, FR-89-12)', () => {
  function stub() {
    const scroll = vi.fn();
    HTMLElement.prototype.scrollIntoView = scroll;
    const state = { grow: () => undefined as void, disconnect: vi.fn() };
    vi.stubGlobal('ResizeObserver', class {
      constructor(callback: () => void) { state.grow = callback; }
      observe = vi.fn();
      disconnect = state.disconnect;
    });
    return { scroll, state };
  }

  it('opens at the section and holds it while the page grows, until the person acts', () => {
    const { scroll, state } = stub();
    const { unmount } = render(<MemoryRouter initialEntries={['/settings/account#reminders']}><Section /></MemoryRouter>);
    expect(scroll).toHaveBeenCalledTimes(1);
    state.grow();
    expect(scroll).toHaveBeenCalledTimes(2);
    window.dispatchEvent(new Event('wheel'));
    expect(state.disconnect).toHaveBeenCalledTimes(1);
    unmount();
  });

  it('does nothing without the section in the address', () => {
    const { scroll } = stub();
    render(<MemoryRouter initialEntries={['/settings/account']}><Section /></MemoryRouter>);
    expect(scroll).not.toHaveBeenCalled();
  });
});
