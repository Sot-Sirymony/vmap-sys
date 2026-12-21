import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { setCurrentLanguage } from '../../i18n/translate';
import { RecordCode } from './RecordCode';
import { StatusBadge } from './StatusBadge';

/**
 * BRD 41 — StatusBadge in Tracker draws a lozenge (D-41-6), and RecordCode
 * wraps every code in the shared class whose font is a style token (D-41-7).
 */
const settings = { interfaceStyle: 'tracker', highContrast: false };

vi.mock('../../context/ThemeModeContext', () => ({
  useThemeSettings: () => ({ settings, resolvedMode: 'light' }),
}));

describe('StatusBadge in Tracker (D-41-6)', () => {
  afterEach(() => {
    setCurrentLanguage('en');
    settings.interfaceStyle = 'tracker';
    settings.highContrast = false;
  });

  it('renders a lozenge in the colour of the status family, with the status word', () => {
    render(<><StatusBadge status="BLOCKED" /><StatusBadge status="COMPLETED" /><StatusBadge status="IN_PROGRESS" /></>);
    expect(screen.getByText('BLOCKED')).toHaveClass('lozenge', 'lozenge-yellow', 'lozenge-upper');
    expect(screen.getByText('COMPLETED')).toHaveClass('lozenge-green');
    expect(screen.getByText('IN PROGRESS')).toHaveClass('lozenge-blue');
    expect(screen.getByText('BLOCKED')).toHaveAttribute('title', 'BLOCKED');
  });

  it('uses the bold fill only when asked', () => {
    render(<StatusBadge status="WAITING" bold />);
    const lozenge = screen.getByText('WAITING');
    expect(lozenge).toHaveClass('lozenge-yellow', 'lozenge-bold');
    expect(lozenge.style.backgroundColor).toBe('var(--lz-yellow-bold-bg)');
  });

  it('falls back to grey for a status this build does not know', () => {
    render(<StatusBadge status="NOT_A_REAL_STATUS" />);
    expect(screen.getByText('NOT A REAL STATUS')).toHaveClass('lozenge-grey');
  });

  it('keeps Khmer in its own case', () => {
    setCurrentLanguage('km');
    render(<StatusBadge status="IN_PROGRESS" />);
    expect(screen.getByText('កំពុងធ្វើ')).not.toHaveClass('lozenge-upper');
  });

  it('shows an edge and stronger text under High contrast (BR-34)', () => {
    settings.highContrast = true;
    render(<StatusBadge status="BLOCKED" />);
    const lozenge = screen.getByText('BLOCKED');
    expect(lozenge.style.color).toContain('color-mix');
    expect(lozenge.style.borderColor).not.toBe('transparent');
  });

  it('keeps the tinted chip in the other styles', () => {
    settings.interfaceStyle = 'modern';
    render(<StatusBadge status="BLOCKED" />);
    expect(screen.getByText('BLOCKED').closest('.MuiChip-root')).not.toBeNull();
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
