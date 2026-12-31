import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Ban, CircleCheck, LayoutGrid } from 'lucide-react';
import { describe, expect, it, vi } from 'vitest';
import { SummaryStrip, type SummaryChipItem } from './SummaryStrip';

const css = readFileSync(resolve(process.cwd(), 'src/components/common/SummaryStrip.css'), 'utf8');
const total: SummaryChipItem = { key: 'total', label: 'goals', count: 5, icon: LayoutGrid };
const blocked: SummaryChipItem = { key: 'blocked', label: 'blocked', count: 2, icon: Ban, tone: 'blocked', onClick: () => undefined };

describe('SummaryStrip', () => {
  it('names a button by its label and count, with a capital and a hidden icon (FR-143-01)', () => {
    render(<SummaryStrip chips={[total, blocked]} />);
    const button = screen.getByRole('button', { name: 'Blocked 2' });
    expect(button).toHaveAttribute('aria-pressed', 'false');
    expect(button.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByRole('group', { name: 'Summary filters' })).toBeInTheDocument();
  });

  it('keeps a tag without a press as text, not a button (D-143-1)', () => {
    render(<SummaryStrip chips={[total, blocked]} />);
    expect(screen.getByText('Goals').closest('.summary-tag')?.tagName).toBe('SPAN');
    expect(screen.getAllByRole('button')).toHaveLength(1);
  });

  it('presses one filter at a time and shows every one that is on (FR-143-08)', async () => {
    const press = vi.fn();
    const other = vi.fn();
    render(<SummaryStrip chips={[
      total,
      { ...blocked, active: true, onClick: other },
      { key: 'active', label: 'active', count: 1, icon: CircleCheck, tone: 'positive', active: true, onClick: press },
    ]} />);
    await userEvent.click(screen.getByRole('button', { name: 'Active 1' }));
    expect(press).toHaveBeenCalledOnce();
    expect(other).not.toHaveBeenCalled();
    expect(screen.getAllByRole('button', { pressed: true })).toHaveLength(2);
  });

  it('hides a 0 unless it is the total or on, and hides itself with one tag (FR-143-10)', () => {
    const { rerender, container } = render(<SummaryStrip chips={[{ ...total, count: 0 }, { ...blocked, count: 0 }]} />);
    expect(container).toBeEmptyDOMElement();
    rerender(<SummaryStrip chips={[{ ...total, count: 0 }, { ...blocked, count: 0, active: true }]} />);
    expect(screen.getByRole('button', { name: 'Blocked 0' })).toBeInTheDocument();
  });

  it('gives blocked the rose of its label (DESIGN.md)', () => {
    render(<SummaryStrip chips={[total, blocked]} />);
    expect(screen.getByRole('button', { name: 'Blocked 2' })).toHaveAttribute('data-tone', 'blocked');
    expect(css).toMatch(/data-tone="blocked"\] \{[^}]*--tag-edge: var\(--level-blocked-edge\)/);
  });
});
