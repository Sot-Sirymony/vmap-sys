import { useCallback, useEffect, useState, type RefObject } from 'react';
import { fetchAllPages } from '../../api/apiClient';
import { listMyCoachComments } from '../../api/cohortApi';
import { listDreams } from '../../api/dreamApi';
import { listFollowUps } from '../../api/followUpApi';
import { listGoals } from '../../api/goalApi';
import { listObstacles } from '../../api/obstacleApi';
import { listSteps } from '../../api/stepApi';
import { listTasks } from '../../api/taskApi';
import { listVisionAreas } from '../../api/visionAreaApi';
import { tr } from '../../i18n/translate';
import type {
  CoachComment, CommunicationMessage, Dream, FollowUp, Goal, Obstacle, Partner, TaskItem, VisionArea, VisionStep,
} from '../../types/vision';
import { failureText } from '../../utils/formErrors';
import { useRecordsChanged } from '../in-place/recordsChanged';

/** Everything a record page reads. The drawer keeps it, so that the next record needs no reading (NFR-115-03). */
export type RecordPlan = {
  areas: VisionArea[];
  dreams: Dream[];
  goals: Goal[];
  steps: VisionStep[];
  tasks: TaskItem[];
  obstacles: Obstacle[];
  partners: Partner[];
  messages: CommunicationMessage[];
  comments: CoachComment[];
  /** V42 (D-42-7): every follow-up, to say what this record acts on. */
  followUps: FollowUp[];
};

/** Optional lists fail soft: a missing side panel must not hide the record. */
function soft<T>(promise: Promise<T[]>): Promise<T[]> {
  return promise.catch(() => [] as T[]);
}

export async function loadRecordPlan(token: string): Promise<RecordPlan> {
  const [areas, dreams, goals, steps, tasks, obstacles, partners, messages, comments, followUps] = await Promise.all([
    listVisionAreas(token, true),
    listDreams(token, true),
    listGoals(token, true),
    listSteps(token, true),
    listTasks(token, true),
    soft(listObstacles(token)),
    soft(fetchAllPages<Partner>('/partners?includeArchived=false', token)),
    soft(fetchAllPages<CommunicationMessage>('/communication-messages?includeArchived=false', token)),
    soft(listMyCoachComments(token)),
    soft(listFollowUps(token)),
  ]);
  return { areas, dreams, goals, steps, tasks, obstacles, partners, messages, comments, followUps };
}

/** V142: the plan for the window of a dream or vision area, from the drawer when it is there already. */
export function useRecordPlan(token: string, kind: 'dream' | 'area', id: number, kept?: RefObject<RecordPlan | null>) {
  const ready = () => {
    const found = kept?.current;
    return found && (kind === 'dream' ? found.dreams : found.areas).some((item) => item.id === id) ? found : null;
  };
  const [plan, setPlan] = useState<RecordPlan | null>(ready);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const next = await loadRecordPlan(token);
      if (kept) kept.current = next;
      setPlan(next);
      setError(null);
    } catch (caught) {
      setError(failureText(caught, tr('Could not load this record.')));
    }
  }, [token, kept]);

  useEffect(() => {
    if (!plan) void load();
    // Only when the window opens; every later read is asked for.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // A window over this one saved something.
  useRecordsChanged(() => void load());

  return { plan, error, load };
}
