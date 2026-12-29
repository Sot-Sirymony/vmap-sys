import { useEffect, type CSSProperties, type ReactNode } from 'react';
import { ThemeProvider } from '@mui/material/styles';
import { useThemeSettings } from '../../context/ThemeModeContext';
import { todayLook, todayLookShape } from '../../design/tokens';
import { loadFont } from '../../fonts';
import { buttonsUseInter, createAppTheme } from '../../theme';

/**
 * BRD 131 (D-131-3): Today's own colours, corners and Inter, in the Modern
 * style only. A chosen accent, background tone or High contrast keeps the
 * app's look; a chosen font keeps that font.
 */
export function TodayLook({ children }: Readonly<{ children: ReactNode }>) {
  const { settings, resolvedMode } = useThemeSettings();
  const on = (settings.interfaceStyle ?? 'modern') === 'modern' && !settings.highContrast
    && (settings.accent ?? 'blue') === 'blue' && (settings.backgroundTone ?? 'neutral') === 'neutral';
  const inter = on && buttonsUseInter(settings.fontFamily);
  const look = todayLook[resolvedMode];

  // The page behind the cards is the body's, outside this element.
  useEffect(() => {
    if (!on) return undefined;
    const root = document.documentElement;
    root.style.setProperty('--today-canvas', look.canvas);
    root.dataset.todayLook = 'on';
    return () => {
      delete root.dataset.todayLook;
      root.style.removeProperty('--today-canvas');
    };
  }, [on, look.canvas]);
  useEffect(() => {
    if (inter) void loadFont('inter');
  }, [inter]);

  if (!on) return <>{children}</>;
  const theme = createAppTheme({
    mode: resolvedMode, style: 'modern', accent: 'blue', font: settings.fontFamily, density: settings.density, look,
  });
  const variables = {
    '--primary': look.primary, '--primary-foreground': look.primaryContrast, '--ring': look.primary,
    '--foreground': look.text, '--card-foreground': look.text, '--card': look.surface, '--surface': look.surface,
    '--background': look.canvas, '--style-card-bg': look.surface, '--today-navy': look.navy,
    '--style-radius-card': todayLookShape.radiusCard, '--radius-button': todayLookShape.radiusButton,
    '--style-radius-button-lines': todayLookShape.radiusButton, color: look.text,
  } as CSSProperties;
  return (
    <ThemeProvider theme={theme}>
      <div className={inter ? 'today-look today-look--inter' : 'today-look'} style={variables}>{children}</div>
    </ThemeProvider>
  );
}
