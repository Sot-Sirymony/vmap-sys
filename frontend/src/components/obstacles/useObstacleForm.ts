import { useMemo, useState } from 'react';
import type { BlockedTask, ExpectationAgreement, Obstacle, ObstacleHelperLink, ObstacleRequest, ObstacleStatus, ObstacleType, Severity } from '../../types/vision';
import { EMPTY_CONFLICT_CHECKLIST_ANSWERS, type ConflictChecklistKey } from '../../utils/enumLabels';

export const OBSTACLE_TYPES: ObstacleType[] = ['KNOWLEDGE', 'SKILL', 'TIME', 'MONEY', 'MOTIVATION', 'PARTNER', 'SYSTEM', 'DECISION', 'OTHER'];
export const SEVERITIES: Severity[] = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
export const OBSTACLE_STATUSES: ObstacleStatus[] = ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'ACCEPTED'];

/** The text fields of the obstacle form, all strings so one setter serves them. */
const TEXT_FIELDS = [
  'title', 'description', 'solution', 'rootCause', 'creativeAlternatives', 'letterRank',
  'conflictIncident', 'conflictCost', 'conflictOtherPerspective', 'conflictLesson', 'conflictPrivateNote', 'conflictNextAction',
  'conflictExpectation', 'criticismOverstated', 'criticismDelivery', 'criticismSubstance',
  'relatedDreamId', 'relatedGoalId', 'relatedStepId', 'relatedTaskId',
] as const;
export type ObstacleTextField = typeof TEXT_FIELDS[number];
type TextValues = Record<ObstacleTextField, string>;

const EMPTY_TEXT = Object.fromEntries(TEXT_FIELDS.map((field) => [field, ''])) as TextValues;

/** The conflict and criticism fields: filled ones open the Conflict section (FR-48-05). */
export const CONFLICT_FIELDS: ObstacleTextField[] = [
  'conflictIncident', 'conflictCost', 'conflictOtherPerspective', 'conflictLesson', 'conflictPrivateNote', 'conflictNextAction',
  'conflictExpectation', 'criticismOverstated', 'criticismDelivery', 'criticismSubstance',
];

/** The fields under More details (FR-48-05): filled ones open it when editing. */
export const MORE_DETAIL_FIELDS: ObstacleTextField[] = ['description', 'solution', 'rootCause', 'creativeAlternatives', 'letterRank'];

/**
 * The obstacle form's state (split out of ObstaclesPage, NFR-48-06). It holds
 * every field the form has always had; the request it builds is unchanged.
 */
export function useObstacleForm() {
  const [text, setText] = useState<TextValues>(EMPTY_TEXT);
  const [obstacleType, setObstacleType] = useState<ObstacleType>('KNOWLEDGE');
  const [severity, setSeverity] = useState<Severity>('MEDIUM');
  const [status, setStatus] = useState<ObstacleStatus>('OPEN');
  const [helperLinks, setHelperLinks] = useState<ObstacleHelperLink[]>([]);
  const [expectationAgreed, setExpectationAgreed] = useState<ExpectationAgreement | ''>('');
  // FR-61.2: set once "Release this expectation" has been used for the obstacle being edited.
  const [expectationReleasedAt, setExpectationReleasedAt] = useState<string | null>(null);
  const [checklist, setChecklist] = useState<Record<ConflictChecklistKey, boolean | null>>(EMPTY_CONFLICT_CHECKLIST_ANSWERS);

  const set = (field: ObstacleTextField) => (value: string) => setText((current) => ({ ...current, [field]: value }));

  function reset() {
    setText(EMPTY_TEXT);
    setObstacleType('KNOWLEDGE');
    setSeverity('MEDIUM');
    setStatus('OPEN');
    setHelperLinks([]);
    setExpectationAgreed('');
    setExpectationReleasedAt(null);
    setChecklist(EMPTY_CONFLICT_CHECKLIST_ANSWERS);
  }

  /** After a save the text and conflict answers clear; the type, severity, status and place stay for the next one. */
  function clearAfterSave() {
    setText((current) => ({ ...EMPTY_TEXT, relatedDreamId: current.relatedDreamId, relatedGoalId: current.relatedGoalId,
      relatedStepId: current.relatedStepId, relatedTaskId: current.relatedTaskId }));
    setHelperLinks([]);
    setExpectationAgreed('');
    setExpectationReleasedAt(null);
    setChecklist(EMPTY_CONFLICT_CHECKLIST_ANSWERS);
  }

  function load(obstacle: Obstacle) {
    const id = (value?: number | null) => (value ? String(value) : '');
    setText({
      title: obstacle.title, description: obstacle.description ?? '', solution: obstacle.solution ?? '',
      rootCause: obstacle.rootCause ?? '', creativeAlternatives: obstacle.creativeAlternatives ?? '', letterRank: obstacle.letterRank ?? '',
      conflictIncident: obstacle.conflictIncident ?? '', conflictCost: obstacle.conflictCost ?? '',
      conflictOtherPerspective: obstacle.conflictOtherPerspective ?? '', conflictLesson: obstacle.conflictLesson ?? '',
      conflictPrivateNote: obstacle.conflictPrivateNote ?? '', conflictNextAction: obstacle.conflictNextAction ?? '',
      conflictExpectation: obstacle.conflictExpectation ?? '', criticismOverstated: obstacle.criticismOverstated ?? '',
      criticismDelivery: obstacle.criticismDelivery ?? '', criticismSubstance: obstacle.criticismSubstance ?? '',
      relatedDreamId: id(obstacle.relatedDreamId), relatedGoalId: id(obstacle.relatedGoalId),
      relatedStepId: id(obstacle.relatedStepId), relatedTaskId: id(obstacle.relatedTaskId),
    });
    setObstacleType(obstacle.obstacleType);
    setSeverity(obstacle.severity);
    setStatus(obstacle.status);
    setHelperLinks(obstacle.helpers ?? []);
    setExpectationAgreed(obstacle.conflictExpectationAgreed ?? '');
    setExpectationReleasedAt(obstacle.expectationReleasedAt ?? null);
    setChecklist({
      conflictNoCharacterAttacks: obstacle.conflictNoCharacterAttacks ?? null,
      conflictStayedOnIncident: obstacle.conflictStayedOnIncident ?? null,
      conflictNoThreatsOrSarcasm: obstacle.conflictNoThreatsOrSarcasm ?? null,
      conflictDefinedWinWin: obstacle.conflictDefinedWinWin ?? null,
    });
  }

  /** V15 (AH-FR-39): the create form filled from a Blocked task and its blocker reason. */
  function fillFromTask(task: BlockedTask) {
    reset();
    setText({ ...EMPTY_TEXT, title: task.title, description: task.blockerReason, relatedTaskId: String(task.id),
      relatedStepId: task.stepId ? String(task.stepId) : '', relatedGoalId: task.goalId ? String(task.goalId) : '',
      relatedDreamId: task.dreamId ? String(task.dreamId) : '' });
  }

  /**
   * V17 BL-FR-02: with a step or task the server works out the goal and dream.
   * Without one (an exempt partner conflict, or an older obstacle left as it
   * was) the stored dream and goal are sent back unchanged (BL-FR-06).
   */
  function toRequest(): ObstacleRequest {
    const anchored = Boolean(text.relatedStepId || text.relatedTaskId);
    const number = (value: string) => (value ? Number(value) : undefined);
    return {
      relatedDreamId: anchored ? undefined : number(text.relatedDreamId),
      relatedGoalId: anchored ? undefined : number(text.relatedGoalId),
      relatedStepId: number(text.relatedStepId),
      relatedTaskId: number(text.relatedTaskId),
      title: text.title,
      description: text.description,
      obstacleType,
      severity,
      letterRank: text.letterRank || undefined,
      solution: text.solution,
      rootCause: text.rootCause,
      creativeAlternatives: text.creativeAlternatives,
      conflictIncident: text.conflictIncident,
      conflictCost: text.conflictCost,
      conflictOtherPerspective: text.conflictOtherPerspective,
      conflictLesson: text.conflictLesson,
      conflictPrivateNote: text.conflictPrivateNote,
      conflictNextAction: text.conflictNextAction,
      conflictExpectation: text.conflictExpectation,
      conflictExpectationAgreed: expectationAgreed || undefined,
      conflictNoCharacterAttacks: checklist.conflictNoCharacterAttacks ?? undefined,
      conflictStayedOnIncident: checklist.conflictStayedOnIncident ?? undefined,
      conflictNoThreatsOrSarcasm: checklist.conflictNoThreatsOrSarcasm ?? undefined,
      conflictDefinedWinWin: checklist.conflictDefinedWinWin ?? undefined,
      criticismOverstated: text.criticismOverstated,
      criticismDelivery: text.criticismDelivery,
      criticismSubstance: text.criticismSubstance,
      helpers: helperLinks.map((link) => ({ helperId: link.helperId, helpStatus: link.helpStatus, note: link.note?.trim() || null })),
      status,
    };
  }

  /**
   * V15 (AH-FR-05): what the page assistant reads. The private "your own
   * reaction" note is never read here (section B, AH-FR-40).
   */
  function read() {
    const { conflictPrivateNote: _private, letterRank: _rank, ...shared } = text;
    return { ...shared, obstacleType, severity, status, helperCount: String(helperLinks.length) };
  }

  /** V15 (AH-FR-06): a card fills one field. */
  function apply(field: string, value: string) {
    const fillable: ObstacleTextField[] = ['title', 'description', 'solution', 'rootCause', 'creativeAlternatives', 'criticismSubstance',
      'conflictOtherPerspective', 'conflictNextAction'];
    if (field === 'obstacleType' && (OBSTACLE_TYPES as string[]).includes(value)) {
      setObstacleType(value as ObstacleType);
    } else if (field === 'severity' && (SEVERITIES as string[]).includes(value)) {
      setSeverity(value as Severity);
    } else if ((fillable as string[]).includes(field)) {
      set(field as ObstacleTextField)(value);
    }
  }

  /** V98 (FR-98-13): what an unfinished form keeps for this tab. The private "your own reaction" note never goes into it (V71). */
  const kept = useMemo(() => {
    const { conflictPrivateNote: _private, ...shared } = text;
    return { text: shared, obstacleType, severity, status, helperLinks, expectationAgreed, checklist };
  }, [text, obstacleType, severity, status, helperLinks, expectationAgreed, checklist]);

  function restoreKept(draft: typeof kept) {
    setText((current) => ({ ...current, ...draft.text }));
    setObstacleType(draft.obstacleType);
    setSeverity(draft.severity);
    setStatus(draft.status);
    setHelperLinks(draft.helperLinks);
    setExpectationAgreed(draft.expectationAgreed);
    setChecklist(draft.checklist);
  }

  return {
    kept, restoreKept, text, set, obstacleType, setObstacleType, severity, setSeverity, status, setStatus, helperLinks, setHelperLinks,
    expectationAgreed, setExpectationAgreed, expectationReleasedAt, setExpectationReleasedAt, checklist, setChecklist,
    reset, clearAfterSave, load, fillFromTask, toRequest, read, apply,
  };
}

export type ObstacleForm = ReturnType<typeof useObstacleForm>;
