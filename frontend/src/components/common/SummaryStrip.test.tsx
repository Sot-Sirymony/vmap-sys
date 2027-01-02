import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { SummaryStrip, type SummaryChipItem } from './SummaryStrip';
import { SUMMARY_ICONS } from './summaryIcons';

const total: SummaryChipItem = { key: 'total', label: 'Goals', count: 5, icon: SUMMARY_ICONS.visionAreas };
const blocked = (more: Partial<SummaryChipItem> = {}): SummaryChipItem => (
  { key: 'blocked', label: 'Blocked', count: 2, icon: SUMMARY_ICONS.blocked, tone: 'blocked', onClick: () => undefined, ...more });
const open = (more: Partial<SummaryChipItem> = {}): SummaryChipItem => (
  { key: 'open', label: 'Open', count: 1, icon: SUMMARY_ICONS.open, tone: 'warning', onClick: () => undefined, ...more });
const strip = () => screen.getByRole('group', { name: 'Quick filters' });

describe('the filter buttons above a list (V143)', () => {
  it('show an icon, the label and the count in its own badge, in the order given', () => {
    render(<SummaryStrip chips={[total, blocked(), open()]} />);
    expect([...strip().children].map((tag) => tag.textContent)).toEqual(['Goals 5', 'Blocked 2', 'Open 1']);
    for (const tag of strip().children) {
      expect(tag.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
      expect(tag.querySelector('svg')).toHaveAttribute('width', '17');
    }
    expect(within(strip()).getByText('2')).toHaveClass('summary-tag__count');
  });

  it('name the blocked count in rose, not in the amber of a warning', () => {
    render(<SummaryStrip chips={[total, blocked(), open()]} />);
    expect(screen.getByRole('button', { name: 'Blocked 2' })).toHaveClass('summary-tag--rose');
    expect(screen.getByRole('button', { name: 'Open 1' })).toHaveClass('summary-tag--amber');
  });

  it('say which filters are on, and more than one can be', async () => {
    const press = vi.fn();
    render(<SummaryStrip chips={[total, blocked({ active: true }), open({ active: true, onClick: press })]} />);
    expect(screen.getAllByRole('button', { pressed: true })).toHaveLength(2);
    await userEvent.click(screen.getByRole('button', { name: 'Open 1' }));
    expect(press).toHaveBeenCalledTimes(1);
  });

  it('are reached and pressed with the keyboard, and the total is passed over', async () => {
    const press = vi.fn();
    render(<SummaryStrip chips={[total, blocked({ onClick: press })]} />);
    expect(screen.queryByRole('button', { name: 'Goals 5' })).not.toBeInTheDocument();
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'Blocked 2', pressed: false })).toHaveFocus();
    await userEvent.keyboard('{Enter} ');
    expect(press).toHaveBeenCalledTimes(2);
  });

  it('leave out a count of 0 unless its filter is on, and show nothing beside the total alone', () => {
    const { rerender, container } = render(<SummaryStrip chips={[total, blocked({ count: 0 }), open()]} />);
    expect(screen.queryByRole('button', { name: /Blocked/ })).not.toBeInTheDocument();
    rerender(<SummaryStrip chips={[total, blocked({ count: 0, active: true })]} />);
    expect(screen.getByRole('button', { name: 'Blocked 0', pressed: true })).toBeInTheDocument();
    rerender(<SummaryStrip chips={[total, blocked({ count: 0 })]} />);
    expect(container).toBeEmptyDOMElement();
  });
});
