import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ShortcutHelp } from '../components/common/ShortcutHelp';
import { setSingleKeys, singleKeysOn } from './singleKeys';

/** V116 (FR-116-27, D-116-5): single letters can be switched off on this device. */
describe('single-letter keys', () => {
  afterEach(() => {
    act(() => setSingleKeys(true));
    vi.restoreAllMocks();
  });

  it('are on until the person turns them off in the list of keys, and stay off', async () => {
    render(<ShortcutHelp onClose={vi.fn()} />);
    const choice = screen.getByRole('switch', { name: 'Single-letter keys' });
    expect(choice).toBeChecked();
    await userEvent.click(choice);
    expect(choice).not.toBeChecked();
    expect(singleKeysOn()).toBe(false);
    expect(localStorage.getItem('vms.singleKeys')).toBe('off');
    await userEvent.click(choice);
    expect(singleKeysOn()).toBe(true);
  });
});
