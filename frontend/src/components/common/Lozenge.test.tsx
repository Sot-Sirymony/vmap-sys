import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { setCurrentLanguage } from '../../i18n/translate';
import { RecordCode } from './RecordCode';
import { StatusBadge } from './StatusBadge';

/**
 * BRD V122 — StatusBadge in Tracker draws the shared chip, and RecordCode
 * wraps every code in the shared class whose font is a style token (D-41-7).
 */
const settings = { interfaceStyle: 'tracker', highContrast: false };

vi.mock('../../context/ThemeModeContext', () => ({
  useThemeSettings: () => ({ settings, resolvedMode: 'light' }),
}));

describe('StatusBadge in Tracker (V122, was D-41-6)', () => {
  afterEach(() => {
    setCurrentLanguage('en');
    settings.highContrast = false;
  });

  it('draws the same chip as every other style, with its icon and status word', () => {
    render(<><StatusBadge status="BLOCKED" /><StatusBadge status="COMPLETED" /></>);
    const blocked = screen.getByText('Blocked');
    expect(blocked).toHaveClass('state-chip');
    expect(blocked).not.toHaveClass('lozenge');
    expect(blocked.querySelector('svg')).not.toBeNull();
    expect(blocked.style.backgroundColor).toBe('var(--st-blocked-bg)');
    expect(screen.getByText('Completed').style.color).toBe('var(--st-done-fg)');
  });

  it('reads a status this build does not know as no state', () => {
    render(<StatusBadge status="NOT_A_REAL_STATUS" />);
    expect(screen.getByText('Not a real status')).toHaveAttribute('data-status-family', 'idle');
  });

  it('keeps Khmer in its own case', () => {
    setCurrentLanguage('km');
    render(<StatusBadge status="IN_PROGRESS" />);
    expect(screen.getByText('កំពុងធ្វើ')).toHaveClass('state-chip');
  });
});

describe('RecordCode (D-41-7)', () => {
  it('wraps the code in the record-code class and keeps the text', () => {
    render(<RecordCode code="T-014" />);
    expect(screen.getByText('T-014')).toHaveClass('record-code');
    expect(screen.getByText('T-014')).toHaveAttribute('translate', 'no');
  });

  it('renders nothing for an empty code', () => {
    const { container } = render(<RecordCode code="" />);
    expect(container).toBeEmptyDOMElement();
  });
});
