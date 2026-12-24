import { useEffect, useState } from 'react';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Typography from '@mui/material/Typography';
import { BEHAVIOUR_CHECK_REQUIRED, behaviourCheckSettled } from '../../api/apiClient';
import { pauseBehaviourCheck, verifyBehaviourCheck } from '../../api/behaviourCheckApi';
import { useAuth } from '../../context/AuthContext';
import { useBehaviourCheck } from '../../hooks/useBehaviourCheck';
import { tr } from '../../i18n/translate';
import { Button } from '../common/Button';
import { StepUpDialog } from '../step-up/StepUpDialog';

type Stage = 'closed' | 'asked' | 'code' | 'verified';

/**
 * V92 (BRD V92.0.0, FR-92-32 to FR-92-38): runs the behaviour check on every
 * signed-in screen. With "Only record" it shows nothing. With "Ask to verify",
 * when the check asks, or the server refuses a call with
 * BEHAVIOUR_CHECK_REQUIRED, it asks "Is it still you?". The page underneath is
 * left as it was, so unsaved text stays, and the refused call is sent again
 * after the code (apiClient). No time limit apart from the code's own
 * (NFR-92-07).
 */
export function BehaviourGate() {
  const { token, logout } = useAuth();
  const check = useBehaviourCheck(token);
  const { verifyRequired, setVerifyRequired, refresh } = check;
  const [stage, setStage] = useState<Stage>('closed');
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const open = () => setVerifyRequired(true);
    window.addEventListener(BEHAVIOUR_CHECK_REQUIRED, open);
    return () => window.removeEventListener(BEHAVIOUR_CHECK_REQUIRED, open);
  }, [setVerifyRequired]);

  useEffect(() => {
    if (verifyRequired) setStage((current) => (current === 'closed' ? 'asked' : current));
  }, [verifyRequired]);

  if (!token || stage === 'closed') return null;

  const signOut = () => {
    behaviourCheckSettled(false);
    setStage('closed');
    setVerifyRequired(false);
    logout();
  };

  const verified = async (challengeId: number | undefined) => {
    try {
      await verifyBehaviourCheck(token, challengeId);
      setFailed(false);
      setVerifyRequired(false);
      setStage('verified');
      behaviourCheckSettled(true);
      void refresh();
    } catch {
      setFailed(true);
      setStage('asked');
    }
  };

  const goOn = () => setStage('closed');

  const stopAsking = async () => {
    setStage('closed');
    await pauseBehaviourCheck(token).catch(() => undefined);
    void refresh();
  };

  if (stage === 'code') {
    return <StepUpDialog token={token} action="BEHAVIOUR_CHECK" onVerified={(id) => void verified(id)}
      onCancel={() => setStage('asked')} />;
  }

  if (stage === 'verified') {
    return (
      <Dialog open onClose={goOn} aria-labelledby="behaviour-verified-title">
        <DialogTitle id="behaviour-verified-title">{tr('Thank you')}</DialogTitle>
        <DialogContent>
          <Typography variant="body2">{tr('You can go on. Your unsaved work is still here.')}</Typography>
        </DialogContent>
        <DialogActions>
          <Button variant="secondary" onClick={() => void stopAsking()}>{tr('This was me, stop asking')}</Button>
          <Button onClick={goOn}>{tr('Go on')}</Button>
        </DialogActions>
      </Dialog>
    );
  }

  return (
    <Dialog open aria-labelledby="behaviour-asked-title" aria-describedby="behaviour-asked-text">
      <DialogTitle id="behaviour-asked-title">{tr('Is it still you?')}</DialogTitle>
      <DialogContent>
        <Typography id="behaviour-asked-text" variant="body2">
          {tr('Your typing looks different from usual. This can happen. Please verify to go on.')}
        </Typography>
        {failed && (
          <Typography variant="body2" color="error" role="alert" sx={{ mt: 1 }}>
            {tr('That did not work. Please try again.')}
          </Typography>
        )}
      </DialogContent>
      <DialogActions>
        <Button variant="secondary" onClick={signOut}>{tr('Sign out')}</Button>
        <Button onClick={() => setStage('code')}>{tr("Verify it's you")}</Button>
      </DialogActions>
    </Dialog>
  );
}
