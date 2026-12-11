import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const loaded: string[] = [];
vi.mock('../../fonts', () => ({ loadFont: (id: string) => { loaded.push(id); return Promise.resolve(); } }));

const { FontPicker } = await import('./FontPicker');

/** BRD 43 (D-43-5, FC-FR-02 to FC-FR-04) — the 100-font picker. */
describe('FontPicker', () => {
  let observed: Element[] = [];
  let trigger: ((target: Element) => void) | null = null;

  beforeEach(() => {
    loaded.length = 0;
    observed = [];
    // Only cards the test "scrolls into view" load their face.
    vi.stubGlobal('IntersectionObserver', class {
      private callback: IntersectionObserverCallback;
      constructor(callback: IntersectionObserverCallback) {
        this.callback = callback;
        trigger = (target) => this.callback([{ isIntersecting: true, target } as IntersectionObserverEntry], this as unknown as IntersectionObserver);
      }
      observe(element: Element) { observed.push(element); }
      disconnect() {}
      unobserve() {}
      takeRecords() { return []; }
      root = null;
      rootMargin = '';
      thresholds = [];
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('lists System default plus 100 fonts, the selected one first, and loads no face until it is in view', () => {
    render(<FontPicker value="lora" onChange={vi.fn()} />);
    expect(within(screen.getByRole('list', { name: 'Fonts' })).getAllByRole('button')).toHaveLength(12);
    fireEvent.click(screen.getByRole('button', { name: 'Show all 101 fonts' }));
    const list = screen.getByRole('list', { name: 'Fonts' });
    const cards = within(list).getAllByRole('button');
    expect(cards).toHaveLength(101);
    expect(cards[0]).toHaveAttribute('data-font-id', 'lora');
    expect(cards[0]).toHaveAttribute('aria-pressed', 'true');
    expect(loaded).toEqual([]);
    trigger?.(observed[observed.length - 1]);
    expect(loaded.length).toBe(1);
  });

  it('searches by name and filters by category', async () => {
    const user = userEvent.setup();
    render(<FontPicker value="system" onChange={vi.fn()} />);
    await user.type(screen.getByRole('searchbox', { name: 'Search fonts' }), 'gar');
    const names = within(screen.getByRole('list', { name: 'Fonts' })).getAllByRole('button').map((card) => card.getAttribute('data-font-id'));
    expect(names).toEqual(expect.arrayContaining(['ebGaramond', 'cormorantGaramond']));
    expect(names).toHaveLength(2);

    await user.clear(screen.getByRole('searchbox', { name: 'Search fonts' }));
    await user.click(screen.getByRole('button', { name: 'Monospace (10)' }));
    expect(within(screen.getByRole('list', { name: 'Fonts' })).getAllByRole('button')).toHaveLength(10);
    expect(screen.queryByTestId('heading-only-note')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Handwriting (10)' }));
    expect(screen.getByTestId('heading-only-note')).toBeInTheDocument();
  });

  it('chooses a font on click and says when nothing matches', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<FontPicker value="system" onChange={onChange} />);
    await user.type(screen.getByRole('searchbox', { name: 'Search fonts' }), 'paci');
    await user.click(screen.getByRole('button', { name: /^Pacifico/ }));
    expect(onChange).toHaveBeenCalledWith('pacifico');
    await user.clear(screen.getByRole('searchbox', { name: 'Search fonts' }));
    await user.type(screen.getByRole('searchbox', { name: 'Search fonts' }), 'zzzz');
    expect(screen.getByText('No font matches "zzzz".')).toBeInTheDocument();
  });

  it('moves between cards with the arrow keys', async () => {
    const user = userEvent.setup();
    render(<FontPicker value="system" onChange={vi.fn()} />);
    const cards = within(screen.getByRole('list', { name: 'Fonts' })).getAllByRole('button');
    cards[0].focus();
    await user.keyboard('{ArrowDown}');
    expect(cards[1]).toHaveFocus();
    await user.keyboard('{ArrowUp}');
    expect(cards[0]).toHaveFocus();
  });
});
