import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { backgroundTones } from '../theme';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../api/preferencesApi', () => ({
  getAppearancePreferences: vi.fn().mockResolvedValue({}),
  updateAppearancePreferences: vi.fn().mockResolvedValue({}),
}));

// Signed out, so the page is exercised without the network: the controls and
// preview are what this file is about.
vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ token: null, appearance: null }),
}));

const { ThemeModeProvider } = await import('../context/ThemeModeContext');
const { AppearanceSettingsPage } = await import('./AppearanceSettingsPage');

/** V105: one topic is open at a time, named by the address. */
function renderPage(topic = 'reading') {
  return render(
    <MemoryRouter initialEntries={[`/settings/appearance#${topic}`]}>
      <ThemeModeProvider>
        <AppearanceSettingsPage />
      </ThemeModeProvider>
    </MemoryRouter>,
  );
}

/** Opens another topic from the list, as a person does. */
const openTopic = (user: ReturnType<typeof userEvent.setup>, name: string) =>
  user.click(screen.getByRole('link', { name: new RegExp(`^${name}`) }));

describe('AppearanceSettingsPage (FR-39.5)', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-contrast');
    document.documentElement.removeAttribute('data-tone');
    document.documentElement.removeAttribute('data-style');
  });

  it('renders exactly one page heading', () => {
    renderPage();

    const headings = screen.getAllByRole('heading', { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0]).toHaveTextContent('Appearance');
  });

  it('offers every preset and all twenty-three accents', async () => {
    const user = userEvent.setup();
    renderPage('theme');

    expect(screen.getByText('Fluent System')).toBeInTheDocument();
    expect(screen.getByText('Midnight')).toBeInTheDocument();
    expect(screen.getByText('Ocean')).toBeInTheDocument();
    expect(screen.getByText('Stitch')).toBeInTheDocument();
    await openTopic(user, 'Colours');
    // The accents are swatches, so they're found by their accessible names. FR-105-24: a first row, then all.
    expect(screen.getAllByRole('button', { name: /^\w+ accent$/ })).toHaveLength(8);
    await user.click(screen.getAllByRole('button', { name: 'Show all' })[0]);
    expect(screen.getAllByRole('button', { name: /^\w+ accent$/ })).toHaveLength(23);
    expect(screen.getByRole('button', { name: 'Vermilion accent' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Violet accent' })).toBeInTheDocument();
  });

  /**
   * BRD 26 §7 (IS-FR-10): three style cards with live thumbnails, radio
   * semantics and arrow keys.
   */
  it('turns Orbit on, says its colours are its own, and undoes leaving it (BRD 102.2)', async () => {
    const user = userEvent.setup();
    renderPage('theme');
    await user.click(screen.getByRole('button', { name: /Orbit/ }));
    expect(document.documentElement.dataset.style).toBe('orbit');

    await openTopic(user, 'Colours');
    expect(screen.getByText(/The Orbit style uses its own blue/)).toBeInTheDocument();

    await openTopic(user, 'Theme');
    await user.click(screen.getByRole('button', { name: /Ocean/ }));
    expect(document.documentElement.dataset.style).toBe('modern');
    expect(screen.getByText('Orbit is off. The interface style is now Modern.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Undo' }));
    expect(document.documentElement.dataset.style).toBe('orbit');
  });

  it('turns Liquid Glass — Premium on, offers Glass or Solid, and undoes leaving it (BRD 102.3)', async () => {
    const user = userEvent.setup();
    renderPage('theme');
    await user.click(screen.getByRole('button', { name: /Liquid Glass — Premium/ }));
    expect(document.documentElement.dataset.style).toBe('premium');
    expect(screen.getByRole('button', { name: /Liquid Glass — Premium/ })).toHaveAttribute('aria-pressed', 'true');

    await openTopic(user, 'Colours');
    expect(screen.getByText(/Liquid Glass — Premium uses its own blue/)).toBeInTheDocument();

    await openTopic(user, 'Interface style');
    await user.click(screen.getByRole('button', { name: 'Solid' }));
    expect(document.documentElement.dataset.transparency).toBe('solid');
    await user.click(screen.getByRole('button', { name: 'Glass' }));
    expect(document.documentElement.dataset.transparency).toBeUndefined();

    await openTopic(user, 'Theme');
    await user.click(screen.getByRole('button', { name: /Ocean/ }));
    expect(document.documentElement.dataset.style).toBe('modern');
    await user.click(screen.getByRole('button', { name: 'Undo' }));
    expect(document.documentElement.dataset.style).toBe('premium');
  });

  it('says why Premium is solid under High contrast (FR-102.3-07)', async () => {
    localStorage.setItem('vms-theme-settings', JSON.stringify({ interfaceStyle: 'premium', highContrast: true }));
    renderPage('style');
    expect(await screen.findByText('High contrast is on, so panels stay solid.', { selector: 'span.MuiTypography-caption:not([data-testid])' })).toBeInTheDocument();
  });

  it('offers the four interface styles as a radio group and applies the one picked', async () => {
    const user = userEvent.setup();
    renderPage('style');

    const group = screen.getByRole('radiogroup', { name: 'Interface style' });
    expect(group).toBeInTheDocument();
    const modern = screen.getByRole('radio', { name: /^Modern/ });
    const classic = screen.getByRole('radio', { name: /^Classic/ });
    expect(screen.getByRole('radio', { name: /^Liquid Glass(?! —)/ })).toBeInTheDocument();
    expect(modern).toHaveAttribute('aria-checked', 'true');
    expect(document.documentElement.dataset.style).toBe('modern');
    expect(screen.getByText('Calm and spacious. The recommended look.')).toBeInTheDocument();
    // Classic and Tracker (BRD 41 D-41-9) both carry the density hint.
    expect(screen.getAllByText('Pair with Compact density for the densest view.')).toHaveLength(2);
    expect(screen.getByRole('radio', { name: /^Tracker/ })).toBeInTheDocument();
    expect(screen.getByText('Dense and status-first, for tracking a lot of work.')).toBeInTheDocument();

    await user.click(classic);
    expect(classic).toHaveAttribute('aria-checked', 'true');
    expect(document.documentElement.dataset.style).toBe('classic');

    // Arrow keys move the selection (roving focus).
    classic.focus();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('radio', { name: /^Liquid Glass(?! —)/ })).toHaveAttribute('aria-checked', 'true');
    expect(document.documentElement.dataset.style).toBe('glass');

    // BRD 41: Tracker follows Liquid Glass; the font section then explains the
    // Inter suggestion without changing the font (TF-07).
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('radio', { name: /^Tracker/ })).toHaveAttribute('aria-checked', 'true');
    expect(document.documentElement.dataset.style).toBe('tracker');
    await openTopic(user, 'Font');
    expect(screen.getByTestId('tracker-font-hint')).toBeInTheDocument();
  });

  it('says why Liquid Glass is solid under High contrast (ISC-03)', async () => {
    localStorage.setItem('vms-theme-settings', JSON.stringify({ interfaceStyle: 'glass', highContrast: true }));
    renderPage('style');
    expect(await screen.findByTestId('glass-fallback-note')).toHaveTextContent('High contrast is on, so panels stay solid.');
  });

  it('shows the live preview with real badge components', () => {
    renderPage('reading');

    expect(screen.getByText('Preview')).toBeInTheDocument();
    // These are rendered by StatusBadge/PriorityBadge, so the preview cannot
    // drift from what the rest of the app shows.
    expect(screen.getByText('In progress')).toBeInTheDocument();
    expect(screen.getByText('Completed')).toBeInTheDocument();
    expect(screen.getByText('Critical')).toBeInTheDocument();
  });

  it('applies a preset and reflects it back as selected', async () => {
    const user = userEvent.setup();
    renderPage('theme');

    await user.click(screen.getByText('Midnight'));

    await waitFor(() => expect(document.documentElement.dataset.theme).toBe('dark'));
  });

  it('turns high contrast on from the switch', async () => {
    const user = userEvent.setup();
    renderPage();

    // MUI's Switch declares role="switch", not checkbox.
    await user.click(screen.getByRole('switch', { name: /high contrast/i }));

    await waitFor(() => expect(document.documentElement.dataset.contrast).toBe('high'));
  });

  /** FR-39.1: adjusting one control must stop claiming to be the preset. */
  it('explains the Custom state when settings match no preset', async () => {
    const user = userEvent.setup();
    renderPage('colours');

    await user.click(screen.getAllByRole('button', { name: 'Show all' })[0]);
    await user.click(screen.getByRole('button', { name: 'Pink accent' }));
    await openTopic(user, 'Theme and mode');

    expect(await screen.findByText(/don't match a preset/i)).toBeInTheDocument();
  });

  it('offers the sixteen background tones', async () => {
    const user = userEvent.setup();
    renderPage('colours');
    await user.click(screen.getAllByRole('button', { name: 'Show all' })[1]);

    expect(backgroundTones).toHaveLength(16);
    backgroundTones.forEach((tone) => {
      expect(screen.getAllByRole('button', { name: new RegExp(`^${tone.label}`) }).length).toBeGreaterThan(0);
    });
    expect(screen.getByRole('button', { name: /^Warm/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Lavender/ })).toBeInTheDocument();
  });

  it('applies a background tone', async () => {
    const user = userEvent.setup();
    renderPage('colours');
    await user.click(screen.getAllByRole('button', { name: 'Show all' })[1]);

    await user.click(screen.getByRole('button', { name: /^Warm/ }));

    await waitFor(() => expect(document.documentElement.dataset.tone).toBe('warm'));
  });

  /**
   * FR-40.5: the control is disabled rather than left live and ignored. A user
   * who could click Warm, see nothing change, and get no explanation would
   * reasonably conclude the feature is broken.
   */
  it('disables the tone control while high contrast is on, and says why', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole('switch', { name: /high contrast/i }));
    await openTopic(user, 'Colours');
    await user.click(screen.getAllByRole('button', { name: 'Show all' })[1]);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /^Warm/ })).toBeDisabled();
    });
    expect(screen.getByText(/unavailable while high contrast is on/i)).toBeInTheDocument();
  });

  it('resets back to the defaults, and Undo brings every choice back (AC-105-15)', async () => {
    const user = userEvent.setup();
    renderPage('colours');
    await user.click(screen.getAllByRole('button', { name: 'Show all' })[0]);

    await user.click(screen.getByRole('button', { name: 'Violet accent' }));
    await user.click(screen.getByRole('button', { name: /reset to defaults/i }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Blue accent' })).toHaveAttribute('aria-pressed', 'true');
    });
    await user.click(screen.getByRole('button', { name: 'Undo' }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Violet accent' })).toHaveAttribute('aria-pressed', 'true');
    });
  });
});
