import { useEffect, useState } from 'react';
import Typography from '@mui/material/Typography';
import { useAuth } from '../../context/AuthContext';
import { tr } from '../../i18n/translate';
import { localDateIso } from '../../utils/localDate';
import { Button } from '../common/Button';
import { announceRecordsChanged } from '../in-place/recordsChanged';
import { Modal } from '../common/Modal';
import { MoveDatesDialog } from './MoveDatesDialog';
import { DREAM_RESUMED, type ResumedDream } from './resumeOffer';

/** V112 (FR-112-33): the one offer after a pause, on whatever page the dream was made active. */
export function ResumeDreamOffer() {
  const { token } = useAuth();
  const [dream, setDream] = useState<ResumedDream | null>(null);
  const [showing, setShowing] = useState(false);

  useEffect(() => {
    const offer = (event: Event) => {
      setShowing(false);
      setDream((event as CustomEvent<ResumedDream>).detail);
    };
    window.addEventListener(DREAM_RESUMED, offer);
    return () => window.removeEventListener(DREAM_RESUMED, offer);
  }, []);

  if (!dream || !token) return null;
  const close = () => setDream(null);
  if (showing) {
    return (
      <MoveDatesDialog token={token} today={localDateIso()} target={{ kind: 'DREAM', id: dream.id, title: dream.title }}
        initial={{ withChildren: true, toDate: dream.toDate }} onClose={close}
        onChanged={announceRecordsChanged} />
    );
  }
  return (
    <Modal
      title={tr('Move {title}', { title: dream.title })}
      onClose={close}
      footer={(
        <>
          <Button variant="secondary" onClick={close}>{tr('Keep them')}</Button>
          <Button onClick={() => setShowing(true)}>{tr('Show the dates')}</Button>
        </>
      )}
    >
      <Typography sx={{ pt: 1 }}>
        {tr('This dream was paused, and last changed {days} days ago. Move its open dates {days} days later?', { days: dream.days })}
      </Typography>
    </Modal>
  );
}
