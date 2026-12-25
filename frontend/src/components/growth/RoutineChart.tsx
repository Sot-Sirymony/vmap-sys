import Box from '@mui/material/Box';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip as RechartsTooltip, XAxis, YAxis } from 'recharts';
import { useI18n } from '../../i18n/I18nContext';
import { ChartTooltipContent } from '../dashboard/ChartTooltipContent';
import { useChartTheme } from '../dashboard/charts/chartTheme';
import type { GrowthWeek } from './growthWeeks';

/** V67 (GW-FR-12): complete Daily Log days for each of the last 12 weeks. */
export function RoutineChart({ weeks }: Readonly<{ weeks: GrowthWeek[] }>) {
  const { t } = useI18n();
  const theme = useChartTheme();
  return (
    <Box sx={{ height: 220 }} role="img" aria-label={t('Complete Daily Log days per week, last 12 weeks')}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={weeks} margin={{ top: 8, right: 16, bottom: 0, left: -16 }}>
          <CartesianGrid {...theme.grid} />
          <XAxis dataKey="week" {...theme.axis} minTickGap={16} />
          <YAxis domain={[0, 7]} allowDecimals={false} {...theme.axis} />
          <RechartsTooltip content={<ChartTooltipContent />} cursor={{ fill: 'var(--surface-sunken)' }} />
          <Bar dataKey="days" name={t('Complete days')} fill={theme.categorical[0]} {...theme.bar} {...theme.animation} />
        </BarChart>
      </ResponsiveContainer>
    </Box>
  );
}
