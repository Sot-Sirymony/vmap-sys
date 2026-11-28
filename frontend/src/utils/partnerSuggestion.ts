import type { ObstacleType, PartnerSupportType } from '../types/vision';
import { whoCouldHelp } from './helperCategories';

export type PartnerSuggestion = {
  supportType: PartnerSupportType;
  label: string;
};

// V38 (D-38-6): the labels come from the shared helper categories; the six
// types with a partner support type keep it for a new partner. Partner, System
// and Other have no partner suggestion, but do have a "Who could help" label
// (whoCouldHelp).
const obstacleTypeToPartnerSuggestion: Record<ObstacleType, PartnerSuggestion | null> = {
  KNOWLEDGE: { supportType: 'MENTOR', label: whoCouldHelp('KNOWLEDGE') },
  SKILL: { supportType: 'TECHNICAL', label: whoCouldHelp('SKILL') },
  TIME: { supportType: 'COLLEAGUE', label: whoCouldHelp('TIME') },
  MONEY: { supportType: 'FINANCIAL', label: whoCouldHelp('MONEY') },
  MOTIVATION: { supportType: 'EMOTIONAL', label: whoCouldHelp('MOTIVATION') },
  DECISION: { supportType: 'ADVISOR', label: whoCouldHelp('DECISION') },
  PARTNER: null,
  SYSTEM: null,
  OTHER: null,
};

export function suggestPartnerFor(obstacleType: ObstacleType): PartnerSuggestion | null {
  return obstacleTypeToPartnerSuggestion[obstacleType];
}
