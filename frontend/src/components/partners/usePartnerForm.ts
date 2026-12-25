import { useMemo, useState } from 'react';
import type { OfferType, Partner, PartnerMotivator, PartnerRequest, PartnerStatus, PartnerSupportType, WorkStyleArchetype } from '../../types/vision';
import { INTEGRITY_CHECKLIST_QUESTIONS, type IntegrityFlagKey } from '../../utils/enumLabels';

// Unticked by default: "no concerns flagged" is the common case.
const EMPTY_INTEGRITY_FLAGS: Record<IntegrityFlagKey, boolean> = {
  flagDishonesty: false,
  flagAnger: false,
  flagPoorJudgment: false,
  flagOutsizedReward: false,
  flagFlatteryPressure: false,
  flagGossip: false,
  flagDisregardBoundaries: false,
};

export const SUPPORT_TYPES: PartnerSupportType[] = ['MENTOR', 'EXPERT', 'ADVISOR', 'COLLEAGUE', 'FINANCIAL', 'TECHNICAL', 'EMOTIONAL', 'OTHER'];

const TEXT_FIELDS = [
  'name', 'role', 'organization', 'email', 'phone', 'strength', 'notes', 'riskOverrideNote', 'brings', 'iOffer',
  'relatedVisionAreaId', 'relatedDreamId', 'relatedGoalId', 'relatedStepId', 'relatedTaskId',
] as const;
export type PartnerTextField = typeof TEXT_FIELDS[number];
type PartnerText = Record<PartnerTextField, string>;
const EMPTY: PartnerText = Object.fromEntries(TEXT_FIELDS.map((field) => [field, ''])) as PartnerText;

/** V48 (FR-48-07): the fields behind More about them; filled ones open it. */
export const MORE_ABOUT_FIELDS: PartnerTextField[] = [
  'strength', 'notes', 'relatedVisionAreaId', 'relatedDreamId', 'relatedGoalId', 'relatedStepId', 'relatedTaskId',
];

function optionalNumber(value: string) {
  return value ? Number(value) : undefined;
}

function text(value: string | number | null | undefined): string {
  return value === null || value === undefined ? '' : String(value);
}

/** The Partners form's state, with load, reset and the request it saves. */
export function usePartnerForm() {
  const [values, setValues] = useState<PartnerText>(EMPTY);
  const [supportType, setSupportType] = useState<PartnerSupportType>('MENTOR');
  const [offerType, setOfferType] = useState<OfferType | ''>('');
  const [status, setStatus] = useState<PartnerStatus>('TO_CONTACT');
  const [primaryMotivator, setPrimaryMotivator] = useState<PartnerMotivator | ''>('');
  const [workStyleType, setWorkStyleType] = useState<WorkStyleArchetype | ''>('');
  const [integrityFlags, setIntegrityFlags] = useState<Record<IntegrityFlagKey, boolean>>(EMPTY_INTEGRITY_FLAGS);
  // Null until the partner being edited has passed the integrity check (or when creating one): the checklist shows
  // only then, and once vetted it never shows again.
  const [vettedAt, setVettedAt] = useState<string | null>(null);

  const set = (field: PartnerTextField) => (value: string) => setValues((current) => ({ ...current, [field]: value }));

  // The checklist applies the first time a financial or technical partner moves to Active.
  const showIntegrityChecklist = !vettedAt && status === 'ACTIVE' && (supportType === 'FINANCIAL' || supportType === 'TECHNICAL');
  const flagged = INTEGRITY_CHECKLIST_QUESTIONS.some((question) => integrityFlags[question.key]);
  const hasMoreAbout = MORE_ABOUT_FIELDS.some((field) => values[field].trim()) || Boolean(offerType || primaryMotivator || workStyleType);

  function load(partner: Partner) {
    setValues({
      ...EMPTY,
      ...Object.fromEntries(TEXT_FIELDS.map((field) => [field, text(partner[field as keyof Partner] as string | number | null)])),
    } as PartnerText);
    setSupportType(partner.supportType);
    setOfferType(partner.offerType ?? '');
    setStatus(partner.status);
    setPrimaryMotivator(partner.primaryMotivator ?? '');
    setWorkStyleType(partner.workStyleType ?? '');
    setIntegrityFlags({
      flagDishonesty: Boolean(partner.flagDishonesty),
      flagAnger: Boolean(partner.flagAnger),
      flagPoorJudgment: Boolean(partner.flagPoorJudgment),
      flagOutsizedReward: Boolean(partner.flagOutsizedReward),
      flagFlatteryPressure: Boolean(partner.flagFlatteryPressure),
      flagGossip: Boolean(partner.flagGossip),
      flagDisregardBoundaries: Boolean(partner.flagDisregardBoundaries),
    });
    setVettedAt(partner.vettedAt ?? null);
  }

  function reset() {
    setValues(EMPTY);
    setSupportType('MENTOR');
    setOfferType('');
    setStatus('TO_CONTACT');
    setPrimaryMotivator('');
    setWorkStyleType('');
    setIntegrityFlags(EMPTY_INTEGRITY_FLAGS);
    setVettedAt(null);
  }

  /** After a save: the person's own details clear; the type, status and links stay for "Save and add another". */
  function clearAfterSave() {
    setValues((current) => ({
      ...EMPTY,
      relatedVisionAreaId: current.relatedVisionAreaId, relatedDreamId: current.relatedDreamId, relatedGoalId: current.relatedGoalId,
      relatedStepId: current.relatedStepId, relatedTaskId: current.relatedTaskId,
    }));
    setPrimaryMotivator('');
    setIntegrityFlags(EMPTY_INTEGRITY_FLAGS);
    setWorkStyleType('');
  }

  function toRequest(): PartnerRequest {
    return {
      name: values.name,
      role: values.role,
      organization: values.organization,
      email: values.email || undefined,
      phone: values.phone || undefined,
      strength: values.strength,
      supportType,
      offerType: offerType || undefined,
      status,
      relatedVisionAreaId: optionalNumber(values.relatedVisionAreaId),
      relatedDreamId: optionalNumber(values.relatedDreamId),
      relatedGoalId: optionalNumber(values.relatedGoalId),
      relatedStepId: optionalNumber(values.relatedStepId),
      relatedTaskId: optionalNumber(values.relatedTaskId),
      notes: values.notes,
      primaryMotivator: primaryMotivator || undefined,
      ...integrityFlags,
      riskOverrideNote: values.riskOverrideNote || undefined,
      workStyleType: workStyleType || undefined,
      // V66 (GS-FR-21): what they bring and what I offer; blank clears.
      brings: values.brings,
      iOffer: values.iOffer,
    };
  }

  /** V98 (FR-98-13): what an unfinished form keeps for this tab. */
  const kept = useMemo(() => ({ values, supportType, offerType, status, primaryMotivator, workStyleType, integrityFlags }),
    [values, supportType, offerType, status, primaryMotivator, workStyleType, integrityFlags]);

  function restoreKept(draft: typeof kept) {
    setValues({ ...EMPTY, ...draft.values });
    setSupportType(draft.supportType);
    setOfferType(draft.offerType);
    setStatus(draft.status);
    setPrimaryMotivator(draft.primaryMotivator);
    setWorkStyleType(draft.workStyleType);
    setIntegrityFlags(draft.integrityFlags);
  }

  return {
    kept, restoreKept, values, set, supportType, setSupportType, offerType, setOfferType, status, setStatus, primaryMotivator, setPrimaryMotivator,
    workStyleType, setWorkStyleType, integrityFlags, setIntegrityFlags, showIntegrityChecklist, flagged, hasMoreAbout,
    load, reset, clearAfterSave, toRequest,
  };
}

export type PartnerForm = ReturnType<typeof usePartnerForm>;

/** The full update a board move sends (there is no status PATCH for partners). */
export function partnerRequestFrom(partner: Partner, status: PartnerStatus): PartnerRequest {
  return {
    name: partner.name,
    role: partner.role,
    organization: partner.organization,
    email: partner.email,
    phone: partner.phone,
    strength: partner.strength,
    supportType: partner.supportType,
    offerType: partner.offerType ?? undefined,
    relatedVisionAreaId: partner.relatedVisionAreaId,
    relatedDreamId: partner.relatedDreamId,
    relatedGoalId: partner.relatedGoalId,
    relatedStepId: partner.relatedStepId,
    relatedTaskId: partner.relatedTaskId,
    status,
    notes: partner.notes,
    primaryMotivator: partner.primaryMotivator ?? undefined,
    flagDishonesty: partner.flagDishonesty,
    flagAnger: partner.flagAnger,
    flagPoorJudgment: partner.flagPoorJudgment,
    flagOutsizedReward: partner.flagOutsizedReward,
    flagFlatteryPressure: partner.flagFlatteryPressure,
    flagGossip: partner.flagGossip,
    flagDisregardBoundaries: partner.flagDisregardBoundaries,
    riskOverrideNote: partner.riskOverrideNote,
    workStyleType: partner.workStyleType ?? undefined,
    brings: partner.brings ?? undefined,
    iOffer: partner.iOffer ?? undefined,
  };
}
