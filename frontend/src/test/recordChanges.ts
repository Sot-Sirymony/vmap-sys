import { vi } from 'vitest';
import * as goalApi from '../api/goalApi';
import * as recordChangeApi from '../api/recordChangeApi';
import * as stepApi from '../api/stepApi';
import * as taskApi from '../api/taskApi';
import type { RecordChange, RecordChangeAnswers } from '../api/recordChangeApi';
import type { TaskItem, WorkStatus } from '../types/vision';

/**
 * V103: a stand-in for the record-changes calls in page tests. A change of
 * status goes to the mocked call of that record, so that what it answers or
 * refuses is what the page sees. The test must `vi.mock` recordChangeApi and
 * the record's own api.
 */
export function answerRecordChanges(findTask: (id: number) => TaskItem | undefined = () => undefined) {
  async function send(change: RecordChange, answers: RecordChangeAnswers): Promise<unknown> {
    const status = change.to as WorkStatus;
    if (change.field !== 'STATUS') return undefined;
    if (change.kind === 'STEP') return stepApi.updateStepStatus('token', change.id, status);
    if (change.kind === 'GOAL') return goalApi.updateGoalStatus('token', change.id, status);
    if (change.kind !== 'TASK') return undefined;
    if (status === 'BLOCKED' && answers.blockerReason) {
      return taskApi.updateTask('token', change.id, { ...findTask(change.id), status, blockerReason: answers.blockerReason } as never);
    }
    return answers.changeNote
      ? taskApi.updateTaskStatus('token', change.id, status, answers.changeNote)
      : taskApi.updateTaskStatus('token', change.id, status);
  }

  vi.mocked(recordChangeApi.applyRecordChanges).mockImplementation(async (_token, changes, answers = {}) => Promise.all(changes.map(async (change) => {
    const record = await send(change, answers) as { id?: number } | undefined;
    return { kind: change.kind, id: change.id, saved: true, undo: `undo-${change.id}`, record: record?.id === change.id ? record : undefined };
  })));
}
