import { useEffect, type CSSProperties, type ReactNode } from 'react';
import { ThemeProvider } from '@mui/material/styles';
import { useThemeSettings } from '../../context/ThemeModeContext';
import { tasksLook, tasksLookShape } from '../../design/tokens';
import { loadFont } from '../../fonts';
import { buttonsUseInter, createAppTheme } from '../../theme';
import { useFormLayer } from '../common/Modal';
import './tasks-page.css';

/**
 * V144 (BRD 144): the Tasks page's layout in every style, and in Modern with its default accent and background its own
 * colours and Inter (D-144-2, D-144-3). A chosen accent, tone, font or High contrast keeps the person's choice.
 */
export function TasksLook({ children }: Readonly<{ children: ReactNode }>) {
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
    root.style.setProperty('--tasks-canvas', look.canvas);
    root.dataset.tasksLook = 'on';
    return () => {
      delete root.dataset.tasksLook;
      root.style.removeProperty('--tasks-canvas');
    };
  }, [on, look.canvas]);
  useEffect(() => {
    if (inter) void loadFont('inter');
  }, [inter]);

  if (inWindow) return <>{children}</>;
  if (!on) return <div className="tasks-page">{children}</div>;
  const theme = createAppTheme({
    mode: resolvedMode, style: 'modern', accent: 'blue', font: settings.fontFamily, density: settings.density, look,
  });
  const variables = {
    '--primary': look.primary, '--primary-foreground': look.primaryContrast, '--ring': look.primary,
    '--foreground': look.text, '--card-foreground': look.text, '--card': look.surface, '--surface': look.surface,
    '--background': look.canvas, '--style-card-bg': look.surface, '--tasks-column': look.column,
    '--style-radius-card': tasksLookShape.radiusCard, '--tasks-column-radius': tasksLookShape.radiusColumn, color: look.text,
  } as CSSProperties;
  return (
    <ThemeProvider theme={theme}>
      <div className={`tasks-page tasks-page--look${inter ? ' tasks-page--inter' : ''}`} style={variables}>{children}</div>
    </ThemeProvider>
  );
}
