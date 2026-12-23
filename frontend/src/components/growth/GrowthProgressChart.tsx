import { useState } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { ChartColumn, Table2 } from 'lucide-react';
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip as RechartsTooltip, XAxis, YAxis } from 'recharts';
import { ICON_SIZE } from '../../design/sizes';
import { useIsPhone, useIsTouchLayout } from '../../hooks/useScreenSize';
import { useI18n } from '../../i18n/I18nContext';

export type GrowthWeek = { week: string; days: number; diligence: number | null; steps: number | null; tasks: number | null };

type LineKey = 'diligence' | 'steps' | 'tasks';

const LINES: Array<{ key: LineKey; label: string; stroke: string; dash?: string }> = [
  { key: 'diligence', label: 'Task diligence %', stroke: 'var(--palette-primary-main, #1976d2)' },
  { key: 'steps', label: 'Steps done %', stroke: 'var(--palette-success-main, #2e7d32)' },
  // V68 GM-FR-09: planned tasks done each week.
  { key: 'tasks', label: 'Tasks done %', stroke: 'var(--palette-warning-main, #ed6c02)', dash: '4 3' },
];

const percent = (value: number | null) => (value == null ? '–' : `${value}%`);

/**
 * V67 (GW-FR-12): the Progress chart over 12 weeks. V89 (FR-89-18): on a touch
 * layout the legend is a row of 44 px chips and the weeks also read as a
 * table; on a phone the axis names every third week, up to this one.
 */
export function GrowthProgressChart({ weeks }: Readonly<{ weeks: GrowthWeek[] }>) {
  const { t } = useI18n();
  const phone = useIsPhone();
  const touch = useIsTouchLayout();
  const [hiddenLines, setHiddenLines] = useState<LineKey[]>([]);
  const [asTable, setAsTable] = useState(false);
  const toggleLine = (key: LineKey) => setHiddenLines((current) => (current.includes(key)
    ? current.filter((item) => item !== key) : [...current, key]));
  const everyThird = weeks.filter((_, index) => (weeks.length - 1 - index) % 3 === 0).map((point) => point.week);

  const chart = (
    <Box sx={{ height: phone ? 200 : 220 }} role="img" aria-label={t('Task diligence and steps done, by week')}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={weeks} margin={{ top: 8, right: phone ? 28 : 16, bottom: 0, left: -16 }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="week" fontSize={12} {...(phone ? { ticks: everyThird, interval: 0 as const } : {})} />
          <YAxis domain={[0, 100]} unit="%" fontSize={12} />
          <RechartsTooltip />
          {!touch && <Legend onClick={(entry) => toggleLine(entry.dataKey as LineKey)} wrapperStyle={{ cursor: 'pointer' }} />}
          {LINES.map((line) => (
            <Line key={line.key} type="monotone" dataKey={line.key} name={t(line.label)} hide={hiddenLines.includes(line.key)} stroke={line.stroke} strokeDasharray={line.dash} />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </Box>
  );

  if (!touch) {
    return (
      <>
        <Typography variant="body2" color="text.secondary">{t('Last 12 weeks. Tap a legend item to hide or show its line.')}</Typography>
        {chart}
      </>
    );
  }

  return (
    <>
      <Typography variant="body2" color="text.secondary">{t('Last 12 weeks. Tap a legend item to hide or show its line.')}</Typography>
      <button type="button" className="growth-chart-switch" aria-pressed={asTable} onClick={() => setAsTable(!asTable)}>
        {asTable ? <ChartColumn size={ICON_SIZE.control} aria-hidden="true" /> : <Table2 size={ICON_SIZE.control} aria-hidden="true" />}
        {asTable ? t('View as chart') : t('View as table')}
      </button>
      {asTable ? (
        <Box role="group" aria-label={t('Progress')} tabIndex={0} sx={{ overflowX: 'auto' }}>
          <table className="data-table growth-chart-table">
            <thead><tr><th scope="col">{t('Week from')}</th>{LINES.map((line) => <th scope="col" key={line.key}>{t(line.label)}</th>)}</tr></thead>
            <tbody>
              {weeks.map((point) => (
                <tr key={point.week}><td>{point.week}</td>{LINES.map((line) => <td key={line.key}>{percent(point[line.key])}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </Box>
      ) : (
        <>
          {chart}
          <Box role="group" aria-label={t('Lines in the chart')} className="growth-chart-lines">
            {LINES.map((line) => (
              <button type="button" key={line.key} aria-pressed={!hiddenLines.includes(line.key)} onClick={() => toggleLine(line.key)}>
                <span aria-hidden="true" style={{ borderTop: `2px ${line.dash ? 'dashed' : 'solid'} ${line.stroke}` }} />
                {t(line.label)}
              </button>
            ))}
          </Box>
        </>
      )}
    </>
  );
}
