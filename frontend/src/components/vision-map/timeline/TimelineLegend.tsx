import type { ReactNode } from 'react';
import { Ban, CircleCheck, ClipboardCheck, Diamond, Flag, Mail, type LucideIcon } from 'lucide-react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { useI18n } from '../../../i18n/I18nContext';
import { MARKER_TYPES, type TimelineMarkerType } from '../../../utils/timeline';
import { progressToneLegend } from '../../../utils/progressTone';
import { ICON_SIZE } from '../../../design/sizes';

export const MARKER_INFO: Record<TimelineMarkerType, { icon: LucideIcon; label: string; colour: string }> = {
  commitment: { icon: Flag, label: 'Commitment start', colour: 'var(--progress-done)' },
  milestone: { icon: Diamond, label: 'Milestones', colour: 'var(--moonshot-fg, #6b4fbb)' },
  review: { icon: ClipboardCheck, label: 'Reviews', colour: 'var(--progress-high)' },
  'follow-up': { icon: Mail, label: 'Follow-ups', colour: 'var(--progress-mid-text)' },
};

/**
 * What the bars' colours and marks mean (TL-FR-14). V49 (FR-49-06): red means
 * late and nothing else; the today line has its own colour and label. The
 * legend is one click away in View options, and printed with the chart.
 */
export function TimelineLegend({ blockedColour, showBusy }: { blockedColour: string; showBusy: boolean }) {
  const { t } = useI18n();
  return (
    <Box className="vm-timeline__legend" sx={{ display: 'grid', gap: 1, gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', border: 1, borderColor: 'divider', borderRadius: 'var(--style-radius-control)', p: 1.5 }}>
      {progressToneLegend().map((tone) => (
        <LegendItem key={tone.tone} swatch={<span className="vm-legend__swatch" style={{ background: `var(--progress-${tone.tone})` }} />}>
          {t('Filled part: {label} ({range})', { label: t(tone.label), range: tone.range })}
        </LegendItem>
      ))}
      <LegendItem swatch={<span className="vm-legend__swatch vm-legend__swatch--dashed" />}>{t('Dashed end: date worked out, not entered')}</LegendItem>
      <LegendItem swatch={<span className="vm-legend__swatch vm-legend__swatch--hatched" />}>{t('Hatched: runs past what it belongs to')}</LegendItem>
      <LegendItem swatch={<span className="vm-legend__swatch vm-legend__swatch--overdue" />}>{t('Red end and "Late": past its date, not completed')}</LegendItem>
      <LegendItem swatch={<Ban size={ICON_SIZE.inline} aria-hidden="true" style={{ color: blockedColour }} />}>{t('Blocked')}</LegendItem>
      <LegendItem swatch={<span className="vm-legend__swatch vm-legend__swatch--today" />}>{t('Line marked "Today": today')}</LegendItem>
      <LegendItem swatch={<CircleCheck size={ICON_SIZE.inline} aria-hidden="true" style={{ color: 'var(--progress-done)' }} />}>{t('Check: the day a task was really completed')}</LegendItem>
      {MARKER_TYPES.map((type) => {
        const Icon = MARKER_INFO[type].icon;
        return (
          <LegendItem key={type} swatch={<Icon size={ICON_SIZE.inline} aria-hidden="true" style={{ color: MARKER_INFO[type].colour }} />}>
            {t(MARKER_INFO[type].label)}
          </LegendItem>
        );
      })}
      {showBusy && <LegendItem swatch={<span className="vm-legend__swatch vm-legend__swatch--busy" />}>{t('Busy band: unfinished goals, steps and tasks in each period')}</LegendItem>}
    </Box>
  );
}

function LegendItem({ swatch, children }: { swatch: ReactNode; children: ReactNode }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
      <Box sx={{ width: 28, display: 'flex', justifyContent: 'center', flex: 'none' }}>{swatch}</Box>
      <Typography variant="caption">{children}</Typography>
    </Box>
  );
}
