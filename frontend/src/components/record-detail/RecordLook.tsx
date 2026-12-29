import { useEffect, useMemo, type CSSProperties, type ReactNode } from 'react';
import { ThemeProvider } from '@mui/material/styles';
import { useThemeSettings } from '../../context/ThemeModeContext';
import { recordLook, recordWindowTokens } from '../../design/tokens';
import { loadFont } from '../../fonts';
import { buttonsUseInter, createAppTheme } from '../../theme';

/**
 * V135 (D-135-2): the record window's own colours and Inter, in the Modern style only. A chosen accent, background tone
 * or High contrast keeps the app's look; a chosen font keeps that font. `surface` goes on the window itself.
 */
export function useRecordLook() {
  const { settings, resolvedMode } = useThemeSettings();
  const on = (settings.interfaceStyle ?? 'modern') === 'modern' && !settings.highContrast
    && (settings.accent ?? 'blue') === 'blue' && (settings.backgroundTone ?? 'neutral') === 'neutral';
  const inter = on && buttonsUseInter(settings.fontFamily);
  useEffect(() => {
    if (inter) void loadFont('inter');
  }, [inter]);

  return useMemo(() => {
    // The browser's own parts (the calendar button, the slider's track) follow the mode in every style.
    if (!on) return { theme: null, surface: { className: '', style: { colorScheme: resolvedMode } as CSSProperties } };
    const look = recordLook[resolvedMode];
    return {
      theme: createAppTheme({ mode: resolvedMode, style: 'modern', accent: 'blue', font: settings.fontFamily, density: settings.density, look }),
      surface: {
        className: inter ? 'record-look--inter' : '',
        style: {
          '--primary': look.primary, '--primary-foreground': look.primaryContrast, '--ring': look.primary,
          '--foreground': look.text, '--card-foreground': look.text, '--card': look.surface,
          '--style-card-bg': look.surface, '--style-floating-bg': look.surface, '--record-side-bg': look.canvas,
          '--radius-button': recordWindowTokens.buttonRadius, '--style-radius-button-lines': recordWindowTokens.buttonRadius,
          color: look.text, colorScheme: resolvedMode,
        } as CSSProperties,
      },
    };
  }, [on, inter, resolvedMode, settings.fontFamily, settings.density]);
}

/** Gives the buttons, menus and fields inside a record window its colours. */
export function RecordTheme({ look, children }: Readonly<{ look: ReturnType<typeof useRecordLook>; children: ReactNode }>) {
  return look.theme ? <ThemeProvider theme={look.theme}>{children}</ThemeProvider> : <>{children}</>;
}
