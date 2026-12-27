import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { listDreams } from '../api/dreamApi';
import { listGoals } from '../api/goalApi';
import { listSteps } from '../api/stepApi';
import { listTasks } from '../api/taskApi';
import { Button } from '../components/common/Button';
import { DreamsIcon, GoalsIcon } from '../components/common/concept-icons';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { Loading } from '../components/common/Loading';
import { RefreshLine } from '../components/common/RefreshLine';
import { HiddenNote, ShowHiddenToggle } from '../components/common/ShowHiddenToggle';
import { usePlanRecordDrawer } from '../components/record-detail/usePlanRecordDrawer';
import { buildRoadmap } from '../components/vision-map/roadmap/roadmapModel';
import { RoadmapView } from '../components/vision-map/roadmap/RoadmapView';
import { VisionMapTabs } from '../components/vision-map/VisionMapTabs';
import { useAuth } from '../context/AuthContext';
import { tr } from '../i18n/translate';
import type { Dream, Goal, TaskItem, VisionStep } from '../types/vision';
import { guidePath } from '../utils/planChain';
import { offered } from '../utils/visibility';
import { PageSection } from './PageSection';

/**
 * V128 (BRD 128.0.0): the path of one dream, from top to bottom. Read only: a box opens its record.
 * The dream (`dreamId`) and Show hidden (`hidden`) live in the address.
 */
export function VisionRoadmapPage() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [dreams, setDreams] = useState<Dream[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [steps, setSteps] = useState<VisionStep[]>([]);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [loading, setLoading] = useState(true);
  // V120: what is shown stays while the page reads again.
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState('');
  const latestRead = useRef(0);

  async function load() {
    if (!token) return;
    const read = ++latestRead.current;
    setLoading(true);
    try {
      const [dreamData, goalData, stepData, taskData] = await Promise.all([
        listDreams(token), listGoals(token), listSteps(token), listTasks(token),
      ]);
      if (read !== latestRead.current) return;
      setDreams(dreamData);
      setGoals(goalData);
      setSteps(stepData);
      setTasks(taskData);
      setLoaded(true);
      setError('');
    } catch (loadError) {
      if (read === latestRead.current) setError(loadError instanceof Error ? loadError.message : tr('Unable to load the roadmap.'));
    } finally {
      if (read === latestRead.current) setLoading(false);
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const drawer = usePlanRecordDrawer(() => void load());
  const wanted = searchParams.get('dreamId');
  const showHidden = searchParams.get('hidden') === 'true';
  // FR-128-02: the dream in the address, else the current dream, else the first one in view.
  const dream = dreams.find((item) => String(item.id) === wanted)
    ?? offered(dreams).find((item) => item.current)
    ?? offered(dreams)[0];
  const roadmap = useMemo(() => (dream ? buildRoadmap(dream, goals, steps, tasks, showHidden) : null),
    [dream, goals, steps, tasks, showHidden]);
  const hasGoals = Boolean(dream) && goals.some((goal) => goal.dreamId === dream.id);

  function setParam(key: string, value: string | null) {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next, { replace: true });
  }

  const hiddenFilter = { shown: showHidden, toggle: () => setParam('hidden', showHidden ? null : 'true') };
  const firstLoad = loading && !loaded;

  return (
    <PageSection title={tr('Roadmap')} subtitle={tr('The path of one dream, from top to bottom: its goals, and the steps of each.')} phoneCompact>
      <VisionMapTabs dream={dream && { id: dream.id, onView: () => undefined }} />
      {firstLoad && <Loading />}
      <RefreshLine active={loading && loaded} />
      {error && <ErrorMessage message={error} onRetry={() => void load()} />}

      {loaded && !dream && (
        <EmptyState headline={tr('No dreams on the map yet')} icon={DreamsIcon}
          action={<Button type="button" onClick={() => navigate(guidePath())}>{tr('Create your first dream')}</Button>}>
          {tr('A dream is the meaningful outcome everything else builds toward — create one and the map grows from there.')}
        </EmptyState>
      )}

      {loaded && dream && roadmap && (
        <>
          <div className="roadmap-bar">
            <TextField select size="small" label={tr('Dream')} value={String(dream.id)} sx={{ minWidth: 220, maxWidth: '100%' }}
              onChange={(event) => setParam('dreamId', event.target.value)}>
              {offered(dreams, dream.id).map((item) => <MenuItem key={item.id} value={String(item.id)}>{item.title}</MenuItem>)}
            </TextField>
            <ShowHiddenToggle {...hiddenFilter} />
          </div>
          <HiddenNote {...hiddenFilter} count={roadmap.hidden} />
          {!hasGoals && (
            // FR-128-13: nothing to draw yet.
            <EmptyState headline={tr('No goals yet')} icon={GoalsIcon}
              action={<Button type="button" onClick={() => navigate(`/dreams/${dream.id}`)}>{tr('Add goals on the Vision Map')}</Button>}>
              {tr('Add a goal to this dream and its path appears here.')}
            </EmptyState>
          )}
          {hasGoals && <RoadmapView key={dream.id} dream={dream} roadmap={roadmap} onOpen={drawer.open} />}
        </>
      )}
      {drawer.drawer}
    </PageSection>
  );
}
