import { apiClient } from './apiClient';
import { stepUpHeader } from './stepUpApi';
import type { BehaviourAccess, BehaviourAccessInput, BehaviourStatus } from '../types/behaviourCheck';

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

