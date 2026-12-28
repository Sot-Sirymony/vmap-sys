import { apiClient, fetchAllPages } from './apiClient';
import { createOnce } from './createOnce';
import type { ProgressLog } from '../types/vision';

export function listProgressLogs(token: string) {
  return fetchAllPages<ProgressLog>('/progress-logs', token);
}

/** V38.6: a task's new progress, kept in its progress log; 100% completes the task. */
export function createProgressLog(token: string, request: {
  relatedTaskId: number; progressPercentBefore: number; progressPercentAfter: number; note?: string;
}, saveNumber?: string) {
  return createOnce<ProgressLog>('/progress-logs', token, request, saveNumber);
}
