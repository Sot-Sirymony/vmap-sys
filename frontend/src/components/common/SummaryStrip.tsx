import type { LucideIcon } from 'lucide-react';
import { useThemeSettings } from '../../context/ThemeModeContext';
import { ICON_SIZE } from '../../design/sizes';
import type { TagTone } from '../../design/tokens';
import { buttonsUseInter } from '../../theme';
import { tr } from '../../i18n/translate';
import './SummaryStrip.css';

export type SummaryChipTone = 'info' | 'warning' | 'blocked' | 'critical' | 'positive';

export type SummaryChipItem = {
  key: string;
  label: string;
  count: number;
  /** V143 (FR-143-14): decoration beside the word. See summaryIcons.ts. */
  icon: LucideIcon;
  tone?: SummaryChipTone;
  /** Toggles the matching filter; chips without onClick are informational. */
  onClick?: () => void;
  /** True while the matching filter is applied. */
  active?: boolean;
};

/** Blocked is rose, as on its label and bar (DESIGN.md); amber means Waiting. */
const TONES: Record<SummaryChipTone, TagTone> = { info: 'blue', warning: 'amber', blocked: 'rose', critical: 'red', positive: 'green' };

/** D-143-2: Inter in Modern with its default accent; a font the person chose, and other styles, keep theirs. */
function useInter() {
  const { settings } = useThemeSettings();
  return (settings.interfaceStyle ?? 'modern') === 'modern' && !settings.highContrast && (settings.accent ?? 'blue') === 'blue'
    && buttonsUseInter(settings.fontFamily);
}

/**
 * FR-27.1 summary strip: the page's vital signs above the table. V143: each is a filter button with an icon, a label and
 * its count, "Without dreams 4". Pressing one applies the matching filter; pressing it again clears it. Tags with 0
 * disappear (except the total) so the strip only ever names real work.
 */
export function SummaryStrip({ chips }: Readonly<{ chips: SummaryChipItem[] }>) {
  const inter = useInter();
  const shown = chips.filter((chip, index) => index === 0 || chip.count > 0 || chip.active);
  if (shown.length <= 1) {
    return null;
  }
  return (
    <div className="summary-strip">
      <div className={`summary-tags${inter ? ' summary-tags--inter' : ''}`} role="group" aria-label={tr('Quick filters')}>
        {shown.map(({ key, label, count, icon: Icon, tone = 'info', onClick, active }) => {
          const className = `summary-tag summary-tag--${TONES[tone]}`;
          const content = (
            <>
              <Icon size={ICON_SIZE.tag} strokeWidth={1.9} aria-hidden="true" />
              <span className="summary-tag__label">{tr(label)}</span>{' '}
              <span className="summary-tag__count">{count}</span>
            </>
          );
          return onClick
            ? <button key={key} type="button" className={className} aria-pressed={Boolean(active)} onClick={onClick}>{content}</button>
            : <span key={key} className={className}>{content}</span>;
        })}
      </div>
    </div>
  );
}
