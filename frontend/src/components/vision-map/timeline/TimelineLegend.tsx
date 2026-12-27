import type { ReactNode } from 'react';
import { CircleCheck, ClipboardCheck, Diamond, Flag, Mail, type LucideIcon } from 'lucide-react';
import { useI18n } from '../../../i18n/I18nContext';
import { MARKER_TYPES, type TimelineMarkerType } from '../../../utils/timeline';
import { ICON_SIZE } from '../../../design/sizes';
import { TONE_ICON, type BarTone } from './barLook';

export const MARKER_INFO: Record<TimelineMarkerType, { icon: LucideIcon; label: string; colour: string }> = {
  commitment: { icon: Flag, label: 'Commitment start', colour: 'var(--progress-done)' },
  milestone: { icon: Diamond, label: 'Milestones', colour: 'var(--moonshot-fg)' },
  review: { icon: ClipboardCheck, label: 'Reviews', colour: 'var(--progress-high)' },
  'follow-up': { icon: Mail, label: 'Follow-ups', colour: 'var(--progress-mid-text)' },
};

const TONES: [BarTone, string][] = [
  ['dream', 'Dream'], ['goal', 'Goal'], ['step', 'Step'], ['task', 'Task'], ['done', 'Completed'], ['waiting', 'Waiting'], ['blocked', 'Blocked'],
];

/** V124 (FR-124-20): the colours of the bars, always in one line below the calendar. */
export function ColourLine() {
  const { t } = useI18n();
  return (
    <ul className="vm-colours" aria-label={t('What the colours mean')}>
      {TONES.map(([tone, label]) => {
        const Icon = TONE_ICON[tone];
        return (
          <li key={tone}>
            <span className={`vm-legend__swatch vm-tone--${tone}`} aria-hidden="true">{Icon && <Icon size={ICON_SIZE.inline} strokeWidth={2.5} />}</span>
            {t(label)}
          </li>
        );
      })}
      <li><span className="vm-legend__swatch vm-legend__swatch--overdue" aria-hidden="true" />{t('Late')}</li>
    </ul>
  );
}

/**
 * What the other signs mean (TL-FR-14), one click away in View and printed
 * with the calendar. V49 (FR-49-06): red means late and nothing else.
 */
export function TimelineLegend({ showBusy }: Readonly<{ showBusy: boolean }>) {
  const { t } = useI18n();
  return (
    <ul className="vm-timeline__legend" aria-label={t('Legend')}>
      <LegendItem swatch={<span className="vm-legend__swatch vm-legend__swatch--part" />}>{t('Darker part: how much is done')}</LegendItem>
      <LegendItem swatch={<span className="vm-legend__swatch vm-legend__swatch--dashed" />}>{t('Dashed end: date worked out, not entered')}</LegendItem>
      <LegendItem swatch={<span className="vm-legend__swatch vm-legend__swatch--hatched" />}>{t('Hatched: runs past what it belongs to')}</LegendItem>
      <LegendItem swatch={<span className="vm-legend__swatch vm-legend__swatch--overdue" />}>{t('Red end and "Late": past its date, not completed')}</LegendItem>
      <LegendItem swatch={<span className="vm-legend__swatch vm-legend__swatch--today" />}>{t('Line through all rows: today')}</LegendItem>
      <LegendItem swatch={<CircleCheck size={ICON_SIZE.inline} style={{ color: 'var(--level-done-edge)' }} />}>{t('Check: the day a task was really completed')}</LegendItem>
      {MARKER_TYPES.map((type) => {
        const { icon: Icon, colour, label } = MARKER_INFO[type];
        return <LegendItem key={type} swatch={<Icon size={ICON_SIZE.inline} style={{ color: colour }} />}>{t(label)}</LegendItem>;
      })}
      {showBusy && <LegendItem swatch={<span className="vm-legend__swatch vm-legend__swatch--busy" />}>{t('Busy band: unfinished goals, steps and tasks in each period')}</LegendItem>}
    </ul>
  );
}

function LegendItem({ swatch, children }: Readonly<{ swatch: ReactNode; children: ReactNode }>) {
  return <li><span className="vm-legend__sign" aria-hidden="true">{swatch}</span>{children}</li>;
}
