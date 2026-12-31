import { useEffect, type CSSProperties, type ReactNode } from 'react';
import { ThemeProvider } from '@mui/material/styles';
import { useThemeSettings } from '../../context/ThemeModeContext';
import { tasksLook, tasksLookShape } from '../../design/tokens';
import { loadFont } from '../../fonts';
import { buttonsUseInter, createAppTheme } from '../../theme';
import { useFormLayer } from '../common/Modal';
import './planning-page.css';

/**
 * V144 (BRD 144), V145 (FR-145-01): the layout of the planning pages (Vision Areas, Dreams, Goals, Steps, Tasks) in every style, and in Modern with its default accent and background its own
 * colours and Inter (D-144-2, D-144-3). A chosen accent, tone, font or High contrast keeps the person's choice.
 */
export function PlanningLook({ children }: Readonly<{ children: ReactNode }>) {
  const { settings, resolvedMode } = useThemeSettings();
  // V121: opened inside another page for its windows only, the page changes nothing around it.
  const inWindow = useFormLayer() !== null;
  const on = !inWindow && (settings.interfaceStyle ?? 'modern') === 'modern' && !settings.highContrast
    && (settings.accent ?? 'blue') === 'blue' && (settings.backgroundTone ?? 'neutral') === 'neutral';
  const inter = on && buttonsUseInter(settings.fontFamily);
  const look = tasksLook[resolvedMode];

  // The page behind the cards is the body's, outside this element.
  useEffect(() => {
    if (!on) return undefined;
    const root = document.documentElement;
    root.style.setProperty('--planning-canvas', look.canvas);
    root.dataset.planningLook = 'on';
    return () => {
      delete root.dataset.planningLook;
      root.style.removeProperty('--planning-canvas');
    };
  }, [on, look.canvas]);
  useEffect(() => {
    if (inter) void loadFont('inter');
  }, [inter]);

  if (inWindow) return <>{children}</>;
  if (!on) return <div className="planning-page">{children}</div>;
  const theme = createAppTheme({
    mode: resolvedMode, style: 'modern', accent: 'blue', font: settings.fontFamily, density: settings.density, look,
  });
  const variables = {
    '--primary': look.primary, '--primary-foreground': look.primaryContrast, '--ring': look.primary,
    '--foreground': look.text, '--card-foreground': look.text, '--card': look.surface, '--surface': look.surface,
    '--background': look.canvas, '--style-card-bg': look.surface, '--planning-column': look.column,
    '--style-radius-card': tasksLookShape.radiusCard, '--planning-column-radius': tasksLookShape.radiusColumn, color: look.text,
  } as CSSProperties;
  return (
    <ThemeProvider theme={theme}>
      <div className={`planning-page planning-page--look${inter ? ' planning-page--inter' : ''}`} style={variables}>{children}</div>
    </ThemeProvider>
  );
}
