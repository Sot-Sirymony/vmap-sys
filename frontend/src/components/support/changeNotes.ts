import { stageChoices } from '../../utils/growthContent';
import type { PartnerStatus } from '../../types/vision';
import { tr } from '../../i18n/translate';
import type { MessageSentResult } from '../../types/vision';
import { communicationStatusLabels } from '../../utils/enumLabels';
import { HELP_STATUS_LABELS } from '../../utils/helperCategories';

/**
 * V48 (FR-48-14): one line naming every status that changed because of
 * another record, e.g. "Message marked Sent. Dr Lina Chan is now Contacted."
 */
export function changeNote(changes: MessageSentResult['changes']): string {
  return changes.map((change) => {
    if (change.kind === 'MESSAGE') {
      return tr('Message marked {status}.', { status: communicationStatusLabels[change.to as keyof typeof communicationStatusLabels] ?? change.to });
    }
    const status = change.kind === 'HELPER'
      ? HELP_STATUS_LABELS[change.to as keyof typeof HELP_STATUS_LABELS] ?? change.to
      : stageChoices()[change.to as PartnerStatus] ?? change.to;
    return tr('{name} is now {status}.', { name: change.name ?? '', status });
  }).join(' ');
}
