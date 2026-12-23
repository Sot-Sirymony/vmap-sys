import { useEffect, useState } from 'react';
import { aiOnFor } from '../ai/aiFocus';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { getAiStatus } from '../../api/aiApi';
import { getBlockedWithoutObstacle, getObstaclePriority, obstacleHelp } from '../../api/obstacleHelpApi';
import { useI18n } from '../../i18n/I18nContext';
import { tr } from '../../i18n/translate';
import type { BlockedTask, RankedObstacle } from '../../types/vision';
import { Button } from '../common/Button';
import { SuggestionRating } from '../ai/SuggestionRating';

/**
 * V15 (AH-FR-39): Blocked tasks with a blocker reason and no obstacle. A rule,
 * no AI. Make this an obstacle opens the normal obstacle form, filled; nothing
 * is saved until the participant saves it. reloadKey reloads the list after a save.
 *
 * V78 (FR-78-05): this and the "not on a step yet" banner are one notice area of
 * at most two short lines, above the list. The blocked tasks open on request.
 */
export function ObstacleNotices({ token, reloadKey, unplacedCount, showUnplacedLine, onShowUnplaced, onMakeObstacle }: Readonly<{
  token: string;
  reloadKey: number;
  /** Open blockers not on a step or task (V17 BL-FR-05). */
  unplacedCount: number;
  /** False while the list is already filtered to them. */
  showUnplacedLine: boolean;
  onShowUnplaced: () => void;
  onMakeObstacle: (task: BlockedTask) => void;
}>) {
  const [tasks, setTasks] = useState<BlockedTask[]>([]);
  const [tasksOpen, setTasksOpen] = useState(false);

  useEffect(() => {
    getBlockedWithoutObstacle(token).then(setTasks).catch(() => setTasks([]));
  }, [token, reloadKey]);

  const unplacedLine = showUnplacedLine && unplacedCount > 0;
  // V86 (FR-86-11): on a phone each notice is one short line, so the list starts on the first screen.
  const isPhone = useMediaQuery('(max-width:599.95px)');
  if (!unplacedLine && tasks.length === 0) {
    return null;
  }
  return (
    <Box component="section" className="page-notices" aria-label={tr('Needs your attention')}>
      {unplacedLine && (
        <div className="page-notices__line" role="status">
          <span>
            {isPhone && (unplacedCount === 1 ? tr('1 blocker is not on a step yet.') : tr('{count} blockers are not on a step yet.', { count: unplacedCount }))}
            {!isPhone && (unplacedCount === 1
              ? tr('1 blocker is not on a step yet. Put it on the step it holds up, so you can act on it.')
              : tr('{count} blockers are not on a step yet. Put each on the step it holds up, so you can act on it.', { count: unplacedCount }))}
          </span>
          <Button variant="text" onClick={onShowUnplaced}>{tr('Show them')}</Button>
        </div>
      )}
      {tasks.length > 0 && (
        <div className="page-notices__line">
          <span>
            {isPhone && (tasks.length === 1 ? tr('1 blocked task has no obstacle yet.') : tr('{count} blocked tasks have no obstacle yet.', { count: tasks.length }))}
            {!isPhone && (tasks.length === 1
              ? tr('1 blocked task has no obstacle yet. Recording what blocks it helps you find who can help.')
              : tr('{count} blocked tasks have no obstacle yet. Recording what blocks them helps you find who can help.', { count: tasks.length }))}
          </span>
          <Button variant="text" aria-expanded={tasksOpen} aria-controls="blocked-without-obstacle" onClick={() => setTasksOpen((open) => !open)}>
            {tasksOpen ? tr('Hide tasks') : tr('Show tasks')}
          </Button>
        </div>
      )}
      {tasks.length > 0 && tasksOpen && (
        <Box component="ul" id="blocked-without-obstacle" aria-label={tr('Blocked tasks without an obstacle')} sx={{ m: 0, pl: 2.5 }}>
          {tasks.map((task) => (
            <li key={task.id}>
              <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
                <Typography variant="body2">
                  <strong>{task.title}</strong>{` – ${task.blockerReason}`}
                </Typography>
                <Button variant="secondary" onClick={() => onMakeObstacle(task)}>{tr('Make this an obstacle')}</Button>
              </Box>
            </li>
          ))}
        </Box>
      )}
    </Box>
  );
}

const SEVERITY_LABELS: Record<string, string> = { LOW: 'Low', MEDIUM: 'Medium', HIGH: 'High', CRITICAL: 'Critical' };
const SHOWN = 5;

/**
 * V15 (AH-FR-41): which open obstacle to tackle first. The order is a rule:
 * severity, then the Blocked tasks it holds up, then how long it has been
 * open. With AI, the top three also get a reason.
 */
export function ObstaclePriorityCard({ token }: Readonly<{ token: string }>) {
  const { language } = useI18n();
  const [aiOn, setAiOn] = useState(false);
  const [ranking, setRanking] = useState<RankedObstacle[] | null>(null);
  const [requestId, setRequestId] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    getAiStatus(token).then((status) => setAiOn(aiOnFor(status, 'OBSTACLES'))).catch(() => setAiOn(false));
  }, [token]);

  async function rank() {
    setBusy(true);
    setError('');
    try {
      if (aiOn) {
        try {
          const answer = await obstacleHelp(token, language, { mode: 'PRIORITISE' });
          setRanking(answer.ranking);
          setRequestId(answer.requestId);
          return;
        } catch {
          // Fall back to the rule order below, so the participant still gets an answer.
        }
      }
      setRanking(await getObstaclePriority(token));
      setRequestId(null);
    } catch (rankError) {
      setError(rankError instanceof Error ? tr(rankError.message) : tr('Unable to sort your obstacles.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Box component="section" aria-label={tr('Which obstacle first')} sx={{ mb: 2 }}>
      <Button variant="secondary" disabled={busy} onClick={() => void rank()}>
        {busy ? tr('Sorting…') : tr('Which obstacle should I tackle first?')}
      </Button>
      {error && <Alert severity="error" sx={{ mt: 1 }}>{error}</Alert>}
      {ranking && (
        <Box aria-live="polite" sx={{ mt: 1 }}>
          {ranking.length === 0 && <Typography variant="body2" color="text.secondary">{tr('You have no open obstacles.')}</Typography>}
          {ranking.length > 0 && (
            <Box component="ol" sx={{ m: 0, pl: 2.5 }}>
              {ranking.slice(0, SHOWN).map((item) => (
                <li key={item.id}>
                  <Typography variant="body2">
                    <strong>{item.title}</strong>
                    {` – ${tr(SEVERITY_LABELS[item.severity ?? ''] ?? '')}, `}
                    {tr('holds up {count} blocked task(s), open {days} day(s)', { count: item.blockedTasks, days: item.daysOpen })}
                  </Typography>
                  {item.reason && (
                    <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                      <Chip size="small" label={tr('AI suggestion')} />
                      <Typography variant="body2" color="text.secondary">{item.reason}</Typography>
                    </Box>
                  )}
                </li>
              ))}
            </Box>
          )}
          {!requestId && ranking.length > 0 && (
            <Typography variant="caption" color="text.secondary">
              {tr('Sorted by severity, then blocked tasks held up, then how long each has been open.')}
            </Typography>
          )}
          <SuggestionRating token={token} requestId={requestId} />
        </Box>
      )}
    </Box>
  );
}
