import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import { getCommunicationMessage } from '../api/communicationApi';
import { getObstacle, updateObstacle } from '../api/obstacleApi';
import { answerFollowUp } from '../api/followUpApi';
import type { LoopAnswer } from '../types/vision';
import { Button } from '../components/common/Button';
import { Textarea } from '../components/common/Textarea';
import { tr } from '../i18n/translate';
import { communicationStatusLabels } from '../utils/enumLabels';
import type { FollowUp } from '../types/vision';
import { helperLinkRequest, obstacleToRequest } from '../utils/obstacleRequest';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

/** "Not yet" puts off the question about one obstacle for this many days (BRD 44 risks). */
export const SNOOZE_DAYS = 3;
const SNOOZE_KEY = 'vms-close-loop-snooze';

function snoozes(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(SNOOZE_KEY) ?? '{}') as Record<string, string>;
  } catch {
    return {};
  }
}

/** Whether the question about this obstacle is put off until a later day. */
export function isSnoozed(obstacleId: number, today = new Date()): boolean {
  const until = snoozes()[String(obstacleId)];
  return Boolean(until && new Date(until) > today);
}

function snooze(obstacleId: number, today = new Date()) {
  const until = new Date(today.getFullYear(), today.getMonth(), today.getDate() + SNOOZE_DAYS);
  try {
    localStorage.setItem(SNOOZE_KEY, JSON.stringify({ ...snoozes(), [String(obstacleId)]: until.toISOString() }));
  } catch {
    // Unwritable storage: the question may come back sooner; nothing breaks.
  }
}

type PromptApi = {
  /** Call after a task or step is completed, with the follow-up it is (if any). */
  afterComplete: (followUp: FollowUp | undefined) => void;
};

const NextActionPromptContext = createContext<PromptApi>({ afterComplete: () => undefined });

export function useNextActionPrompts(): PromptApi {
  return useContext(NextActionPromptContext);
}

/**
 * V44 — closing the loop.
 *
 * FR-30, FR-31: when an obstacle's action is completed, ask "Is it resolved?"
 * with Yes / Not yet / Add next action. Yes asks for the root cause (V19 needs
 * one to resolve), then resolves; the task it blocked leaves Blocked on the
 * server unless another open obstacle remains (AC-07). Not yet puts the
 * question off for three days; it is never asked twice in one session.
 *
 * FR-32: when a follow-up with a partner is completed, offer to log the
 * contact, where the partner's stage can move too.
 */
export function NextActionPromptProvider({ children }: { children: ReactNode }) {
  const { token } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [asking, setAsking] = useState<FollowUp | null>(null);
  const [askedThisSession] = useState(() => new Set<number>());
  const [stage, setStage] = useState<'ASK' | 'ROOT_CAUSE'>('ASK');
  const [rootCause, setRootCause] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const afterComplete = useCallback((followUp: FollowUp | undefined) => {
    if (!followUp || followUp.sourceArchived) {
      return;
    }
    if (followUp.sourceType === 'OBSTACLE') {
      if (askedThisSession.has(followUp.sourceId) || isSnoozed(followUp.sourceId)) {
        return;
      }
      askedThisSession.add(followUp.sourceId);
      setStage('ASK');
      setRootCause('');
      setError('');
      setAsking(followUp);
      return;
    }
    if (followUp.sourceType === 'MESSAGE' && token) {
      // V48 (FR-48-14, AC-48-16): the message's status follows its task; say what it became.
      void getCommunicationMessage(token, followUp.sourceId)
        .then((message) => showToast(tr('Message "{subject}" is now {status}.', {
          subject: message.subject || followUp.sourceLabel, status: communicationStatusLabels[message.status],
        })))
        .catch(() => undefined);
      return;
    }
    const partnerId = followUp.sourceType === 'PARTNER' ? followUp.sourceId : followUp.partnerId;
    if (partnerId && (followUp.sourceType === 'PARTNER' || followUp.sourceType === 'CONTACT_POINT')) {
      showToast(tr('Done. Log how the contact went?'), {
        action: { label: tr('Log contact'), onClick: () => navigate(`/partners/${partnerId}?log=1`) },
      });
    }
  }, [askedThisSession, navigate, showToast, token]);

  /** NFR-07: each answer is kept in the audit trail; a failure there never blocks the answer itself. */
  function recordAnswer(followUp: FollowUp, answer: LoopAnswer) {
    if (token) {
      void answerFollowUp(token, followUp.id, answer).catch(() => undefined);
    }
  }

  async function startResolve() {
    if (!asking || !token) return;
    setError('');
    try {
      const obstacle = await getObstacle(token, asking.sourceId);
      setRootCause(obstacle.rootCause ?? '');
      setStage('ROOT_CAUSE');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : tr('Could not load the obstacle.'));
    }
  }

  async function resolve() {
    if (!asking || !token) return;
    if (!rootCause.trim()) {
      setError(tr('Say what the root cause was, in a few words.'));
      return;
    }
    setSaving(true);
    setError('');
    try {
      const obstacle = await getObstacle(token, asking.sourceId);
      const helpers = (obstacle.helpers ?? []).map(helperLinkRequest);
      await updateObstacle(token, obstacle.id, obstacleToRequest({ ...obstacle, status: 'RESOLVED', rootCause: rootCause.trim() }, helpers));
      showToast(tr('Obstacle resolved.'));
      recordAnswer(asking, 'RESOLVED');
      setAsking(null);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : tr('Could not resolve the obstacle.'));
    } finally {
      setSaving(false);
    }
  }

  const value = useMemo(() => ({ afterComplete }), [afterComplete]);

  return (
    <NextActionPromptContext.Provider value={value}>
      {children}
      {asking && (
        <Dialog open onClose={() => setAsking(null)} maxWidth="xs" fullWidth aria-labelledby="close-loop-title">
          <DialogTitle id="close-loop-title">{tr('Is "{title}" resolved?', { title: asking.sourceLabel })}</DialogTitle>
          <DialogContent>
            {stage === 'ASK' ? (
              <DialogContentText>{tr('Its next action, "{action}", is done.', { action: asking.title })}</DialogContentText>
            ) : (
              <label>
                {tr('Root cause')}
                <Textarea value={rootCause} onChange={(event) => setRootCause(event.target.value)} autoFocus aria-label={tr('Root cause')} />
              </label>
            )}
            {error && <p className="inline-edit-error" role="alert">{error}</p>}
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2, flexWrap: 'wrap', gap: 1 }}>
            {stage === 'ASK' ? (
              <>
                <Button type="button" onClick={() => void startResolve()}>{tr('Yes')}</Button>
                <Button type="button" variant="secondary" onClick={() => { snooze(asking.sourceId); recordAnswer(asking, 'NOT_YET'); setAsking(null); }}>{tr('Not yet')}</Button>
                <Button type="button" variant="secondary" onClick={() => { recordAnswer(asking, 'ADD_NEXT'); setAsking(null); navigate(`/obstacles?act=${asking.sourceId}`); }}>
                  {tr('Add next action')}
                </Button>
              </>
            ) : (
              <>
                <Button type="button" onClick={() => void resolve()} disabled={saving}>{tr('Resolve')}</Button>
                <Button type="button" variant="secondary" onClick={() => setAsking(null)}>{tr('Cancel')}</Button>
              </>
            )}
          </DialogActions>
        </Dialog>
      )}
    </NextActionPromptContext.Provider>
  );
}
