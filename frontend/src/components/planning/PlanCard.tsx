import { CalendarDays } from 'lucide-react';
import type { ReactNode } from 'react';
import { ICON_SIZE } from '../../design/sizes';
import { tr } from '../../i18n/translate';
import { ProgressBar } from '../common/ProgressBar';
import { RecordCode } from '../common/RecordCode';
import { ViewButton } from './ListCells';

/**
 * V145 (FR-145-09 to FR-145-12): the frame of a card of Vision Areas, Dreams, Goals and Steps, laid out as a task's card:
 * code, priority and ⋮; title; context; date; progress; the page's own marks; then the status menu and View.
 */
export function PlanCard({ code, priority, menu, title, context, date, progress, status, view, children }: Readonly<{
  code: string;
  priority: ReactNode;
  menu?: ReactNode;
  title: ReactNode;
  context: ReactNode;
  date?: ReactNode;
  /** A number draws the bar with its percent; anything else is shown as it is, and nothing is left out. */
  progress?: number | ReactNode;
  status?: ReactNode;
  view: { label: string; onClick: () => void };
  children?: ReactNode;
}>) {
  return (
    <>
      <div className="board-card-head">
        <RecordCode code={code} />
        {priority}
        {menu && <span className="board-card-menu">{menu}</span>}
      </div>
      <strong className="board-card-title">{title}</strong>
      <p className="board-card-context">{context}</p>
      {date && (
        <p className="board-card-meta">
          <span className="board-card-due"><CalendarDays size={ICON_SIZE.inline} aria-hidden="true" />{tr('Target')} {date}</span>
        </p>
      )}
      {typeof progress === 'number' ? (
        <div className="board-card-progress">
          <ProgressBar value={progress} />
          <span>{progress}%</span>
        </div>
      ) : progress}
      {children}
      <div className="board-card-foot row-actions">
        {status}
        <ViewButton label={view.label} className="board-card-view" onClick={view.onClick} />
      </div>
    </>
  );
}
