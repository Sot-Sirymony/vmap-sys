import { useRef } from 'react';
import { useParams } from 'react-router';
import { useAuth } from '../context/AuthContext';
import { RecordDetail, type RecordKind } from '../components/record-detail/RecordDetail';
import type { RecordPlan } from '../components/record-detail/recordPlan';
import { MissingRecord } from '../components/common/MissingRecord';

/**
 * BRD 41 §5.1 — the record detail as a full page, for a direct link
 * (`/tasks/12`, `/steps/7`, `/goals/3`) or the drawer's Full screen button.
 */
export function RecordDetailPage({ kind }: { kind: RecordKind }) {
  const { token, user } = useAuth();
  const { recordId } = useParams();
  // V115: Previous and Next show the next record from the plan that is there already.
  const plan = useRef<RecordPlan | null>(null);
  const id = recordId && /^\d+$/.test(recordId) ? Number(recordId) : null;
  if (!token) {
    return null;
  }
  if (id === null) {
    return <MissingRecord kind={kind} />;
  }
  return <RecordDetail key={`${kind}-${id}`} kind={kind} id={id} token={token} userName={user?.fullName} variant="page" kept={plan} />;
}
