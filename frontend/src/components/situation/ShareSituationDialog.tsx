import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { shareSituation } from '../../api/situationApi';
import { useDialogAction } from '../../hooks/useDialogAction';
import { useI18n } from '../../i18n/I18nContext';
import type { SituationShare } from '../../types/situation';
import { Button } from '../common/Button';
import { FormError } from '../common/FormError';
import { Modal } from '../common/Modal';
import { CoachSituationView } from './CoachSituationView';

type ShareSituationDialogProps = { token: string; share: SituationShare; onSaved: (share: SituationShare) => void; onClose: () => void };

/** V134 (FR-134-34): what the coach will see, before it is turned on. */
export function ShareSituationDialog({ token, share, onSaved, onClose }: Readonly<ShareSituationDialogProps>) {
  const { t } = useI18n();
  const action = useDialogAction({ keepsText: false });
  const name = share.coachName ?? '';

  async function turnOn() {
    if (await action.run(async () => onSaved(await shareSituation(token, true)), t('The sharing could not be changed.'))) onClose();
  }

  return (
    <Modal title={t('What {name} will see', { name })} onClose={onClose} locked={action.locked} fullScreenOnPhone>
      <Stack spacing={2}>
        <Typography variant="body2">
          {t('They read this, and later changes to it. They cannot change it. Your files, amounts of money, warnings about money and private parts are never shown.')}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {t('Something should not be here? Close this, tick Keep private from my coach on that part, and save it.')}
        </Typography>
        <Box sx={{ border: 1, borderColor: 'divider', borderRadius: 'var(--style-radius-control)', p: 1.5 }}><CoachSituationView view={share.preview} /></Box>
        <FormError failure={action.failure} slow={action.slow} />
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
          <Button busy={action.running} disabled={action.locked} onClick={() => void turnOn()}>{t('Share with {name}', { name })}</Button>
          <Button variant="secondary" disabled={action.locked} onClick={onClose}>{t('Cancel')}</Button>
        </Box>
      </Stack>
    </Modal>
  );
}
