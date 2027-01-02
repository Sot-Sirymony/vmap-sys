import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { accentOptions, backgroundTones, createAppTheme, buttonFontStack, buttonsUseInter, effectiveFontStack, effectiveFontsToLoad, effectiveHeadingStack, fontFamilies, interfaceStyles, isThemeStyle, matchPreset, type AccentId, type BackgroundToneId, type Density, type FontFamilyId, type InterfaceStyleId, type StoredThemePreset, type ThemePresetDefinition } from '../theme';
import { ownPaletteOf, styleTokens } from '../design/tokens';
import { loadFont } from '../fonts';
import { getAppearancePreferences, updateAppearancePreferences } from '../api/preferencesApi';
import { toSettings, toWire } from './appearance-mapping';
import { useAuth } from './AuthContext';
import type { AppearancePreferences } from '../types/preferences';
import { tr } from '../i18n/translate';
import { failureText } from '../utils/formErrors';
import { DEFAULT_SERENITY, readSerenity, type SerenitySettings } from '../types/serenity';

export type ThemeMode = 'light' | 'dark' | 'system';
export type FontSize = 'small' | 'medium' | 'large';

export type ThemeSettings = {
  mode: ThemeMode;
  accent: AccentId;
  density: Density;
  fontSize: FontSize;
  /** FR-40 — which coordinated set of surfaces the app paints. */
  backgroundTone: BackgroundToneId;
  /** FR-42 — the typeface. `system` loads nothing. */
  fontFamily: FontFamilyId;
  /** FR-48 — shape and chrome. Decides no colour, so it composes with all of the above. */
  interfaceStyle: InterfaceStyleId;
  /** FR-39.3 — composes with light and dark rather than replacing them. */
  highContrast: boolean;
  /** FR-39.4 — asks for less motion than the OS preference, never more. */
  reduceMotion: boolean;
  /** BRD 102.3 — Liquid Glass — Premium with opaque surfaces. Kept for that style; other styles ignore it. */
  solidSurfaces: boolean;
  /** BRD V146 — the settings of the Serenity theme; absent until the person has chosen some. Other styles ignore it. */
  serenity?: SerenitySettings;
};

/**
 * BRD V146 (D-146-2, FR-146-02): a look being tried. It is on screen but neither
 * on the account nor in the local cache until Save changes, so Cancel, a reload
 * or a closed tab all bring back the look from before.
 */
type SerenityDraft = Required<Pick<ThemeSettings, 'interfaceStyle' | 'mode' | 'serenity'>>;

/** What is kept, and the look being tried over it. */
export type Look = { kept: ThemeSettings; draft: SerenityDraft | null };

function shown({ kept, draft }: Look): ThemeSettings {
  return draft ? { ...kept, ...draft } : kept;
}

const STORAGE_KEY = 'vms-theme-settings';
// Pre-FR-18 key that held only 'light' | 'dark'; migrated on first load.
const LEGACY_MODE_KEY = 'vms-theme-mode';
/**
 * Before BRD 26 the app switched a stored Classic to Modern once per browser,
 * remembered under this key. V93 made Modern the default on the account and
 * Q-26-1 keeps existing Classic accounts on Classic, so the switch is gone; the
 * leftover key is removed on load.
 */
const LEGACY_STYLE_REBASELINE_KEY = 'vms-style-rebaseline';

function forgetLegacyRebaseline(): void {
  try {
    localStorage.removeItem(LEGACY_STYLE_REBASELINE_KEY);
  } catch {
    // Unreadable storage: nothing to clean up.
  }
}

const DEFAULT_SETTINGS: ThemeSettings = {
  // V127 (FR-127-01), DESIGN.md: Light by default; Dark and System are choices.
  mode: 'light',
  accent: 'blue',
  density: 'comfortable',
  fontSize: 'medium',
  backgroundTone: 'neutral',
  // V77.1 (D-77.1-5): DESIGN.md's face; "System default" stays a choice.
  fontFamily: 'nunitoSans',
  interfaceStyle: 'modern',
  highContrast: false,
  reduceMotion: false,
  solidSurfaces: false,
};

/**
 * The ids this build understands, for validating what comes out of storage.
 * Derived from the registries rather than written out: a hand-typed list here
 * silently dropped the ten FR-40 tone additions and the three new fonts from
 * the local cache on reload — the account round-trip corrected it a moment
 * later, but every cold start flashed the default first.
 */
const KNOWN_TONES = new Set<BackgroundToneId>(backgroundTones.map((tone) => tone.id));
const KNOWN_FONTS = new Set<FontFamilyId>(fontFamilies.map((font) => font.id));
const KNOWN_STYLES = new Set<InterfaceStyleId>(interfaceStyles.map((style) => style.id));

/**
 * The device-local background image (Appearance → Background image). A data
 * URL in localStorage, deliberately NOT part of ThemeSettings: the account
 * payload is a set of enum names, and a multi-megabyte image does not belong
 * in it — so this stays a per-device decoration, like a desktop wallpaper.
 */
const BG_IMAGE_KEY = 'vms-bg-image';
const BG_WASH_KEY = 'vms-bg-image-wash';
const BG_CONTRAST_KEY = 'vms-bg-image-contrast';
/** % of the tone's page colour in the scrim laid over the image (0–95).
    0 means no scrim at all — the image fully visible, the user's explicit
    call; 95 leaves only a hint of it. */
const DEFAULT_BG_WASH = 85;
/** CSS contrast() applied to the image layer, as a percentage (50–150). */
const DEFAULT_BG_CONTRAST = 100;

function clampWash(value: number): number {
  return Math.min(95, Math.max(0, Math.round(value)));
}

function clampContrast(value: number): number {
  return Math.min(150, Math.max(50, Math.round(value)));
}

function initialBackgroundImage(): string | null {
  try {
    return localStorage.getItem(BG_IMAGE_KEY);
  } catch {
    return null;
  }
}

function initialBackgroundWash(): number {
  try {
    // Null-checked before Number(): Number(null) is 0, which is now a LEGAL
    // wash value (fully visible image), so "no stored value" must not be
    // mistaken for it.
    const raw = localStorage.getItem(BG_WASH_KEY);
    if (raw === null) {
      return DEFAULT_BG_WASH;
    }
    const stored = Number(raw);
    return Number.isFinite(stored) ? clampWash(stored) : DEFAULT_BG_WASH;
  } catch {
    return DEFAULT_BG_WASH;
  }
}

function initialBackgroundContrast(): number {
  try {
    const stored = Number(localStorage.getItem(BG_CONTRAST_KEY));
    return Number.isFinite(stored) && stored > 0 ? clampContrast(stored) : DEFAULT_BG_CONTRAST;
  } catch {
    return DEFAULT_BG_CONTRAST;
  }
}

/** How long to wait before saving, so dragging through swatches sends one request. */
const SAVE_DEBOUNCE_MS = 600;

type ThemeSettingsContextValue = {
  settings: ThemeSettings;
  /** The mode actually in effect — 'system' resolved against the OS preference. */
  resolvedMode: 'light' | 'dark';
  /** Which preset the current settings amount to, or 'CUSTOM' (FR-39.1). */
  preset: StoredThemePreset;
  update: (changes: Partial<ThemeSettings>) => void;
  /** Applies a preset's mode + accent (FR-39.1), or for Orbit its mode + style (BRD 102.2). */
  applyPreset: (preset: ThemePresetDefinition) => void;
  /** Back to the shipped defaults. */
  reset: () => void;
  /** BRD V146: whether Serenity is shown with something that is not saved yet. */
  previewing: boolean;
  /** Tries Serenity, or a change to it; nothing is saved. */
  previewSerenity: (changes?: Partial<SerenitySettings> & { mode?: ThemeMode }) => void;
  /** Saves the preview to the account; false, with `previewError`, when that fails and the preview stays. */
  savePreview: () => Promise<boolean>;
  /** Back to the look from before the preview. */
  cancelPreview: () => void;
  previewSaving: boolean;
  previewError: string | null;
  /** The kept look and the preview together, for an Undo that brings both back. */
  look: Look;
  restoreLook: (look: Look) => void;
  /**
   * Set when the last save to the account failed. The choice is still applied
   * and cached locally (BR-33) — this only lets the UI say so honestly.
   */
  saveError: string | null;
  /** Device-local background image as a data URL, or null when none is set. */
  backgroundImage: string | null;
  /** Scrim strength over the image: % of the page colour, 0–95. */
  backgroundWash: number;
  /** contrast() on the image layer as a percentage, 50–150 (100 = as shot). */
  backgroundContrast: number;
  setBackgroundImage: (dataUrl: string | null) => void;
  setBackgroundWash: (wash: number) => void;
  setBackgroundContrast: (contrast: number) => void;
};

const ThemeSettingsContext = createContext<ThemeSettingsContextValue>({
  settings: DEFAULT_SETTINGS,
  resolvedMode: 'light',
  preset: 'FLUENT_LIGHT',
  update: () => undefined,
  applyPreset: () => undefined,
  reset: () => undefined,
  previewing: false,
  previewSerenity: () => undefined,
  savePreview: () => Promise.resolve(false),
  cancelPreview: () => undefined,
  previewSaving: false,
  previewError: null,
  look: { kept: DEFAULT_SETTINGS, draft: null },
  restoreLook: () => undefined,
  saveError: null,
  backgroundImage: null,
  backgroundWash: DEFAULT_BG_WASH,
  backgroundContrast: DEFAULT_BG_CONTRAST,
  setBackgroundImage: () => undefined,
  setBackgroundWash: () => undefined,
  setBackgroundContrast: () => undefined,
});

/**
 * The style from the local cache. Caches written before BRD 26 (Q-26-4) say
 * `liquidGlass`; it is the same style under its new id.
 */
function cachedStyle(value: unknown): InterfaceStyleId {
  if (value === 'liquidGlass') {
    return 'glass';
  }
  return typeof value === 'string' && KNOWN_STYLES.has(value as InterfaceStyleId) ? (value as InterfaceStyleId) : 'modern';
}

function initialSettings(): ThemeSettings {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored) as Partial<ThemeSettings>;
      const serenity = readSerenity(parsed.serenity);
      return {
        mode: parsed.mode === 'light' || parsed.mode === 'dark' || parsed.mode === 'system' ? parsed.mode : DEFAULT_SETTINGS.mode,
        accent: parsed.accent && parsed.accent in accentOptions ? parsed.accent : DEFAULT_SETTINGS.accent,
        density: parsed.density === 'compact' ? 'compact' : 'comfortable',
        fontSize: parsed.fontSize === 'small' || parsed.fontSize === 'large' ? parsed.fontSize : 'medium',
        backgroundTone: parsed.backgroundTone && KNOWN_TONES.has(parsed.backgroundTone) ? parsed.backgroundTone : 'neutral',
        fontFamily: parsed.fontFamily && KNOWN_FONTS.has(parsed.fontFamily) ? parsed.fontFamily : DEFAULT_SETTINGS.fontFamily,
        interfaceStyle: cachedStyle(parsed.interfaceStyle),
        highContrast: parsed.highContrast === true,
        reduceMotion: parsed.reduceMotion === true,
        solidSurfaces: parsed.solidSurfaces === true,
        ...(serenity ? { serenity } : {}),
      };
    }
    const legacyMode = localStorage.getItem(LEGACY_MODE_KEY);
    if (legacyMode === 'light' || legacyMode === 'dark') {
      return { ...DEFAULT_SETTINGS, mode: legacyMode };
    }
  } catch {
    // Corrupted storage — fall through to defaults.
  }
  return DEFAULT_SETTINGS;
}

function systemPrefersDark(): boolean {
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
}

/**
 * Owns the appearance settings (FR-18, extended by FR-39): mode (Light / Dark /
 * System, where System tracks the OS preference live), accent colour, density,
 * font size, high contrast, and reduce motion. Everything is exposed three ways
 * — the MUI theme for components, data attributes on <html> for global.css, and
 * the accent's CSS variables so non-MUI styles use the same ramp.
 *
 * FR-39.6 makes the account the source of truth, with localStorage demoted to a
 * cache. The order matters: local state renders immediately, the account value
 * arrives with the login response (so there is no flash of the wrong theme),
 * and changes are written back on a debounce. If that write fails the choice
 * still stands locally (BR-33) — appearance never becomes a feature that only
 * works when the backend does.
 *
 * This provider sits INSIDE AuthProvider, because it needs the session token.
 */
export function ThemeModeProvider({ children }: { children: ReactNode }) {
  const { token, appearance } = useAuth();
  const [look, setLook] = useState<Look>(() => ({ kept: initialSettings(), draft: null }));
  const { kept, draft } = look;
  const settings = useMemo(() => shown(look), [look]);
  const [previewSaving, setPreviewSaving] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  // Raised when a failed Save changes has held back the ordinary save of another setting.
  const [saveAgain, setSaveAgain] = useState(0);
  useEffect(forgetLegacyRebaseline, []);
  const [osPrefersDark, setOsPrefersDark] = useState(systemPrefersDark);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [backgroundImage, setBackgroundImageState] = useState<string | null>(initialBackgroundImage);
  const [backgroundWash, setBackgroundWashState] = useState<number>(initialBackgroundWash);
  const [backgroundContrast, setBackgroundContrastState] = useState<number>(initialBackgroundContrast);

  /**
   * The last payload known to match the account, as a comparable string. The
   * save effect skips anything equal to it, which is what stops the values we
   * just loaded from being written straight back.
   *
   * This started life as a "skip the next save" flag and that was subtly wrong:
   * on mount the save effect runs once before the loaded state lands, consuming
   * the flag, so the echo write went through anyway. Comparing against the known
   * server state has no such ordering dependency — and it also drops redundant
   * writes when a user toggles something off and straight back on.
   */
  const lastSynced = useRef<string | null>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Set the moment the user changes anything. A restored session fetches the
  // stored appearance on mount, and without this a choice made while that
  // request was still in flight would be silently overwritten by the response —
  // the user would watch their own change undo itself a moment later.
  const userTouched = useRef(false);

  const resolvedMode: 'light' | 'dark' =
    settings.mode === 'system' ? (osPrefersDark ? 'dark' : 'light') : settings.mode;

  /**
   * Takes the account's stored appearance as the truth and records it as already
   * synced, so the save effect knows there is nothing to write back.
   *
   * Unrecognised fields fall back to the shipped defaults rather than to the
   * local cache: when the account is the source of truth, the documented default
   * is a better answer for an unreadable field than whatever this browser
   * happened to have (BR-33).
   */
  const adopt = useCallback((wire: AppearancePreferences) => {
    const stored = toSettings(wire, DEFAULT_SETTINGS);
    lastSynced.current = JSON.stringify(toWire(stored));
    userTouched.current = false;
    setLook({ kept: stored, draft: null });
  }, []);

  // FR-18.2: System mode follows OS changes live, without a reload.
  useEffect(() => {
    if (settings.mode !== 'system' || !window.matchMedia) {
      return;
    }
    const query = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (event: MediaQueryListEvent) => setOsPrefersDark(event.matches);
    query.addEventListener('change', onChange);
    setOsPrefersDark(query.matches);
    return () => query.removeEventListener('change', onChange);
  }, [settings.mode]);

  // FR-39.6: adopt the account's appearance. `appearance` normally arrives with
  // the login response; the GET is the fallback for a session restored from
  // storage, which was saved before this field existed.
  useEffect(() => {
    if (!token) {
      // Signed out: forget that anything was touched, so the next account's
      // stored appearance is adopted rather than being treated as stale against
      // the previous user's edits.
      userTouched.current = false;
      // A look being tried belongs to the person who has just signed out.
      setLook((current) => (current.draft ? { ...current, draft: null } : current));
      return;
    }

    if (appearance) {
      adopt(appearance);
      return;
    }

    let cancelled = false;
    getAppearancePreferences(token)
      .then((loaded) => {
        // Anything the user did while this was in flight wins: their intent is
        // newer than the server's answer.
        if (!cancelled && !userTouched.current) {
          adopt(loaded);
        }
      })
      .catch(() => {
        // Offline or an older backend: the cached local settings stand (BR-33).
      });
    return () => {
      cancelled = true;
    };
  }, [token, appearance, adopt]);

  // The local cache: only what is kept, never a preview.
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(kept));
  }, [kept]);

  // The <html> attributes global.css keys off.
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = resolvedMode;
    root.dataset.density = settings.density;
    root.dataset.fontsize = settings.fontSize;
    // FR-39.3/39.4: present only when on, so the attribute selectors in
    // global.css stay simple and an absent attribute means "normal".
    if (settings.highContrast) {
      root.dataset.contrast = 'high';
    } else {
      delete root.dataset.contrast;
    }
    if (settings.reduceMotion) {
      root.dataset.motion = 'reduced';
    } else {
      delete root.dataset.motion;
    }
    // FR-40: absent when neutral, so the default costs no selector work and an
    // absent attribute unambiguously means "the surfaces that shipped before".
    // FR-102.2-06, BRD 102.3: Orbit and Premium paint their own surfaces; the kept tone comes back with another style.
    const own = ownPaletteOf(styleTokens[settings.interfaceStyle][resolvedMode].neutralSet, settings.serenity?.accent);
    if (settings.backgroundTone === 'neutral' || own) {
      delete root.dataset.tone;
    } else {
      root.dataset.tone = settings.backgroundTone;
    }
    // BRD 26 (IS-FR-01): data-style always names the style — modern, classic
    // or glass — and switches every --style-* token. It is not suppressed by
    // high contrast: the stylesheet turns glass solid under high contrast
    // (D-26-6), and the shape and density stay the user's choice.
    root.dataset.style = settings.interfaceStyle;
    // BRD 102.3: the Premium stylesheet is fetched only by someone who uses it.
    if (settings.interfaceStyle === 'premium') void import('../styles/premium.css');
    // BRD V146 (NFR-146-05): and Serenity's.
    if (settings.interfaceStyle === 'serenity') void import('../styles/serenity.css');
    // BRD 102.3 (FR-102.3-06): the Solid choice; the stylesheet reads it in the Premium style only.
    // BRD V146: Serenity has a choice of its own, so neither theme changes the other's.
    if (settings.interfaceStyle === 'serenity' ? settings.serenity?.reducedTransparency : settings.solidSurfaces) {
      root.dataset.transparency = 'solid';
    } else {
      delete root.dataset.transparency;
    }
    // The accent's CSS variables (FR-18.3). Inline custom properties win over
    // both the :root defaults and the [data-theme="dark"] block, so the
    // chosen ramp applies in either mode.
    //
    // FR-39.3: high contrast steps the accent one notch along its own ramp —
    // darker in light mode, lighter in dark — matching what buildTheme does for
    // the MUI palette. Both must agree or a button and its CSS-styled sibling
    // would disagree about the same accent.
    // FR-42: the face is applied as a CSS variable that global.css's unlayered
    // :root rule reads, and buildTheme sets the same stack on the MUI theme.
    // Set unconditionally (including for `system`) so switching back restores
    // the default rather than leaving the previous font in place.
    // BRD 41 TF-04: with System default, a style may suggest its own stack
    // (Tracker: Inter first); a font the user picked always wins.
    root.style.setProperty('--font-family', effectiveFontStack(settings.fontFamily, settings.interfaceStyle));
    // V123 (FR-123-03): the face of buttons and choice chips.
    // The sign-in page keeps the page font, so it does not download one more (NFR-100-01).
    if (token) root.style.setProperty('--font-button', buttonFontStack(settings.fontFamily, settings.interfaceStyle));
    else root.style.removeProperty('--font-button');
    // BRD 43 (D-43-4): headings may use a Display or Handwriting font while body text stays readable.
    root.style.setProperty('--font-heading', effectiveHeadingStack(settings.fontFamily, settings.interfaceStyle));

    const accent = own ? own.brand[resolvedMode] : accentOptions[settings.accent][resolvedMode];
    const accentStrong = resolvedMode === 'dark' ? accent.hover : accent.pressed;
    const accentMain = settings.highContrast ? accentStrong : accent.main;
    root.style.setProperty('--primary', accentMain);
    root.style.setProperty('--primary-foreground', accent.contrastText);
    root.style.setProperty('--ring', accentMain);
    root.style.setProperty('--accent', accent.tint);
    root.style.setProperty('--accent-foreground', accent.tintForeground);
    root.style.setProperty('--sidebar-primary', accentMain);
    root.style.setProperty('--sidebar-primary-foreground', accent.contrastText);
    // D-102.2-4, BRD 102.3: Orbit and Premium mark the current page with their own fill, not the accent tint.
    const current = own ? own.currentPage[resolvedMode] : null;
    root.style.setProperty('--sidebar-accent', current?.bg ?? accent.tint);
    root.style.setProperty('--sidebar-accent-foreground', current?.fg ?? accent.tintForeground);
    root.style.setProperty('--sidebar-ring', accentMain);
  }, [settings, resolvedMode, token]);

  // The device-local background image. The attribute drives global.css's
  // `[data-bg-image]` rule; the scrim keeps canvas text legible, and a
  // separate `[data-contrast="high"]` rule removes the image entirely —
  // the accessibility mode outranks the decoration (same shape as FR-40.5),
  // and switching high contrast off restores it exactly.
  useEffect(() => {
    const root = document.documentElement;
    if (backgroundImage) {
      root.dataset.bgImage = 'on';
      root.style.setProperty('--bg-image', `url("${backgroundImage}")`);
      root.style.setProperty('--bg-wash', String(backgroundWash));
      root.style.setProperty('--bg-contrast', String(backgroundContrast));
    } else {
      delete root.dataset.bgImage;
      root.style.removeProperty('--bg-image');
      root.style.removeProperty('--bg-wash');
      root.style.removeProperty('--bg-contrast');
    }
  }, [backgroundImage, backgroundWash, backgroundContrast]);

  // FR-42.2: fetch the font files only once a font is actually chosen. The
  // stack already names the face, so the browser applies it the moment the
  // @font-face rules arrive; until then it renders the system fallback rather
  // than blocking on the download.
  useEffect(() => {
    // BRD 41 TF-03: Tracker's Inter comes from the same self-hosted files.
    for (const font of effectiveFontsToLoad(settings.fontFamily, settings.interfaceStyle)) {
      void loadFont(font);
    }
    if (token && buttonsUseInter(settings.fontFamily)) void loadFont('inter');
  }, [settings.fontFamily, settings.interfaceStyle, token]);

  // FR-39.6: persist to the account, debounced so dragging through swatches
  // sends one request rather than one per swatch.
  useEffect(() => {
    if (!token) {
      return;
    }

    const wire = toWire(kept);
    const payload = JSON.stringify(wire);
    // Nothing to say: either these are the values the account already holds, or
    // they are the ones we just loaded from it.
    if (lastSynced.current === payload) {
      return;
    }

    if (saveTimer.current) {
      clearTimeout(saveTimer.current);
    }
    saveTimer.current = setTimeout(() => {
      updateAppearancePreferences(token, wire)
        .then(() => {
          lastSynced.current = payload;
          setSaveError(null);
        })
        .catch((error: unknown) => {
          // The choice is already applied and cached — this is about telling the
          // truth, not rolling back what the user asked for (BR-33).
          setSaveError(error instanceof Error ? error.message : tr('Could not save appearance to your account.'));
        });
    }, SAVE_DEBOUNCE_MS);

    return () => {
      if (saveTimer.current) {
        clearTimeout(saveTimer.current);
      }
    };
  }, [kept, token, saveAgain]);

  const theme = useMemo(
    () => createAppTheme({
      mode: resolvedMode,
      style: settings.interfaceStyle,
      accent: settings.accent,
      font: settings.fontFamily,
      density: settings.density,
      highContrast: settings.highContrast,
      tone: settings.backgroundTone,
      serenityAccent: settings.serenity?.accent,
    }),
    [resolvedMode, settings.accent, settings.density, settings.highContrast, settings.backgroundTone, settings.fontFamily, settings.interfaceStyle, settings.serenity?.accent],
  );

  const update = useCallback((changes: Partial<ThemeSettings>) => {
    userTouched.current = true;
    setLook((current) => {
      if (!current.draft) return { kept: { ...current.kept, ...changes }, draft: null };
      // Another style ends the preview and applies at once, like any choice of a style (FR-146-07).
      if (changes.interfaceStyle && changes.interfaceStyle !== 'serenity') return { kept: { ...current.kept, ...changes }, draft: null };
      // Serenity's own settings join the preview; the others save themselves as always (D-146-2).
      const { mode, serenity, interfaceStyle: _, ...others } = changes;
      const next = { ...current.draft, ...(mode ? { mode } : {}), ...(serenity ? { serenity } : {}) };
      return { kept: Object.keys(others).length > 0 ? { ...current.kept, ...others } : current.kept, draft: next };
    });
  }, []);

  const previewSerenity = useCallback((changes: Partial<SerenitySettings> & { mode?: ThemeMode } = {}) => {
    const { mode, ...serenity } = changes;
    setPreviewError(null);
    setLook((current) => {
      const now = shown(current);
      return {
        kept: current.kept,
        draft: { interfaceStyle: 'serenity', mode: mode ?? now.mode, serenity: { ...DEFAULT_SERENITY, ...now.serenity, ...serenity } },
      };
    });
  }, []);

  const cancelPreview = useCallback(() => {
    setPreviewError(null);
    setLook((current) => (current.draft ? { ...current, draft: null } : current));
  }, []);

  const savePreview = useCallback(async () => {
    const next = settings;
    const wire = toWire(next);
    if (!token) {
      setLook({ kept: next, draft: null });
      return true;
    }
    // One save with everything: a waiting save of another setting would otherwise put the old style back after it.
    if (saveTimer.current) clearTimeout(saveTimer.current);
    setPreviewSaving(true);
    setPreviewError(null);
    try {
      await updateAppearancePreferences(token, wire);
      lastSynced.current = JSON.stringify(wire);
      userTouched.current = true;
      setSaveError(null);
      // Another setting may have changed while this was on its way; it keeps its newer value.
      setLook((current) => ({ kept: { ...current.kept, interfaceStyle: next.interfaceStyle, mode: next.mode, serenity: next.serenity }, draft: null }));
      return true;
    } catch (error: unknown) {
      setPreviewError(failureText(error, tr('Could not save appearance to your account.')));
      setSaveAgain((count) => count + 1);
      return false;
    } finally {
      setPreviewSaving(false);
    }
  }, [settings, token]);

  const restoreLook = useCallback((before: Look) => {
    userTouched.current = true;
    setLook(before);
  }, []);

  const previewing = useMemo(
    () => draft !== null && JSON.stringify(toWire(settings)) !== JSON.stringify(toWire(kept)),
    [draft, settings, kept],
  );

  // FR-39.1: a preset writes mode and accent in a single update, so the two
  // never land as separate renders — a preset must not flash an intermediate
  // look on its way to the one the user picked.
  const applyPreset = useCallback(({ mode, accent, style }: ThemePresetDefinition) => {
    // BRD V146 (FR-146-02): Serenity is tried first. The card that is already chosen changes nothing.
    if (style === 'serenity') {
      if (settings.interfaceStyle !== 'serenity') previewSerenity({ mode });
      return;
    }
    userTouched.current = true;
    // D-102.2-6, FR-102.3-04: another theme card takes a theme's own style off again, back to Modern.
    setLook((current) => ({
      kept: {
        ...current.kept,
        mode,
        accent: accent ?? current.kept.accent,
        interfaceStyle: style ?? (isThemeStyle(shown(current).interfaceStyle) ? 'modern' : current.kept.interfaceStyle),
      },
      draft: null,
    }));
  }, [settings.interfaceStyle, previewSerenity]);

  const reset = useCallback(() => {
    userTouched.current = true;
    // The account keeps Serenity settings a save says nothing about, so their defaults are written out.
    setLook((current) => ({ kept: { ...DEFAULT_SETTINGS, ...(current.kept.serenity ? { serenity: { ...DEFAULT_SERENITY } } : {}) }, draft: null }));
  }, []);

  const setBackgroundImage = useCallback((dataUrl: string | null) => {
    setBackgroundImageState(dataUrl);
    try {
      if (dataUrl) {
        localStorage.setItem(BG_IMAGE_KEY, dataUrl);
      } else {
        localStorage.removeItem(BG_IMAGE_KEY);
      }
    } catch {
      // Quota exceeded: the image still applies for this session — losing it
      // on reload is a better outcome than refusing the choice.
    }
  }, []);

  const setBackgroundWash = useCallback((wash: number) => {
    const clamped = clampWash(wash);
    setBackgroundWashState(clamped);
    try {
      localStorage.setItem(BG_WASH_KEY, String(clamped));
    } catch {
      // Same best-effort stance as the image itself.
    }
  }, []);

  const setBackgroundContrast = useCallback((contrast: number) => {
    const clamped = clampContrast(contrast);
    setBackgroundContrastState(clamped);
    try {
      localStorage.setItem(BG_CONTRAST_KEY, String(clamped));
    } catch {
      // Same best-effort stance as the image itself.
    }
  }, []);

  const value = useMemo<ThemeSettingsContextValue>(
    () => ({
      settings,
      resolvedMode,
      preset: matchPreset(settings.mode, settings.accent, settings.interfaceStyle),
      update,
      applyPreset,
      reset,
      previewing,
      previewSerenity,
      savePreview,
      cancelPreview,
      previewSaving,
      previewError,
      look,
      restoreLook,
      saveError,
      backgroundImage,
      backgroundWash,
      backgroundContrast,
      setBackgroundImage,
      setBackgroundWash,
      setBackgroundContrast,
    }),
    [settings, resolvedMode, update, applyPreset, reset, previewing, previewSerenity, savePreview, cancelPreview, previewSaving, previewError, look, restoreLook, saveError, backgroundImage, backgroundWash, backgroundContrast, setBackgroundImage, setBackgroundWash, setBackgroundContrast],
  );

  return (
    <ThemeSettingsContext.Provider value={value}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        {children}
      </ThemeProvider>
    </ThemeSettingsContext.Provider>
  );
}

export function useThemeSettings() {
  return useContext(ThemeSettingsContext);
}
