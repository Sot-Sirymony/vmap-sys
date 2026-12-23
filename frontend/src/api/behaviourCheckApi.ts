import { apiClient, authorizedFetch } from './apiClient';
import { stepUpHeader } from './stepUpApi';
import type { BehaviourAccess, BehaviourAccessInput, BehaviourNext, BehaviourStatus } from '../types/behaviourCheck';
import type { BehaviourBlock } from '../utils/rhythm/summary';

/** V92 (BRD V92.0.0): the behaviour check, for Admins and for each person. */

const ADMIN_PATH = '/admin/security-access/behaviour-check';
const OWN_PATH = '/account/behaviour-check';

export function getBehaviourAccess(token: string) {
  return apiClient<BehaviourAccess>(ADMIN_PATH, { token });
}

export function updateBehaviourAccess(token: string, input: BehaviourAccessInput, stepUp?: number) {
  return apiClient<BehaviourAccess>(ADMIN_PATH, {
    method: 'PUT', token, headers: stepUpHeader(stepUp), body: JSON.stringify(input),
  });
}

export function getBehaviourStatus(token: string) {
  return apiClient<BehaviourStatus>(OWN_PATH, { token });
}

export function agreeToBehaviourCheck(token: string) {
  return apiClient<BehaviourStatus>(`${OWN_PATH}/agree`, { method: 'POST', token });
}

export function pauseBehaviourCheck(token: string) {
  return apiClient<BehaviourStatus>(`${OWN_PATH}/pause`, { method: 'POST', token });
}

export function restartBehaviourCheck(token: string) {
  return apiClient<BehaviourStatus>(`${OWN_PATH}/restart`, { method: 'POST', token });
}

export function withdrawBehaviourCheck(token: string) {
  return apiClient<BehaviourStatus>(OWN_PATH, { method: 'DELETE', token });
}

/** FR-92-35: go on in this session, with a verified BEHAVIOUR_CHECK code. */
export function verifyBehaviourCheck(token: string, stepUp?: number) {
  return apiClient<BehaviourStatus>(`${OWN_PATH}/verify`, { method: 'POST', token, headers: stepUpHeader(stepUp) });
}

/**
 * FR-92-22: one block of summary numbers. Sent with fetch rather than
 * apiClient, so a block every minute does not empty the page's cache of lists;
 * any failure counts as "go on" (NFR-92-04: the check never stops the work).
 */
export async function sendBehaviourBlock(token: string, block: BehaviourBlock): Promise<BehaviourNext> {
  try {
    const response = await authorizedFetch(`${OWN_PATH}/blocks`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(block),
    }, token);
    if (!response.ok) return 'GO_ON';
    const answer = (await response.json()) as { next?: BehaviourNext };
    return answer.next ?? 'GO_ON';
  } catch {
    return 'GO_ON';
  }
}
