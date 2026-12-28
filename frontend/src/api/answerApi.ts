import { apiClient } from './apiClient';
import type { AnswerResult, RequestAnswer } from '../types/vision';

/** V106: a request is answered on its message, or, when there is none, on the person of the obstacle. */
export type AnswerTarget = { messageId: number } | { obstacleId: number; helperId: number };

function path(target: AnswerTarget) {
  return 'messageId' in target
    ? `/communication-messages/${target.messageId}/answer`
    : `/obstacles/${target.obstacleId}/helpers/${target.helperId}/answer`;
}

export function answerRequest(token: string, target: AnswerTarget, body: { answer: RequestAnswer; note?: string; followUpDate?: string }) {
  return apiClient<AnswerResult>(path(target), { method: 'POST', token, body: JSON.stringify(body) });
}

export function undoAnswer(token: string, target: AnswerTarget, undo: AnswerResult['undo']) {
  return apiClient<void>(`${path(target)}/undo`, { method: 'POST', token, body: JSON.stringify(undo) });
}
