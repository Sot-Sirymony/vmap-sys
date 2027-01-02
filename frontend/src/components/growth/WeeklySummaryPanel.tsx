import { useEffect, useState, type ReactNode } from 'react';
import Alert from '@mui/material/Alert';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Link as RouterLink } from 'react-router';
import { getWeeklySummary } from '../../api/growthApi';
import { formatDateRange, shortDate } from '../../i18n/formatDate';
import { useI18n } from '../../i18n/I18nContext';
import type { WeeklySummary } from '../../types/growth';
import { CHAIN_LABELS } from '../../utils/chains';
import { addDays, PARTNER_STAGE_LABELS } from '../../utils/growthContent';
import { Button } from '../common/Button';
import { Disclosure } from '../common/Disclosure';
import { Loading } from '../common/Loading';
import { ENGINES } from './engines';
import { useHideWisdom } from '../../hooks/useHideWisdom';
import { mondayOf } from '../reviews/weeklyReviewModel';
import { localDateIso } from '../../utils/localDate';
import { formatMinutes } from '../../utils/formatDuration';

type Group = { key: string; title: string; rows: [string, string][]; extra?: ReactNode; count?: number };

/** V67 (GW-FR-17): one group; This week starts open, the others folded with a count in their heading. */
function SummaryGroup({ group, defaultOpen }: { group: Group; defaultOpen: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  const label = group.count === undefined || defaultOpen ? group.title : `${group.title} · ${group.count}`;
  return (
    <Disclosure label={label} open={open} onToggle={setOpen}>
      <Stack component="dl" spacing={0.5} sx={{ my: 0 }}>
        {group.rows.map(([name, value]) => (
          <Stack key={name} direction="row" spacing={1}>
            <Typography component="dt" variant="body2" sx={{ minWidth: 240 }} color="text.secondary">{name}</Typography>
            <Typography component="dd" variant="body2" sx={{ m: 0 }}>{value}</Typography>
          </Stack>
        ))}
      </Stack>
      {group.extra}
    </Disclosure>
  );
}

/**
 * V66 (GS-FR-30, D-66-12): the generated weekly summary, Monday to Sunday,
 * above the weekly review form. Its numbers come from the Daily Log, the top 3,
 * the plan and the private logs; the user writes only the reflection.
 */
export function WeeklySummaryPanel({ token, weekStart, onWeekChange, reviewAction }: {
  token: string;
  weekStart?: string;
  onWeekChange: (weekStart: string) => void;
  /** V110 (FR-110-20): the button for the review of the week shown. */
  reviewAction: (weekStart: string) => ReactNode;
}) {
  const { t } = useI18n();
  const { hidden: hideWisdom } = useHideWisdom(token);
  const [summary, setSummary] = useState<WeeklySummary | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let live = true;
    setError('');
    getWeeklySummary(token, weekStart)
      .then((next) => {
        if (live) setSummary(next);
      })
      .catch((failure: unknown) => {
        if (live) setError(failure instanceof Error ? failure.message : t('Unable to load the weekly summary.'));
      });
    return () => {
      live = false;
    };
  }, [token, weekStart, t]);

  if (error) return <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>;
  if (!summary) return <Loading />;

  const streakLine = summary.currentWeek === false
    ? t('Streak on Sunday: {count} day(s)', { count: summary.streak ?? 0 })
    : t('Streak today: {count} day(s)', { count: summary.streak ?? 0 });
  const conflicts = summary.openConflictList ?? [];

  // V69 (DC-FR-07): each barrier's latest score and short change, then this week's actions.
  const chains = summary.chains ?? [];
  const chainRows: [string, string][] = chains.map((chain) => {
    const name = chain.focus ? t('{barrier} (Focus)', { barrier: t(CHAIN_LABELS[chain.chainKey]) }) : t(CHAIN_LABELS[chain.chainKey]);
    const values = { first: chain.first, latest: chain.latest, n: Math.abs(chain.latest - chain.first) };
    if (chain.latest < chain.first) return [name, t('{first} → {latest} · {n} lower', values)];
    if (chain.latest > chain.first) return [name, t('{first} → {latest} · {n} higher', values)];
    return [name, String(chain.latest)];
  });
  if ((summary.chainActionsCount ?? 0) > 0) {
    chainRows.push([t('Barrier actions done'), t('{done} of {count}', { done: summary.chainActionsDone ?? 0, count: summary.chainActionsCount ?? 0 })]);
  }

  // V67 (GW-FR-17, D-67-10): five fixed groups; V68 and V69 add their lines to them. Every V66 line is kept.
  const groups: Group[] = [
    {
      key: 'week', title: t('This week'), rows: [
        [t('Complete Daily Log days'), t('{count} of 7', { count: summary.daysComplete })],
        [t('Streak'), streakLine],
        [t('Steps done %'), summary.stepsDonePercent == null ? t('No steps planned')
          : t('{done} of {planned} · {percent}%', { done: summary.stepsDone, planned: summary.stepsPlanned, percent: summary.stepsDonePercent })],
        // V68 GM-FR-08, BR-68-2: nothing planned reads as "No tasks planned", never 0 %.
        [t('Tasks done %'), summary.tasksDonePercent == null ? t('No tasks planned')
          : t('{done} of {planned} · {percent}%', { done: summary.tasksDone ?? 0, planned: summary.tasksPlanned ?? 0, percent: summary.tasksDonePercent })],
        [t('Task diligence %'), summary.taskDiligencePercent == null ? t('Not scored yet') : `${summary.taskDiligencePercent}%`],
        [t('Time on the dream'), formatMinutes(summary.minutesOnDream)],
      ],
    },
    {
      key: 'dream', title: t('Dream and barriers'), rows: [
        [t('Module sessions'), String(summary.sessionsDone)],
        [t('Engines used'), t('{used} of {total}', { used: summary.engines.used, total: summary.engines.total })],
        ...chainRows,
        [t('Steps without a backup path'), String(summary.stepsWithoutBackup.length)],
      ],
      extra: (
        <>
          {chains.length === 0 && (
            <Typography variant="body2" sx={{ mt: 1 }}>
              <Link component={RouterLink} to="/assessment">{t('Take the full check to see your barriers here.')}</Link>
            </Typography>
          )}
          <Stack direction="row" spacing={1} sx={{ mt: 1, alignItems: 'center', flexWrap: 'wrap', rowGap: 1 }}>
            {ENGINES.map(([key, label]) => (
              <Chip key={key} size="small" color={summary.engines[key] ? 'success' : 'default'}
                variant={summary.engines[key] ? 'filled' : 'outlined'} label={`${summary.engines[key] ? '✓' : '○'} ${t(label)}`} />
            ))}
          </Stack>
          {summary.stepsWithoutBackup.length > 0 && (
            <Alert severity="info" sx={{ mt: 1 }}>
              {t('{count} open step(s) of your current dream have no backup path.', { count: summary.stepsWithoutBackup.length })}{' '}
              <Link component={RouterLink} to="/steps">{t('Add a backup path')}</Link>
            </Alert>
          )}
        </>
      ),
      count: summary.sessionsDone + summary.stepsWithoutBackup.length,
    },
    {
      key: 'partners', title: t('Partners and gaps'), rows: [
        [t('Partners edited'), String(summary.partnerUpdates)],
        [t('Requests sent'), String(summary.requests)],
        [t('Source needed'), String(summary.gapsWithoutSource.length)],
      ],
      extra: (
        <>
          {summary.gapsWithoutSource.length > 0 && (
            <Alert severity="info" sx={{ mt: 1 }}>
              {t('{count} gap(s) still need a source.', { count: summary.gapsWithoutSource.length })}{' '}
              <Link component={RouterLink} to="/strengths">{t('Find a source')}</Link>
            </Alert>
          )}
          {/* V68 GM-FR-08: each stage change of the week. */}
          <Typography variant="subtitle2" component="h4" sx={{ mt: 1 }}>{t('Stage changes')}</Typography>
          {(summary.stageChanges ?? []).length === 0 ? (
            <Typography variant="body2" color="text.secondary">{t('No stage changes this week.')}</Typography>
          ) : (
            <Box component="ul" sx={{ m: 0, pl: 2 }}>
              {(summary.stageChanges ?? []).map((change) => (
                <li key={`${change.partnerId}-${change.changedAt}`}>
                  <Typography variant="body2">
                    {t('{partner}: {from} → {to}, {date}', {
                      partner: change.partnerName,
                      from: t(PARTNER_STAGE_LABELS[change.fromStage]),
                      to: t(PARTNER_STAGE_LABELS[change.toStage]),
                      date: shortDate(change.changedAt),
                    })}
                  </Typography>
                </li>
              ))}
            </Box>
          )}
        </>
      ),
      count: summary.partnerUpdates + summary.requests + summary.gapsWithoutSource.length + (summary.stageChanges ?? []).length,
    },
    ...(hideWisdom ? [] : [{
      key: 'wisdom', title: t('Wisdom'), rows: [
        [t('Verses saved'), String(summary.versesSaved)],
        [t('Character entries'), String(summary.characterEntries)],
        [t('Open conflicts'), String(summary.openConflicts)],
      ] as [string, string][],
      extra: (
        <Box component="section" aria-label={t('Open conflicts')} sx={{ mt: 1 }}>
          {conflicts.length === 0 ? (
            <Typography variant="body2" color="text.secondary">{t('No open conflicts.')}</Typography>
          ) : (
            <Box component="ul" sx={{ m: 0, pl: 3 }}>
              {conflicts.map((conflict) => (
                <li key={conflict.id}>
                  <Typography variant="body2">
                    <Link component={RouterLink} to={`/relationship-log?entry=${conflict.id}`}>{conflict.person}</Link>
                    {' · '}{shortDate(conflict.entryDate)}{' · '}{t('{count} days open', { count: conflict.daysOpen })}
                  </Typography>
                </li>
              ))}
            </Box>
          )}
        </Box>
      ),
      count: summary.versesSaved + summary.characterEntries + summary.openConflicts,
    }]),
    {
      key: 'setbacks', title: t('Setbacks and passion'), rows: [
        [t('Attempts and setbacks'), t('{count} ({open} still open)', { count: summary.attempts, open: summary.openSetbacks })],
        [t('Criticism entries'), t('{count} entries · {made} changes made', { count: summary.criticismEntries, made: summary.criticismChangesMade ?? 0 })],
        [t('Passion check'), summary.passionEnergy == null ? t('Not done') : t('{energy} of 5', { energy: summary.passionEnergy })],
      ],
      count: summary.attempts + summary.criticismEntries,
    },
  ];

  return (
    <Card component="section" aria-label={t('Weekly summary')} sx={{ mb: 2 }}>
      <CardContent>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 1 }}>
          <Typography variant="subtitle1" component="h2" sx={{ mr: 1 }}>
            {t('Week of {time}', { time: formatDateRange(summary.weekStart, summary.weekEnd) })}
          </Typography>
          <Button variant="text" onClick={() => onWeekChange(addDays(summary.weekStart, -7))}>{t('Previous week')}</Button>
          <Button variant="text" onClick={() => onWeekChange(addDays(summary.weekStart, 7))}
            disabled={summary.weekStart >= mondayOf(localDateIso())}>{t('Next week')}</Button>
        </Stack>
        <Stack spacing={1} sx={{ mt: 1 }}>
          {groups.map((group) => (
            <SummaryGroup key={group.key} group={group} defaultOpen={group.key === 'week'} />
          ))}
        </Stack>
        <Stack direction="row" spacing={2} sx={{ mt: 2, alignItems: 'center', flexWrap: 'wrap', rowGap: 1 }}>
          {reviewAction(summary.weekStart)}
          {!summary.sundayOpen && (
            <Typography variant="body2" color="text.secondary">
              {t('The top verse and next week\'s focus open on Sunday.')}
            </Typography>
          )}
        </Stack>
      </CardContent>
    </Card>
  );
}
