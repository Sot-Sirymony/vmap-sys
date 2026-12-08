import type { ReactNode } from 'react';

/**
 * BRD 41 D-41-7 — one shared way to show a record code (`VA-001`, `D-004`,
 * `T-014`). The font comes from the `--style-code-font` token: the body font
 * in Modern, Classic and Liquid Glass, and the monospace stack with tabular
 * figures in Tracker, so codes stand apart from titles and line up in columns.
 * The text itself, and how it copies, do not change.
 */
export function RecordCode({ code, className }: { code: ReactNode; className?: string }) {
  if (code === null || code === undefined || code === '') {
    return null;
  }
  return <span className={className ? `record-code ${className}` : 'record-code'} translate="no">{code}</span>;
}
