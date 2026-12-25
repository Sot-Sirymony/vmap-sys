import { Bar, BarChart, CartesianGrid, LabelList, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatDate } from '../../i18n/formatDate';
import { tr } from '../../i18n/translate';
import type { LoadWeek } from '../../types/vision';
import { ChartTooltipContent } from '../dashboard/ChartTooltipContent';
import { useChartTheme } from '../dashboard/charts/chartTheme';

const BAR = 20;
const GAP = 2;

type BarShape = { x?: number; y?: number; width?: number; height?: number; fill?: string };

/** The upper part of a bar: rounded at its end, with a gap to the part under it. */
function TopPart({ x = 0, y = 0, width = 0, height = 0, fill }: BarShape) {
  const tall = Math.max(height - GAP, height > 0 ? 1 : 0);
  const radius = Math.min(4, width / 2, tall);
  return tall === 0 ? <g /> : (
    <path fill={fill} d={`M${x},${y + tall}V${y + radius}Q${x},${y} ${x + radius},${y}H${x + width - radius}Q${x + width},${y} ${x + width},${y + radius}V${y + tall}Z`} />
  );
}

type LabelShape = { x?: number | string; y?: number | string; width?: number | string; value?: string };

/** The words over a week that is too full, on one line however narrow the bar is. */
function FullWords({ x = 0, y = 0, width = 0, value, style }: LabelShape & { style: object }) {
  return value ? <text x={Number(x) + Number(width) / 2} y={Number(y) - 6} textAnchor="middle" {...style}>{value}</text> : null;
}

/**
 * V76 (FR-76-36): the hours of each week, what is already in the plan under
 * what is new, against the user's hours a week. Saved work is grey: it is the
 * background the new work is added to. The page has the same numbers in a
 * table. Kept apart so that Recharts loads only when When is open.
 */
export default function WeekChart({ weeks, hoursPerWeek }: Readonly<{ weeks: LoadWeek[]; hoursPerWeek?: number | null }>) {
  const theme = useChartTheme();
  const data = weeks.map((week) => ({
    label: formatDate(new Date(`${week.weekStart}T00:00:00`), { year: false }), saved: Number(week.saved), draft: Number(week.draft),
    full: week.full ? tr('Too full') : '',
  }));
  const most = Math.max(hoursPerWeek ?? 0, ...data.map((week) => week.saved + week.draft));
  const words = { fill: theme.labelColor, fontSize: theme.axis.tick.fontSize, fontWeight: 600 };
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 20, left: 0, right: 8, bottom: 0 }}>
        <CartesianGrid {...theme.grid} />
        <XAxis dataKey="label" {...theme.axis} interval={0} />
        <YAxis {...theme.axis} width={36} domain={[0, Math.max(1, Math.ceil(most))]} allowDecimals={false} />
        <Tooltip content={<ChartTooltipContent />} cursor={theme.tooltipCursor} />
        <Bar dataKey="saved" name={tr('Already in your plan')} stackId="week" fill={theme.other} maxBarSize={BAR} {...theme.animation} />
        <Bar dataKey="draft" name={tr('New in this draft')} stackId="week" fill={theme.categorical[0]} maxBarSize={BAR}
          shape={(props: BarShape) => <TopPart {...props} />} {...theme.animation}>
          <LabelList dataKey="full" content={(props) => <FullWords {...(props as LabelShape)} style={words} />} />
        </Bar>
        {hoursPerWeek ? <ReferenceLine y={Number(hoursPerWeek)} stroke={theme.labelColor} strokeWidth={1.5} strokeDasharray="6 4" /> : null}
      </BarChart>
    </ResponsiveContainer>
  );
}
