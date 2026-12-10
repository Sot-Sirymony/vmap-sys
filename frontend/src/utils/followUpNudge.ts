import type { FollowUp } from '../types/vision';
import { tr } from '../i18n/translate';

type ShowToast = (message: string, options?: { action?: { label: string; onClick: () => void }; duration?: number }) => void;

/**
 * V42 (D-42-4, Q-42-1): when a task or step that acts on an obstacle is
 * completed, ask — never decide — whether the obstacle is resolved. The flag
 * opens the obstacle, where resolving asks for its root cause (V19), so every
 * existing rule still runs. It stays until closed, because it has an action.
 */
export function nudgeObstacleAfterComplete(followUp: FollowUp | undefined, showToast: ShowToast, open: (path: string) => void) {
  if (!followUp || followUp.sourceType !== 'OBSTACLE' || followUp.sourceArchived) {
    return;
  }
  showToast(tr('Done. Is the obstacle "{title}" resolved?', { title: followUp.sourceLabel }), {
    action: { label: tr('Review obstacle'), onClick: () => open(`/obstacles?edit=${followUp.sourceId}`) },
  });
}
