import { useCallback, useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Link as RouterLink } from 'react-router';
import { setDates, type DateMoveResult, type NewDate } from '../api/dateMoveApi';
import { listDreams } from '../api/dreamApi';
import { listGoals } from '../api/goalApi';
import { listSteps } from '../api/stepApi';
import { listTasks } from '../api/taskApi';
import { Button } from '../components/common/Button';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { Input } from '../components/common/Input';
import { Loading } from '../components/common/Loading';
import { useUndoableMove } from '../components/move/useUndoableMove';
import { useAuth } from '../context/AuthContext';
import { shortDate } from '../i18n/formatDate';
import { useI18n } from '../i18n/I18nContext';
import { localDateIso } from '../utils/localDate';
import { hiddenForNow, notNow } from '../utils/notNow';
import { undatedPlan, type Suggestion, type UndatedDream, type UndatedItem } from '../utils/undatedItems';
import { PageSection } from './PageSection';

const PATHS = { DREAM: 'dreams', GOAL: 'goals', STEP: 'steps' } as const;

const itemsOf = (dreams: UndatedDream[]) => dreams.flatMap((dream) => [...dream.items, ...dream.goals.flatMap((goal) => goal.items)]);

/** V112 (FR-112-22 to FR-112-25): every dream, goal and step with no date, with a suggestion for each. */
export function UndatedStepsPage() {
  const { t } = useI18n();
  const { token } = useAuth();
  const today = localDateIso();
  const [plan, setPlan] = useState<Parameters<typeof undatedPlan>[0] | null>(null);
  const [hidden, setHidden] = useState(() => hiddenForNow(today));
  const [picked, setPicked] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [saveError, setSaveError] = useState('');
  const announce = useUndoableMove(token ?? '');

  const load = useCallback(async () => {
    if (!token) return;
    setLoadError('');
    try {
      const [dreams, goals, steps, tasks] = await Promise.all([listDreams(token), listGoals(token), listSteps(token), listTasks(token)]);
      setPlan({ dreams, goals, steps, tasks });
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : t('Unable to load your plan.'));
    }
  }, [token, t]);

  useEffect(() => {
    void load();
  }, [load]);

  const dreams = plan ? undatedPlan(plan, today, hidden) : [];
  const items = itemsOf(dreams);
  /** What the field of a line holds: what was typed, else the suggestion. */
  const valueOf = (item: UndatedItem) => picked[item.key] ?? item.suggestion?.date ?? '';
  const ready = items.filter((item) => valueOf(item));

  /** The server's reasons name records by kind and id; each goes to its own line. */
  const lineErrors = (result: DateMoveResult) => Object.fromEntries(result.conflicts.filter((conflict) => conflict.blocking)
    .flatMap(({ parent, child }) => {
      const message = t('“{child}” would end {date}, after the end of “{parent}” ({parentDate}).', {
        child: child.title, date: shortDate(child.endDate), parent: parent.title, parentDate: shortDate(parent.endDate),
      });
      return [[`${parent.kind}-${parent.id}`, message], [`${child.kind}-${child.id}`, message]];
    }));

  async function save(chosen: UndatedItem[]) {
    if (!token) return;
    setSaving(true);
    setSaveError('');
    setErrors({});
    const dates: NewDate[] = chosen.map((item) => ({ kind: item.kind, id: item.id, endDate: valueOf(item) }));
    try {
      const result = await setDates(token, dates);
      if (!result.saved) {
        setErrors(lineErrors(result));
        setSaveError(t('Nothing was saved. See the lines marked below.'));
        return;
      }
      const count = chosen.length;
      announce(result, count === 1 ? t('Saved 1 date.') : t('Saved {count} dates.', { count }), load);
      await load();
    } catch (error) {
      const message = error instanceof Error ? t(error.message) : t('Unable to save this date.');
      if (chosen.length === 1) setErrors({ [chosen[0].key]: message });
      else setSaveError(message);
    } finally {
      setSaving(false);
    }
  }

  const reason = ({ reason: why }: Suggestion) => {
    if (why.kind === 'last-under') return t('the last task under it ({date})', { date: shortDate(why.date) });
    if (why.kind === 'parent-end') {
      return why.parent === 'goal' ? t('the end of the goal ({date})', { date: shortDate(why.date) })
        : t('the end of the dream ({date})', { date: shortDate(why.date) });
    }
    return why.after
      ? t('between {before} ({beforeDate}) and {after} ({afterDate})', {
        before: why.before, beforeDate: shortDate(why.beforeDate), after: why.after, afterDate: shortDate(why.afterDate),
      })
      : t('between {before} ({beforeDate}) and the end ({afterDate})', {
        before: why.before, beforeDate: shortDate(why.beforeDate), afterDate: shortDate(why.afterDate),
      });
  };

  const line = (item: UndatedItem) => (
    <Card key={item.key}>
      <CardContent sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1.5 }}>
        <Box sx={{ flex: '1 1 200px', minWidth: 0 }}>
          <Link component={RouterLink} to={`/${PATHS[item.kind]}/${item.id}`} variant="body2" sx={{ fontWeight: 600, overflowWrap: 'anywhere' }}>
            {item.title}
          </Link>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>{item.code}</Typography>
          {item.suggestion && picked[item.key] === undefined && (
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
              {t('Suggested')}: {reason(item.suggestion)}
            </Typography>
          )}
        </Box>
        <Box sx={{ width: 170 }}>
          <Input
            type="date"
            aria-label={t('Date for {title}', { title: item.title })}
            value={valueOf(item)}
            onChange={(event) => setPicked((current) => ({ ...current, [item.key]: event.target.value }))}
          />
        </Box>
        <Button variant="secondary" disabled={!valueOf(item) || saving} onClick={() => void save([item])}>{t('Save')}</Button>
        <Button variant="text" onClick={() => { notNow(item.key, today); setHidden(hiddenForNow(today)); }}>{t('Not now')}</Button>
        {errors[item.key] && <Alert severity="error" sx={{ flexBasis: '100%' }}>{errors[item.key]}</Alert>}
      </CardContent>
    </Card>
  );

  const heading = (title: string, end: string | null, level: 'h2' | 'h3') => (
    <Typography variant="subtitle2" component={level} sx={{ overflowWrap: 'anywhere' }}>
      {title}{end && ` · ${t('ends {date}', { date: shortDate(end) })}`}
    </Typography>
  );

  return (
    <PageSection title={t('Items with no date')} subtitle={t('Give each item a date so it can appear on your Today page and your Timeline.')}>
      {loadError && <ErrorMessage message={loadError} onRetry={() => void load()} />}
      {!plan && !loadError && <Loading />}
      {plan && items.length === 0 && <EmptyState>{t('Every item has a date.')}</EmptyState>}
      {items.length > 0 && (
        <Stack spacing={1.5}>
          {saveError && <Alert severity="error">{saveError}</Alert>}
          {ready.length > 1 && (
            <Box><Button disabled={saving} onClick={() => void save(ready)}>{t('Save all {count}', { count: ready.length })}</Button></Box>
          )}
          {dreams.map((dream) => (
            <Stack key={dream.id} component="section" spacing={1}>
              {heading(dream.title, dream.end, 'h2')}
              {dream.items.map(line)}
              {dream.goals.map((goal) => (
                <Stack key={goal.id} spacing={1} sx={{ pl: { sm: 2 } }}>
                  {heading(goal.title, goal.end, 'h3')}
                  {goal.items.map(line)}
                </Stack>
              ))}
            </Stack>
          ))}
        </Stack>
      )}
    </PageSection>
  );
}
