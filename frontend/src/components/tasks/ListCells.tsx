import { tr } from '../../i18n/translate';
import { ViewRecordButton } from '../common/ListParts';
import { initialsOf } from '../common/OwnerInitials';

/** V144 (FR-144-16, FR-144-23): the view button of a task. */
export function ViewTaskButton({ onClick, className }: Readonly<{ onClick: () => void; className?: string }>) {
  return <ViewRecordButton label={tr('View task')} onClick={onClick} className={className} />;
}

/** V144 (FR-144-21): the initials are decoration; the name says who. */
export function OwnerCell({ owner }: Readonly<{ owner: string }>) {
  return (
    <span className="task-owner">
      <span className="owner-initials" aria-hidden="true">{initialsOf(owner)}</span>
      <span>{owner}</span>
    </span>
  );
}
