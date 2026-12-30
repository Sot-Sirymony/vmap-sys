import { formatDate } from '../../i18n/formatDate';
import { tr } from '../../i18n/translate';
import { exactTime, relativeInstant } from './activityTime';

/** When the record was made and last changed, at the end of the side column. */
export function RecordAudit({ createdAt, updatedAt }: Readonly<{ createdAt?: string; updatedAt?: string }>) {
  if (!createdAt && !updatedAt) return null;
  return (
    <p className="record-audit">
      {createdAt && <span title={exactTime(createdAt)}>{tr('Created {date}', { date: formatDate(new Date(createdAt)) })}</span>}
      {createdAt && updatedAt && ' · '}
      {updatedAt && <span title={exactTime(updatedAt)}>{tr('Updated {when}', { when: relativeInstant(updatedAt) })}</span>}
    </p>
  );
}
