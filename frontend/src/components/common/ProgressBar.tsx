import { tr } from '../../i18n/translate';
import LinearProgress from '@mui/material/LinearProgress';
import { progressTone } from '../../utils/progressTone';

/**
 * A progress bar. With `colored`, the bar takes the colour of its progress
 * level (red, orange, blue, green — see progressTone); otherwise it uses the
 * app's accent colour. `label` names it for a screen reader when the page has better words.
 */
export function ProgressBar({ value, colored = false, label }: { value: number; colored?: boolean; label?: string }) {
  const percent = Math.min(100, Math.max(0, value));
  return (
    <LinearProgress
      variant="determinate"
      value={percent}
      aria-label={label ?? tr('Progress {percent}%', { percent })}
      className={colored ? `progress-bar--${progressTone(percent)}` : undefined}
      sx={{ width: '100%', height: 7, borderRadius: 'var(--radius-pill)', '& .MuiLinearProgress-bar': { transition: 'transform var(--motion-slow) var(--motion-ease)' } }}
    />
  );
}
