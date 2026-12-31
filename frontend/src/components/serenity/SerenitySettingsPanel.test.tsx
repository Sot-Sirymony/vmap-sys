import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { MemoryRouter, Route, Routes, useNavigate } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_SERENITY } from '../../types/serenity';

const save = vi.fn();
vi.mock('../../api/preferencesApi', () => ({
  getAppearancePreferences: vi.fn(() => new Promise(() => undefined)),
  updateAppearancePreferences: (...args: unknown[]) => save(...args),
}));
const auth = { token: 'jwt', appearance: null };
vi.mock('../../context/AuthContext', () => ({ useAuth: () => auth }));
vi.mock('../../hooks/useHideWisdom', () => ({ useHideWisdom: () => ({ hidden: false, setHidden: vi.fn() }) }));

const { ThemeModeProvider } = await import('../../context/ThemeModeContext');
const { AppearanceSettingsPage } = await import('../../pages/AppearanceSettingsPage');

function Leave() {
  const navigate = useNavigate();
  const [text, setText] = useState('');
  return (
    <>
      <input aria-label="typed" value={text} onChange={(event) => setText(event.target.value)} />
      <button type="button" onClick={() => navigate('/tasks')}>Go to Tasks</button>
    </>
  );
}

function open(settings: object = { interfaceStyle: 'serenity', mode: 'light' }) {
  localStorage.setItem('vms-theme-settings', JSON.stringify(settings));
  return render(
    <MemoryRouter initialEntries={['/settings/appearance#theme']}>
      <ThemeModeProvider>
        <Leave />
        <Routes>
          <Route path="/settings/appearance" element={<AppearanceSettingsPage />} />
          <Route path="/tasks" element={<p>The tasks</p>} />
        </Routes>
      </ThemeModeProvider>
    </MemoryRouter>,
  );
}

const bar = () => screen.queryByRole('region', { name: 'Serenity preview' });
const sentSerenity = () => (save.mock.calls.at(-1)?.[1] as { serenity: object }).serenity;

describe('Serenity on the Appearance page (BRD V146)', () => {
  beforeEach(() => {
    localStorage.clear();
    save.mockReset().mockResolvedValue({});
    document.documentElement.removeAttribute('data-transparency');
  });

  it('shows every setting while Serenity is on, and only then (FR-146-04)', () => {
    open();
    expect(within(screen.getByRole('radiogroup', { name: 'Scene' })).getAllByRole('radio')).toHaveLength(8);
    expect(within(screen.getByRole('group', { name: 'Scene lighting' })).getAllByRole('button').map((button) => button.textContent)).toEqual(['Auto', 'Morning', 'Day', 'Sunset', 'Night']);
    expect(within(screen.getByRole('radiogroup', { name: 'Accent colour' })).getAllByRole('radio').map((tile) => tile.textContent)).toEqual(['Ocean Blue', 'Pine', 'Iris']);
    expect(screen.getAllByRole('slider').map((slider) => (slider as HTMLInputElement).value)).toEqual(['45', '40', '28', '100', '100']);
    expect(bar()).toBeNull();
  });

  it('has no Serenity settings in another style', () => {
    open({ interfaceStyle: 'modern' });
    expect(screen.queryByRole('radiogroup', { name: 'Scene' })).toBeNull();
  });

  it('a change joins the preview and is saved with Save changes', async () => {
    open();
    await userEvent.click(screen.getByRole('radio', { name: 'Cloud Valley' }));
    await userEvent.click(screen.getByRole('button', { name: 'Night' }));
    await userEvent.click(screen.getByRole('radio', { name: 'Pine' }));
    fireEvent.change(screen.getAllByRole('slider')[0], { target: { value: 60 } });
    await userEvent.click(screen.getByRole('switch', { name: 'Reduced transparency' }));
    await userEvent.click(within(screen.getByRole('group', { name: 'Amount of movement' })).getByRole('button', { name: 'High' }));
    await userEvent.click(screen.getByRole('switch', { name: /move slowly/ }));
    expect(document.documentElement.dataset.transparency).toBe('solid');
    expect(screen.getByText('Reduced transparency is on, so panels stay solid.')).toBeInTheDocument();
    expect(document.documentElement.style.getPropertyValue('--primary')).toBe('#206350');

    await userEvent.click(within(bar()!).getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(bar()).toBeNull());
    expect(sentSerenity()).toEqual({
      ...DEFAULT_SERENITY, scene: 'CLOUD_VALLEY', lighting: 'NIGHT', accent: 'PINE', glassTransparency: 60, reducedTransparency: true, animationIntensity: 'HIGH', animationsEnabled: false,
    });
  });

  it('the arrow keys choose the next scene, and round again (NFR-146-01)', async () => {
    open();
    screen.getByRole('radio', { name: 'Alpine Meadow' }).focus();
    await userEvent.keyboard('{ArrowLeft}');
    expect(screen.getByRole('radio', { name: 'Khmer Serenity' })).toHaveFocus();
    expect(screen.getByRole('radio', { name: 'Khmer Serenity' })).toBeChecked();
    await userEvent.keyboard('{ArrowRight}{Enter}');
    expect(screen.getByRole('radio', { name: 'Alpine Meadow' })).toBeChecked();
  });

  it('the mode joins the preview too, and Reset to Serenity defaults waits for Save changes (FR-146-05)', async () => {
    open({ interfaceStyle: 'serenity', mode: 'light', serenity: { ...DEFAULT_SERENITY, scene: 'OCEAN_BREEZE' } });
    await userEvent.click(screen.getByRole('button', { name: 'Dark' }));
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(bar()).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Reset to Serenity defaults' }));
    expect(screen.getByRole('radio', { name: 'Alpine Meadow' })).toBeChecked();
    await userEvent.click(within(bar()!).getByRole('button', { name: 'Cancel' }));
    expect(screen.getByRole('radio', { name: 'Ocean Breeze' })).toBeChecked();
    expect(document.documentElement.dataset.theme).toBe('light');
  });

  it('a save that fails says so and offers Try again', async () => {
    save.mockRejectedValue(new Error('No connection'));
    open();
    await userEvent.click(screen.getByRole('radio', { name: 'Misty Forest' }));
    await userEvent.click(within(bar()!).getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByText('Serenity could not be saved: No connection')).toBeInTheDocument();
    expect(within(bar()!).getByRole('button', { name: 'Try again' })).toBeEnabled();
    expect(screen.getByRole('radio', { name: 'Misty Forest' })).toBeChecked();
  });

  it.each([
    ['Leave without saving', 'ALPINE_MEADOW'],
    ['Save and leave', 'MISTY_FOREST'],
  ] as const)('leaving asks first: %s (FR-146-06)', async (answer, scene) => {
    open({ interfaceStyle: 'serenity', mode: 'light', serenity: DEFAULT_SERENITY });
    await userEvent.type(screen.getByLabelText('typed'), 'kept');
    await userEvent.click(screen.getByRole('radio', { name: 'Misty Forest' }));
    await userEvent.click(screen.getByRole('button', { name: 'Go to Tasks' }));
    expect(screen.queryByText('The tasks')).toBeNull();
    await userEvent.click(await screen.findByRole('button', { name: answer }));
    expect(await screen.findByText('The tasks')).toBeInTheDocument();
    // The ordinary save of what this device held may come first; the tried scene is sent only when it was agreed.
    expect(save.mock.calls.some((call) => (call[1] as { serenity: { scene: string } }).serenity.scene === 'MISTY_FOREST')).toBe(answer === 'Save and leave');
    expect(JSON.parse(localStorage.getItem('vms-theme-settings')!).serenity.scene).toBe(scene);
    // FR-146-08: a change of look is not a reload.
    expect(screen.getByLabelText('typed')).toHaveValue('kept');
  });

  it('a failed Save and leave stays on the page', async () => {
    save.mockRejectedValue(new Error('No connection'));
    open();
    await userEvent.click(screen.getByRole('radio', { name: 'Misty Forest' }));
    await userEvent.click(screen.getByRole('button', { name: 'Go to Tasks' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Save and leave' }));
    expect(await screen.findByText('Serenity could not be saved: No connection')).toBeInTheDocument();
    expect(screen.queryByText('The tasks')).toBeNull();
  });

  it('leaving Serenity for another card can be undone, preview and all (FR-146-07)', async () => {
    open();
    await userEvent.click(screen.getByRole('radio', { name: 'Misty Forest' }));
    await userEvent.click(screen.getByRole('button', { name: /^Ocean/ }));
    expect(document.documentElement.dataset.style).toBe('modern');
    expect(screen.getByText('Serenity is off. The interface style is now Modern.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(screen.getByRole('radio', { name: 'Misty Forest' })).toBeChecked();
    expect(bar()).toBeInTheDocument();
  });
});
