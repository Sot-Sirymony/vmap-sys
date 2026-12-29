import { tr } from '../../i18n/translate';

/** V135 (FR-135-07): a percentage the person sets, with its number beside it. */
export function ProgressSlider({ value, disabled, onChange }: Readonly<{ value: number; disabled: boolean; onChange: (percent: number) => void }>) {
  const percent = Math.round(value);
  return (
    <span className="record-slider">
      <input type="range" min={0} max={100} aria-label={tr('Progress %')} aria-valuetext={`${percent}%`} value={percent} disabled={disabled}
        onChange={(event) => onChange(Number(event.target.value))} />
      <span className="record-slider-value" aria-hidden>{percent}%</span>
    </span>
  );
}
