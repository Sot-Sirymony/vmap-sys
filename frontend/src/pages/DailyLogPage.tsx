import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { listGoals } from '../api/goalApi';
import { getDailyLog, saveTimeZone } from '../api/growthApi';
import { listSteps } from '../api/stepApi';
import { listVisionAreas } from '../api/visionAreaApi';
import { Button } from '../components/common/Button';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { Loading } from '../components/common/Loading';
import { DailySteps } from '../components/daily-log/DailySteps';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../i18n/I18nContext';
import type { DailyLog } from '../types/growth';
import type { Goal, VisionArea, VisionStep } from '../types/vision';
import { PageSection } from './PageSection';

/**
 * V66 (GS-FR-08 to GS-FR-14, BR-01 to BR-03) and V67 (GW-FR-01, 02, 05, 09,
 * D-67-1): the Daily Log as the five-step routine. 1 Read the Proverbs chapter
 * for today's date (tap a verse to capture it), 2 Capture it in your own words,
 * 3 Plan one action, the Next dream step and Today's top 3, 4 Execute (score
 * the top 3; optional) and 5 Reflect. Read, Capture, Plan and Reflect make a
 * complete day; Execute never counts (BR-67-3). V101: one step is open at a
 * time; the steps are in components/daily-log.
 */
export function DailyLogPage() {
  const { t } = useI18n();
  const { token } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const requestedDate = searchParams.get('date') ?? undefined;
  const [log, setLog] = useState<DailyLog | null>(null);
  const [loadError, setLoadError] = useState('');
  const [areas, setAreas] = useState<VisionArea[]>([]);
  const [steps, setSteps] = useState<VisionStep[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);

  const load = useCallback(async () => {
    if (!token) return null;
    setLoadError('');
    try {
      let next = await getDailyLog(token, requestedDate);
      if (!next.timeZoneSaved) {
        // BR-01: the browser's zone decides "today" until the user sets one.
        const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
        if (zone) next = await saveTimeZone(token, zone).catch(() => next);
      }
      setLog(next);
      return next;
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : t('Unable to load the Daily Log.'));
      return null;
    }
  }, [token, requestedDate, t]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!token) return;
    listVisionAreas(token).then(setAreas).catch(() => setAreas([]));
    listSteps(token).then(setSteps).catch(() => setSteps([]));
    listGoals(token).then(setGoals).catch(() => setGoals([]));
  }, [token]);

  return (
    <PageSection
      title={t('Daily Log')}
      subtitle={t('Read, capture, plan, execute and reflect: a few minutes each morning and evening')}
      actions={<Button variant="secondary" onClick={() => navigate('/verses')}>{t('Verse Library')}</Button>}
    >
      {loadError && <ErrorMessage message={loadError} onRetry={() => void load()} />}
      {!log && !loadError && <Loading />}
      {log && token && (
        <DailySteps key={log.date} log={log} token={token} areas={areas} steps={steps} goals={goals}
          evening={searchParams.get('part') === 'evening'} onLog={setLog} onReload={load}
          onAreasAdded={(added) => setAreas((current) => [...current, ...added])} />
      )}
    </PageSection>
  );
}
