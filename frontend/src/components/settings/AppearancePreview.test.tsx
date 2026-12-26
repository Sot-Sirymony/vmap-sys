import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AppearancePreview } from './AppearancePreview';

vi.mock('../../context/ThemeModeContext', () => ({
  useThemeSettings: () => ({ settings: { interfaceStyle: 'modern', highContrast: false }, resolvedMode: 'light' }),
}));

function show() {
  render(<AppearancePreview />);
  return userEvent.setup();
}

const button = (name: string) => screen.getByRole('button', { name });
const pressed = (name: string) => button(name).getAttribute('aria-pressed');

describe('AppearancePreview (BRD V123)', () => {
  it('selects one status and one priority, and Completed shows 100%', async () => {
    const user = show();
    expect(pressed('In progress')).toBe('true');
    await user.click(button('Completed'));
    await user.click(button('Critical'));
    expect(pressed('Completed')).toBe('true');
    expect(pressed('In progress')).toBe('false');
    expect(pressed('Critical')).toBe('true');
    expect(screen.getByRole('progressbar', { name: 'Goal progress' }).getAttribute('aria-valuenow')).toBe('100');
  });

  it('keeps the choices with Primary action and brings them back with Secondary', async () => {
    const user = show();
    await user.click(button('Blocked'));
    await user.click(button('Primary action'));
    await user.click(button('Waiting'));
    await user.click(button('Secondary'));
    expect(pressed('Blocked')).toBe('true');
    expect(screen.getByText('Last saved choices restored.')).toBeTruthy();
  });

  it('asks before Delete, and Undo brings the example back', async () => {
    const user = show();
    await user.click(button('Delete'));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete' }));
    expect(await screen.findByText('Preview removed.')).toBeTruthy();
    await user.click(button('Undo'));
    expect(button('Primary action')).toBeTruthy();
  });

  it('Focus mode hides the choices and actions until it is left', async () => {
    const user = show();
    await user.click(button('Focus mode'));
    expect(pressed('Exit focus')).toBe('true');
    expect(screen.queryByRole('button', { name: 'Primary action' })).toBeNull();
    expect(screen.queryByRole('group', { name: 'Status' })).toBeNull();
    await user.click(button('Exit focus'));
    expect(button('Primary action')).toBeTruthy();
  });
});
