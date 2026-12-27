import Tooltip from '@mui/material/Tooltip';
import { Mail, MessagesSquare } from 'lucide-react';
import { HelpersIcon, ObstaclesIcon, PartnersIcon, WeeklyReviewIcon } from '../common/concept-icons';
import { tr } from '../../i18n/translate';
import type { FollowUp, FollowUpSourceType } from '../../types/vision';
import { ICON_SIZE } from '../../design/sizes';
import { PlaceLink } from '../in-place/PlaceLink';
import { fromReviewWords } from '../reviews/reviewTime';

const ICONS = { OBSTACLE: ObstaclesIcon, OBSTACLE_HELPER: HelpersIcon, PARTNER: PartnersIcon, MESSAGE: Mail, CONTACT_POINT: MessagesSquare, REVIEW: WeeklyReviewIcon } as const;

/** V42: the kind of source in words, for labels and tooltips. */
export function sourceKindLabel(type: FollowUpSourceType): string {
  switch (type) {
    case 'OBSTACLE':
      return tr('Obstacle');
    case 'OBSTACLE_HELPER':
      return tr('Helper');
    case 'PARTNER':
      return tr('Partner');
    case 'CONTACT_POINT':
      return tr('Agreed point');
    case 'REVIEW':
      return tr('Review');
    default:
      return tr('Message');
  }
}

/** V42 (D-42-7): where the source opens. */
export function sourcePath(followUp: FollowUp): string {
  switch (followUp.sourceType) {
    case 'OBSTACLE':
      return `/obstacles?edit=${followUp.sourceId}`;
    case 'OBSTACLE_HELPER':
      return `/obstacles?edit=${followUp.parentId ?? ''}`;
    case 'PARTNER':
      return `/partners/${followUp.sourceId}`;
    case 'CONTACT_POINT':
      return followUp.partnerId ? `/partners/${followUp.partnerId}` : '/partners';
    case 'REVIEW':
      return followUp.reviewType === 'WEEKLY' ? `/reviews?type=WEEKLY&week=${followUp.reviewStart ?? ''}` : '/reviews/history';
    default:
      return '/communication';
  }
}

/** "From message: Ask Dr Lim for the dataset", with "(archived)" when the source is. */
export function sourceSentence(followUp: FollowUp): string {
  const archived = followUp.sourceArchived ? ` ${tr('(archived)')}` : '';
  if (followUp.sourceType === 'REVIEW') return fromReviewWords(followUp) + archived;
  return tr('From {kind}: {label}', { kind: sourceKindLabel(followUp.sourceType).toLowerCase(), label: followUp.sourceLabel }) + archived;
}

/**
 * V42 (D-42-7): a small icon on a board card or table row saying what a task or
 * step follows up on. The sentence is its accessible name and tooltip, and it
 * links to the source.
 */
export function FollowUpSourceIcon({ followUp }: { followUp: FollowUp }) {
  const Icon = ICONS[followUp.sourceType];
  const sentence = sourceSentence(followUp);
  return (
    <Tooltip title={sentence}>
      <PlaceLink to={sourcePath(followUp)} className="follow-up-source" aria-label={sentence}>
        <Icon size={ICON_SIZE.inline} aria-hidden />
      </PlaceLink>
    </Tooltip>
  );
}

/** V42 (D-42-7): "Created from" in words, with a link, for the record detail. */
export function FollowUpSourceLink({ followUp }: { followUp: FollowUp }) {
  const Icon = ICONS[followUp.sourceType];
  return (
    <span className="follow-up-source-line">
      <Icon size={ICON_SIZE.inline} aria-hidden />
      {followUp.sourceType !== 'REVIEW' && <span>{sourceKindLabel(followUp.sourceType)}:</span>}
      <PlaceLink to={sourcePath(followUp)}>{followUp.sourceType === 'REVIEW' ? fromReviewWords(followUp) : followUp.sourceLabel}</PlaceLink>
      {followUp.sourceArchived && <span className="record-panel-meta">{tr('(archived)')}</span>}
    </span>
  );
}
