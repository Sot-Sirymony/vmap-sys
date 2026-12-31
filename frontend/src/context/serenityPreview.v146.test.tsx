import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_SERENITY } from '../types/serenity';

const updateAppearancePreferences = vi.fn();
vi.mock('../api/preferencesApi', () => ({
  getAppearancePreferences: vi.fn(),
  updateAppearancePreferences: (...args: unknown[]) => updateAppearancePreferences(...args),
}));

const STORED = {
  themePreset: 'OCEAN', themeMode: 'LIGHT', themeAccent: 'TEAL', uiDensity: 'COMFORTABLE', fontSize: 'MEDIUM', backgroundTone: 'NEUTRAL',
  fontFamily: 'SYSTEM', interfaceStyle: 'CLASSIC', highContrast: false, reduceMotion: false, solidSurfaces: false,
};
const authState: { token: string | null; appearance: unknown } = { token: 'jwt', appearance: STORED };
vi.mock('./AuthContext', () => ({ useAuth: () => authState }));

const { ThemeModeProvider, useThemeSettings } = await import('./ThemeModeContext');
const { themePresets } = await import('../theme');
const card = (id: string) => themePresets.find((preset) => preset.id === id)!;

function Probe() {
  const theme = useThemeSettings();
  return (
    <div>
      <output data-testid="state">{[theme.preset, theme.settings.interfaceStyle, theme.settings.mode, theme.settings.serenity?.scene ?? '-', theme.previewing].join('|')}</output>
      <output data-testid="error">{theme.previewError}</output>
      <button type="button" onClick={() => theme.applyPreset(card('serenity'))}>serenity</button>
      <button type="button" onClick={() => theme.applyPreset(card('forest'))}>forest</button>
      <button type="button" onClick={() => theme.previewSerenity({ scene: 'STARRY_NIGHT' })}>stars</button>
      <button type="button" onClick={() => theme.update({ mode: 'dark' })}>dark</button>
      <button type="button" onClick={() => theme.update({ density: 'compact' })}>compact</button>
      <button type="button" onClick={() => theme.update({ interfaceStyle: 'tracker' })}>tracker</button>
      <button type="button" onClick={() => void theme.savePreview()}>save</button>
      <button type="button" onClick={theme.cancelPreview}>cancel</button>
      <button type="button" onClick={theme.reset}>reset</button>
    </div>
  );
}

const state = () => screen.getByTestId('state').textContent;
const cached = () => JSON.parse(localStorage.getItem('vms-theme-settings') ?? '{}') as Record<string, unknown>;
const click = async (...names: string[]) => {
  for (const name of names) await userEvent.click(screen.getByText(name));
};
const sent = () => updateAppearancePreferences.mock.calls.map((call) => call[1] as Record<string, unknown>);
/** Longer than the wait before an ordinary save. */
const pastTheSaveDelay = () => act(() => new Promise((done) => { setTimeout(done, 750); }));

describe('the Serenity preview (BRD V146, D-146-2)', () => {
  beforeEach(() => {
    localStorage.clear();
    authState.token = 'jwt';
    updateAppearancePreferences.mockReset().mockResolvedValue({});
    render(<ThemeModeProvider><Probe /></ThemeModeProvider>);
  });

  it('shows Serenity on the whole app and saves nothing (FR-146-02)', async () => {
    await click('serenity', 'stars');
    expect(state()).toBe('SERENITY|serenity|system|STARRY_NIGHT|true');
    expect(document.documentElement.dataset.style).toBe('serenity');
    await pastTheSaveDelay();
    expect(updateAppearancePreferences).not.toHaveBeenCalled();
    expect(cached().interfaceStyle).toBe('classic');
  });

  it('Cancel brings back the look from before exactly', async () => {
    await click('serenity', 'stars', 'cancel');
    expect(state()).toBe('OCEAN|classic|light|-|false');
    expect(document.documentElement.dataset.style).toBe('classic');
    expect(cached()).not.toHaveProperty('serenity');
  });

  it('Save changes sends everything once', async () => {
    await click('serenity', 'stars', 'save');
    await waitFor(() => expect(state()).toBe('SERENITY|serenity|system|STARRY_NIGHT|false'));
    await pastTheSaveDelay();
    expect(sent()).toHaveLength(1);
    expect(sent()[0]).toMatchObject({ themePreset: 'SERENITY', interfaceStyle: 'SERENITY', themeMode: 'SYSTEM', themeAccent: 'TEAL', serenity: { ...DEFAULT_SERENITY, scene: 'STARRY_NIGHT' } });
    expect(cached().interfaceStyle).toBe('serenity');
  });

  it('a save that fails keeps the preview, and trying again saves it (FR-146-06)', async () => {
    updateAppearancePreferences.mockRejectedValueOnce(new Error('No connection'));
    await click('serenity', 'save');
    await waitFor(() => expect(screen.getByTestId('error')).toHaveTextContent('No connection'));
    expect(state()).toBe('SERENITY|serenity|system|ALPINE_MEADOW|true');
    await click('save');
    await waitFor(() => expect(state()).toContain('|false'));
    expect(screen.getByTestId('error')).toBeEmptyDOMElement();
  });

  it('the mode joins the preview, and the other settings go on saving themselves', async () => {
    await click('serenity', 'dark', 'compact');
    expect(state()).toBe('SERENITY|serenity|dark|ALPINE_MEADOW|true');
    await pastTheSaveDelay();
    expect(sent()).toEqual([expect.objectContaining({ uiDensity: 'COMPACT', interfaceStyle: 'CLASSIC', themeMode: 'LIGHT' })]);
    expect(sent()[0]).not.toHaveProperty('serenity');
    await click('cancel');
    expect(state()).toBe('OCEAN|classic|light|-|false');
  });

  it('keeps a setting that was still waiting to be saved when the preview fails', async () => {
    updateAppearancePreferences.mockRejectedValueOnce(new Error('No connection'));
    await click('serenity', 'compact', 'save');
    await pastTheSaveDelay();
    expect(sent()).toHaveLength(2);
    expect(sent()[1]).toMatchObject({ uiDensity: 'COMPACT', interfaceStyle: 'CLASSIC' });
  });

  it('another theme card applies at once and keeps the saved Serenity settings (FR-146-07)', async () => {
    await click('serenity', 'stars', 'save');
    await waitFor(() => expect(state()).toContain('|false'));
    await click('serenity', 'forest');
    expect(state()).toBe('FOREST|modern|light|STARRY_NIGHT|false');
    await pastTheSaveDelay();
    expect(sent().at(-1)).toMatchObject({ themePreset: 'FOREST', interfaceStyle: 'MODERN', serenity: { scene: 'STARRY_NIGHT' } });
    await click('serenity');
    expect(state()).toBe('SERENITY|serenity|system|STARRY_NIGHT|true');
  });

  it('another style ends the preview, and Reset to defaults resets Serenity too', async () => {
    await click('serenity', 'tracker');
    expect(state()).toBe('OCEAN|tracker|light|-|false');
    await click('serenity', 'stars', 'save');
    await waitFor(() => expect(state()).toContain('|false'));
    await click('reset');
    expect(state()).toBe('FLUENT_LIGHT|modern|light|ALPINE_MEADOW|false');
  });

  it('without an account the preview is kept on this device', async () => {
    authState.token = null;
    await click('compact', 'serenity', 'save');
    expect(state()).toContain('serenity|system|ALPINE_MEADOW|false');
    expect(updateAppearancePreferences).not.toHaveBeenCalled();
    expect(cached().interfaceStyle).toBe('serenity');
  });
});
