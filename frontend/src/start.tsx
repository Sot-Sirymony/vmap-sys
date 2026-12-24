import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { App } from './App';
import { AppErrorBoundary } from './components/common/AppErrorBoundary';
import { ArchiveProvider } from './context/ArchiveContext';
import { AuthProvider } from './context/AuthContext';
import { ThemeModeProvider } from './context/ThemeModeContext';
import { I18nProvider } from './i18n/I18nContext';
import { ToastProvider } from './context/ToastContext';

// FR-39.6 changed this nesting: AuthProvider now wraps ThemeModeProvider,
// because the theme is loaded from the user's account and so needs the session
// token. ThemeModeProvider still sits above BrowserRouter and every page, so the
// MUI theme is in place for the login screen too — it just reads its values from
// localStorage until somebody signs in.
/** Shows the app. V100: startUp.ts loads this file once the texts of the chosen language are there. */
export function startApp(root: HTMLElement) {
  ReactDOM.createRoot(root).render(
    <React.StrictMode>
      <AppErrorBoundary>
      <AuthProvider>
        <ThemeModeProvider>
          <I18nProvider>
            <BrowserRouter>
              <ToastProvider>
                <ArchiveProvider><App /></ArchiveProvider>
              </ToastProvider>
            </BrowserRouter>
          </I18nProvider>
        </ThemeModeProvider>
      </AuthProvider>
      </AppErrorBoundary>
    </React.StrictMode>,
  );
}
