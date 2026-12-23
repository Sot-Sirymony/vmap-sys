import { useEffect, useState } from 'react';
import { listHelpers } from '../../api/helperApi';
import { listPartners } from '../../api/partnerApi';
import type { DraftGapHelper, Helper, ObstacleType, Partner } from '../../types/vision';
import { fits, nameKey, newKey } from './draftModel';

/** FR-76-07: the participant's own partners and Helper library, loaded once for the Steps stage. */
export type HelpChoices = { partners: Partner[]; helpers: Helper[]; failed: boolean };

const NOTHING: HelpChoices = { partners: [], helpers: [], failed: false };
const MOST = 500;
/** Shown before the user searches; the rest are a search away. */
const SHOWN = 8;

export function useHelpChoices(token: string): HelpChoices {
  const [choices, setChoices] = useState<HelpChoices>(NOTHING);
  useEffect(() => {
    if (!token) {
      return undefined;
    }
    let live = true;
    Promise.all([listPartners(token, 0, MOST), listHelpers(token, { size: MOST })])
      .then(([partners, helpers]) => live && setChoices({
        partners: partners.content.filter((partner) => !partner.archived && partner.status !== 'DECLINED'),
        helpers: helpers.content.filter((helper) => !helper.archived),
        failed: false,
      }))
      .catch(() => live && setChoices({ ...NOTHING, failed: true }));
    return () => {
      live = false;
    };
  }, [token]);
  return choices;
}

export const fromPartner = (partner: Partner): DraftGapHelper => ({
  key: newKey('h'), partnerId: partner.id, kind: 'PERSON', name: partner.name, role: partner.role ?? null,
});

export const fromHelper = (helper: Helper): DraftGapHelper => ({
  key: newKey('h'), helperId: helper.id, kind: helper.kind, name: helper.name, url: helper.linkUrl ?? null,
});

/**
 * The choices for one gap, in order: partners whose support type fits, then
 * library helpers of the gap's kind. A search looks through all of them by
 * name. A helper that stands for a partner is offered once, as the partner.
 */
export function choicesFor(choices: HelpChoices, kind: ObstacleType, search: string): DraftGapHelper[] {
  const find = nameKey(search);
  const partnerIds = new Set(choices.partners.map((partner) => partner.id));
  const partners = choices.partners.filter((partner) => (find
    ? nameKey(`${partner.name} ${partner.role ?? ''}`).includes(find) : fits(kind, partner.supportType)));
  const helpers = choices.helpers.filter((helper) => !(helper.partnerId && partnerIds.has(helper.partnerId))
    && (find ? nameKey(helper.name).includes(find) : helper.category === kind));
  return [...partners.map(fromPartner), ...helpers.map(fromHelper)].slice(0, find ? 20 : SHOWN);
}

/** FR-76-08: the partner or library helper that already has this name. */
export function sameName(choices: HelpChoices, name: string): DraftGapHelper | null {
  const key = nameKey(name);
  if (!key) {
    return null;
  }
  const partner = choices.partners.find((item) => nameKey(item.name) === key);
  if (partner) {
    return fromPartner(partner);
  }
  const helper = choices.helpers.find((item) => nameKey(item.name) === key);
  return helper ? fromHelper(helper) : null;
}
