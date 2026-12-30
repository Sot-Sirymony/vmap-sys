import type { ReactNode } from 'react';
import { EditTitleLink } from './EditTitleLink';
import { ProgressBar } from './ProgressBar';
import { tr } from '../../i18n/translate';

/**
 * V86 (FR-86-01 to FR-86-05): one phone card for the lists of tasks, steps, goals
 * and obstacles. Line 1 is the title on the full width and the 44 px ⋮; line 2 the
 * status chip and the progress; then small text, only what helps.
 */
export function PhoneCard({ title, onOpen, to, menu, status, progress, path, meta, children, done = false }: {
  title: string;
  /** A tap on the title opens the record. */
  onOpen?: () => void;
  /** V141 (FR-141-06): with an address the title is a link, whose tap opens the edit window. */
  to?: string;
  /** The ⋮ menu. */
  menu?: ReactNode;
  /** The status chip (or a badge when the record is archived). */
  status?: ReactNode;
  progress?: number;
  /** Where it sits, as one line: goal › step. */
  path?: string;
  /** Owner · due date · markers, as small text. */
  meta?: ReactNode;
  /** Anything else short: a blocker reason, a nudge. */
  children?: ReactNode;
  done?: boolean;
}) {
  const titleClass = `phone-card-title${done ? ' phone-card-title--done' : ''}`;
  return (
    <div className="phone-card">
      <div className="phone-card-head">
        {onOpen && to && <EditTitleLink className={titleClass} to={to} onEdit={onOpen}>{title}</EditTitleLink>}
        {onOpen && !to && <button type="button" className={titleClass} onClick={onOpen}>{title}</button>}
        {!onOpen && <strong className={titleClass}>{title}</strong>}
        {menu && <div className="phone-card-menu">{menu}</div>}
      </div>
      {(status || progress !== undefined) && (
        <div className="phone-card-line">
          {status}
          {progress !== undefined && (
            <span className="phone-card-progress">
              <ProgressBar value={progress} />
              <span aria-label={tr('{percent}% done', { percent: Math.round(progress) })}>{Math.round(progress)}%</span>
            </span>
          )}
        </div>
      )}
      {/* Dates first, so "5 days overdue" is never cut; the path follows and ends with "…" when long. */}
      {(meta || path) && (
        <p className="phone-card-meta">
          {meta}
          {meta && path && ' · '}
          {path && <span className="phone-card-path">{path}</span>}
        </p>
      )}
      {children}
    </div>
  );
}
