import type { ReactNode } from 'react';
import { LanguageSwitch } from '../components/auth/LanguageSwitch';
import { SignInLogo } from '../components/common/BrandMark';
import { LOGO_SIZE } from '../design/sizes';

/**
 * The Stitch auth shell: one centred card on the page canvas, an accent-tinted
 * gradient mesh in its corners, and the logo (mark over the full name) at
 * the top. Screens that open with their own status icon instead of the brand —
 * the OAuth error and account-linking screens — pass `brand={false}`.
 *
 * V114 (FR-114-01): the language switch stands first in the card, in the same place on every screen.
 *
 * `subtitle` renders as the page's h2 directly under the logo, so each
 * screen states what it is ("Sign in to continue…", "Create your account")
 * inside the one shared header.
 */
export function AuthLayout({
  brand = true,
  subtitle,
  children,
}: {
  brand?: boolean;
  subtitle?: ReactNode;
  children: ReactNode;
}) {
  return (
    <main className="auth-shell">
      <section className="auth-card">
        <LanguageSwitch />
        {brand && (
          <header className="auth-head">
            <h1 className="auth-logo">
              <SignInLogo size={LOGO_SIZE.signIn} label="Vision Mapping Management System" />
            </h1>
            {subtitle && <h2 className="auth-subtitle">{subtitle}</h2>}
          </header>
        )}
        {children}
      </section>
    </main>
  );
}
