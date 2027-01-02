import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_SERENITY } from '../../types/serenity';

const update = vi.fn();
let theme: Record<string, unknown>;
vi.mock('../../context/ThemeModeContext', () => ({ useThemeSettings: () => theme }));
const { SceneQuickButton } = await import('./SceneQuickButton');

describe('the quick scene button on Today (BRD V146, FR-146-35)', () => {
  beforeEach(() => {
    update.mockClear();
    theme = { settings: { interfaceStyle: 'serenity', highContrast: false, serenity: { ...DEFAULT_SERENITY, blur: 30 } }, update, backgroundImage: null };
  });

  it('changes the scene or the light at once and keeps every other setting', async () => {
    const user = userEvent.setup();
    render(<SceneQuickButton />);
    await user.click(screen.getByRole('button', { name: 'Scene and light' }));
    expect(screen.getAllByRole('menuitemradio', { checked: true })).toHaveLength(2);
    await user.click(screen.getByRole('menuitemradio', { name: 'Ocean Breeze' }));
    expect(update).toHaveBeenCalledWith({ serenity: { ...DEFAULT_SERENITY, blur: 30, scene: 'OCEAN_BREEZE' } });
    await user.click(screen.getByRole('button', { name: 'Scene and light' }));
    await user.click(screen.getByRole('menuitemradio', { name: 'Night' }));
    expect(update).toHaveBeenLastCalledWith({ serenity: { ...DEFAULT_SERENITY, blur: 30, lighting: 'NIGHT' } });
  });

  it('is not there in another style, with High contrast or with an own image', () => {
    const { container, rerender } = render(<SceneQuickButton />);
    expect(container).not.toBeEmptyDOMElement();
    const { settings } = theme as { settings: object };
    for (const change of [{ settings: { ...settings, interfaceStyle: 'modern' } }, { settings: { ...settings, highContrast: true } }, { backgroundImage: 'data:,' }]) {
      theme = { settings, update, backgroundImage: null, ...change };
      rerender(<SceneQuickButton />);
      expect(container).toBeEmptyDOMElement();
    }
  });
});
