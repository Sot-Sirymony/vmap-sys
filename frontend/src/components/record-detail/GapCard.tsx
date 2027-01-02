import { ChevronRight, Lightbulb } from 'lucide-react';
import { ICON_SIZE } from '../../design/sizes';
import { tr } from '../../i18n/translate';
import type { ObstacleType } from '../../types/vision';
import { obstacleTypeLabels } from '../../utils/enumLabels';
import { suggestPartnerFor } from '../../utils/partnerSuggestion';
import { Button } from '../common/Button';

/** V135 (FR-135-06): a step that still needs something says so in the main column, and leads to the fields about it. */
export function GapCard({ gapKind, onReview }: Readonly<{ gapKind: ObstacleType; onReview: () => void }>) {
  const helper = suggestPartnerFor(gapKind);
  return (
    <div className="record-gap">
      <span className="record-gap-icon"><Lightbulb size={ICON_SIZE.control} aria-hidden /></span>
      <div>
        <strong>{tr('{kind} needed', { kind: obstacleTypeLabels[gapKind] })}</strong>
        {helper && <p>{tr('Suggested helper: {helper}', { helper: helper.label })}</p>}
      </div>
      <Button type="button" variant="text" endIcon={<ChevronRight size={ICON_SIZE.inline} aria-hidden />} onClick={onReview}>{tr('Review gap')}</Button>
    </div>
  );
}
