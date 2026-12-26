import { TriangleAlert } from 'lucide-react';
import { ICON_SIZE } from '../../design/sizes';
import type { PriorityLevel } from '../../design/tokens';

const BARS: Record<Exclude<PriorityLevel, 'critical'>, number> = { low: 1, medium: 2, high: 3 };

/** V123 (FR-123-07): one, two or three bars, or a warning triangle for Critical. */
export function PriorityIcon({ level }: Readonly<{ level: PriorityLevel }>) {
  if (level === 'critical') {
    return <TriangleAlert size={ICON_SIZE.control} strokeWidth={2} aria-hidden="true" />;
  }
  return (
    <svg width={ICON_SIZE.control} height={ICON_SIZE.control} viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" data-bars={BARS[level]}>
      {[{ x: 1, y: 10, height: 5 }, { x: 6, y: 6, height: 9 }, { x: 11, y: 2, height: 13 }].map((bar, index) => (
        <rect key={bar.x} x={bar.x} y={bar.y} width="3.5" height={bar.height} rx="1" opacity={index < BARS[level] ? 1 : 0.22} />
      ))}
    </svg>
  );
}
