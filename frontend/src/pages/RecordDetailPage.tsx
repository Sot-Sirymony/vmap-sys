import { useParams } from 'react-router';
import { useAuth } from '../context/AuthContext';
import { RecordDetail, type RecordKind } from '../components/record-detail/RecordDetail';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { tr } from '../i18n/translate';

/**
 * BRD 41 §5.1 — the record detail as a full page, for a direct link
 * (`/tasks/12`, `/steps/7`, `/goals/3`) or the drawer's Full screen button.
 */
export function RecordDetailPage({ kind }: { kind: RecordKind }) {
  const { token, user } = useAuth();
  const { recordId } = useParams();
  const id = recordId && /^\d+$/.test(recordId) ? Number(recordId) : null;
  if (!token) {
    return null;
  }
  if (id === null) {
    return <ErrorMessage message={tr('This record was not found. It may belong to someone else or have been deleted.')} />;
  }
  return <RecordDetail key={`${kind}-${id}`} kind={kind} id={id} token={token} userName={user?.fullName} variant="page" />;
}
