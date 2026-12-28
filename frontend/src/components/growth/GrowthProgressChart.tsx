import { useState } from 'react';
import Box from '@mui/material/Box';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip as RechartsTooltip, XAxis, YAxis } from 'recharts';
import { useIsPhone } from '../../hooks/useScreenSize';
import { useI18n } from '../../i18n/I18nContext';
import { ChartTooltipContent } from '../dashboard/ChartTooltipContent';
import { useChartTheme } from '../dashboard/charts/chartTheme';
import type { GrowthWeek } from './growthWeeks';
import { PROGRESS_LINES, type ProgressLine } from './progressLines';

/** V102 (FR-102-19): a mark of its own for each line, so they do not differ by colour alone. */
function Mark({ shape, x, y, color }: Readonly<{ shape: ProgressLine['shape']; x: number; y: number; color: string }>) {
  if (shape === 'square') return <rect x={x - 3.5} y={y - 3.5} width={7} height={7} fill={color} />;
  if (shape === 'triangle') return <path d={`M${x} ${y - 4.5}L${x + 4.5} ${y + 3.5}L${x - 4.5} ${y + 3.5}Z`} fill={color} />;
  return <circle cx={x} cy={y} r={3.5} fill={color} />;
}

/**
 * The Dashboard's one progress chart (V67 GW-FR-12, V102 D-102-5): steps and
 * tasks done for each of 12 weeks. The names under it are buttons that hide or
 * show a line (V89, FR-89-18); on a phone the axis names every third week.
 */
export function GrowthProgressChart({ weeks }: Readonly<{ weeks: GrowthWeek[] }>) {
  const { t } = useI18n();
  const theme = useChartTheme();
  const phone = useIsPhone();
  const [hidden, setHidden] = useState<string[]>([]);
  const toggle = (key: string) => setHidden((current) => (current.includes(key) ? current.filter((item) => item !== key) : [...current, key]));
  const shownLines = PROGRESS_LINES.filter((line) => !hidden.includes(line.key));
  const everyThird = weeks.filter((_, index) => (weeks.length - 1 - index) % 3 === 0).map((point) => point.week);

  // V116 (FR-116-26): the newest figures of the lines that show, for a person who hears the chart.
  const last = [...weeks].reverse().find((point) => shownLines.some((line) => point[line.key] != null));
  const latest = last && t('Latest, {week}: {values}', {
    week: last.week,
    values: shownLines.filter((line) => last[line.key] != null).map((line) => `${t(line.label)}: ${last[line.key]}`).join(', '),
  });

  return (
    <>
      <Box sx={{ height: phone ? 200 : 220 }} role="img" aria-label={[t('Task diligence and steps done, by week'), latest].filter(Boolean).join('. ')}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={weeks} margin={{ top: 8, right: 28, bottom: 0, left: -8 }}>
            <CartesianGrid {...theme.grid} />
            <XAxis dataKey="week" {...theme.axis} {...(phone ? { ticks: everyThird, interval: 0 as const } : { minTickGap: 16 })} />
            <YAxis domain={[0, 100]} unit="%" {...theme.axis} />
            <RechartsTooltip content={<ChartTooltipContent />} cursor={theme.tooltipCursor} />
            {PROGRESS_LINES.map((line) => (
              <Line key={line.key} {...theme.line} {...theme.animation} dataKey={line.key} name={t(line.label)} hide={hidden.includes(line.key)}
                stroke={theme.categorical[line.slot]} strokeDasharray={line.dash}
                dot={({ cx, cy, index, value }: { cx?: number; cy?: number; index?: number; value?: unknown }) => (
                  <g key={index}>{cx != null && cy != null && value != null && <Mark shape={line.shape} x={cx} y={cy} color={theme.categorical[line.slot]} />}</g>
                )} />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </Box>
      <Box role="group" aria-label={t('Lines in the chart')} className="growth-chart-lines">
        {PROGRESS_LINES.map((line) => (
          <button type="button" key={line.key} aria-pressed={!hidden.includes(line.key)} onClick={() => toggle(line.key)}>
            <svg width={28} height={12} viewBox="0 0 28 12" aria-hidden="true">
              <line x1={0} y1={6} x2={28} y2={6} stroke={theme.categorical[line.slot]} strokeWidth={2} strokeDasharray={line.dash} />
              <Mark shape={line.shape} x={14} y={6} color={theme.categorical[line.slot]} />
            </svg>
            {t(line.label)}
          </button>
        ))}
      </Box>
    </>
  );
}
