import { useCallback, useEffect, useState } from 'react';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardHeader from '@mui/material/CardHeader';
import Typography from '@mui/material/Typography';
import { getSituationShare, shareSituation } from '../../api/situationApi';
import { useDialogAction } from '../../hooks/useDialogAction';
import { formatDate } from '../../i18n/formatDate';
import { useI18n } from '../../i18n/I18nContext';
import type { SituationShare } from '../../types/situation';
import { Button } from '../common/Button';
import { FormError } from '../common/FormError';
import { LoadFailed } from '../common/LoadFailed';
import { ShareSituationDialog } from './ShareSituationDialog';

/** V134 (FR-134-34): off until I turn it on; stopping works at once. Only shown to somebody who has a coach. */
export function ShareWithCoachCard({ token }: Readonly<{ token: string }>) {
  const { t } = useI18n();
  const [share, setShare] = useState<SituationShare | null>(null);
  const [failed, setFailed] = useState(false);
  const [showing, setShowing] = useState(false);
  const action = useDialogAction({ keepsText: false });

  const load = useCallback(async () => {
    try {
      setShare(await getSituationShare(token));
      setFailed(false);
      return true;
    } catch {
      setFailed(true);
      return false;
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  if (failed) return <LoadFailed text={t('The sharing with your coach could not be loaded.')} onRetry={() => void load()} />;
  if (!share?.available) return null;
  const name = share.coachName ?? '';

  const stop = () => action.run(async () => setShare(await shareSituation(token, false)), t('The sharing could not be changed.'));

  return (
    <Card component="section" aria-label={t('Share with my coach')}>
      <CardHeader title={t('Share with my coach')} titleTypographyProps={{ variant: 'subtitle1', component: 'h2', fontWeight: 600 }} />
      <CardContent sx={{ pt: 0, display: 'grid', gap: 1.5 }}>
        <Typography variant="body2" role="status">
          {share.shared && share.sharedOn ? t('{name} can read your situation and your strengths and gaps since {date}.', { name, date: formatDate(new Date(share.sharedOn)) })
            : t('{name} cannot see this page. You can share it, and stop at any time.', { name })}
        </Typography>
        <FormError failure={action.failure} slow={action.slow} />
        <Box>
          {share.shared ? <Button variant="secondary" busy={action.running} onClick={() => void stop()}>{t('Stop sharing')}</Button>
            // Read again, so that what is shown is what is saved now.
            : <Button variant="secondary" onClick={() => void load().then((done) => done && setShowing(true))}>{t('See what {name} will see', { name })}</Button>}
        </Box>
      </CardContent>
      {showing && <ShareSituationDialog token={token} share={share} onSaved={setShare} onClose={() => setShowing(false)} />}
    </Card>
  );
}
