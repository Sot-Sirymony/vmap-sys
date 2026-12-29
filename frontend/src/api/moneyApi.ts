import type { DreamMoney, DreamMoneyRequest, EarlyWarning, StepCost } from '../types/money';
import { apiClient } from './apiClient';

// V134 (FR-134-25 to FR-134-31): what steps cost, the money for a dream, and early warnings.

export function getDreamMoney(token: string, dreamId: number) {
  return apiClient<DreamMoney>(`/dreams/${dreamId}/money`, { token });
}

export function saveDreamMoney(token: string, dreamId: number, request: DreamMoneyRequest) {
  return apiClient<DreamMoney>(`/dreams/${dreamId}/money`, { method: 'PUT', token, body: JSON.stringify(request) });
}

export function listEarlyWarnings(token: string, dreamId: number) {
  return apiClient<EarlyWarning[]>(`/dreams/${dreamId}/early-warnings`, { token });
}

export function hideEarlyWarning(token: string, dreamId: number, warning: EarlyWarning, hidden: boolean) {
  return apiClient<void>(`/dreams/${dreamId}/early-warnings`, {
    method: 'PUT', token, body: JSON.stringify({ kind: warning.kind, figures: warning.figures, hidden }),
  });
}

export function getStepCost(token: string, stepId: number) {
  return apiClient<StepCost>(`/steps/${stepId}/cost`, { token });
}

export function saveStepCost(token: string, stepId: number, estimatedCost: number | null) {
  return apiClient<StepCost>(`/steps/${stepId}/cost`, { method: 'PUT', token, body: JSON.stringify({ estimatedCost }) });
}

export function payStep(token: string, stepId: number, paidCost: number, paidOn: string) {
  return apiClient<StepCost>(`/steps/${stepId}/payment`, { method: 'PUT', token, body: JSON.stringify({ paidCost, paidOn }) });
}

export function undoStepPayment(token: string, stepId: number) {
  return apiClient<StepCost>(`/steps/${stepId}/payment`, { method: 'DELETE', token });
}
