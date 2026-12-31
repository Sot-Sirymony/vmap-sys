import './SummaryStrip.css';
import type { ComponentType, SVGProps } from 'react';
import { tr } from '../../i18n/translate';

export type SummaryChipTone = 'neutral' | 'warning' | 'blocked' | 'critical' | 'positive';

export type SummaryChipItem = {
  key: string;
  label: string;
  count: number;
  /** An outline icon; decoration only, the word always shows (FR-143-14). */
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  tone?: SummaryChipTone;
  /** Toggles the matching filter; chips without onClick are informational. */
  onClick?: () => void;
  /** True while the matching filter is applied. */
  active?: boolean;
};

/** The first letter as a capital (FR-143-01). Khmer has no capitals and stays as it is. */
const capitalised = (text: string) => text.charAt(0).toLocaleUpperCase() + text.slice(1);

/**
 * FR-27.1 summary strip: the page's vital signs above the table, drawn as filter buttons (BRD 143). Pressing one
 * applies the matching filter; pressing again clears it. Zero-count chips disappear (except the total) so the strip
 * only ever names real work.
 */
export function SummaryStrip({ chips }: Readonly<{ chips: SummaryChipItem[] }>) {
  const shown = chips.filter((chip, index) => index === 0 || chip.count > 0 || chip.active);
  if (shown.length <= 1) {
    return null;
  }
  return (
    <div className="summary-strip" role="group" aria-label={tr('Summary filters')}>
      {shown.map(({ key, label, count, icon: Icon, tone = 'neutral', onClick, active }) => {
        const content = (
          <>
            <Icon aria-hidden="true" />
            <span className="summary-tag-label">{capitalised(tr(label))}</span>{' '}
            <b className="summary-tag-count">{count}</b>
          </>
        );
        return onClick ? (
          <button key={key} type="button" className="summary-tag" data-tone={tone} aria-pressed={Boolean(active)} onClick={onClick}>
            {content}
          </button>
        ) : (
          <span key={key} className="summary-tag" data-tone={tone}>
            {content}
          </span>
        );
      })}
    </div>
  );
}
