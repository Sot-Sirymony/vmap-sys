import { MARK_LONG, MARK_SHORT, SIDEBAR_WORD, SIGN_IN_CAPTION, SIGN_IN_NAME } from './brand-paths';

/**
 * The product logo, drawn inline so no asset request is needed (the same art as
 * frontend/public/brand/). Its colours are the --logo-* variables in
 * global.css, which change with the light and dark themes.
 *
 * `size` is always the rendered height.
 */
function Mark() {
  return (
    <>
      <path d={MARK_SHORT} fill="var(--logo-violet)" />
      <path d={MARK_LONG} fill="var(--logo-teal)" />
      <circle cx="86" cy="9.5" r="9.3" fill="var(--logo-teal)" />
    </>
  );
}

/** The mark alone: the collapsed rail, the shared pages and the connect page. */
export function BrandMark({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden focusable="false">
      <Mark />
    </svg>
  );
}

/** The mark beside "VMap": the open sidebar. */
export function SidebarLogo({ size, label }: { size: number; label: string }) {
  return (
    <svg width={Math.round((size * 330) / 100)} height={size} viewBox="0 0 330 100" role="img" aria-label={label} focusable="false">
      <Mark />
      <path d={SIDEBAR_WORD} fill="var(--logo-ink)" />
    </svg>
  );
}

/** The mark over the full name: the sign-in card. */
export function SignInLogo({ size, label }: { size: number; label: string }) {
  return (
    <svg width={Math.round((size * 480) / 264)} height={size} viewBox="0 0 480 264" role="img" aria-label={label} focusable="false">
      <g transform="translate(177 0) scale(1.26)">
        <Mark />
      </g>
      <path d={SIGN_IN_NAME} fill="var(--logo-ink)" />
      <path d={SIGN_IN_CAPTION} fill="var(--logo-caption)" />
    </svg>
  );
}
