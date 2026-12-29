import { useCallback, useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { listHelpers } from '../api/helperApi';
import { listPartners } from '../api/partnerApi';
import { confirmSituation, getCurrentSituation } from '../api/situationApi';
import { Button } from '../components/common/Button';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { FormError } from '../components/common/FormError';
import { Loading } from '../components/common/Loading';
import type { KnownPerson } from '../components/situation/EntryRows';
import { FilesCard } from '../components/situation/FilesCard';
import { OwnFieldsCard } from '../components/situation/OwnFieldsCard';
import { PartCard } from '../components/situation/PartCard';
import { ShareWithCoachCard } from '../components/situation/ShareWithCoachCard';
import { useAuth } from '../context/AuthContext';
import { useDialogAction } from '../hooks/useDialogAction';
import { formatDate } from '../i18n/formatDate';
import { useI18n } from '../i18n/I18nContext';
import type { CurrentSituation, SituationPart } from '../types/situation';
import { failureText } from '../utils/formErrors';
import { PageSection } from './PageSection';

const ORDER: SituationPart[] = ['WORK', 'BACKGROUND', 'SKILLS', 'RESOURCES'];

/** V134 (FR-134-01 to 07): what a person has today, used for all their dreams. Nothing on it is required. */
export function MySituationPage() {
  const { t } = useI18n();
  const { token } = useAuth();
  const [situation, setSituation] = useState<CurrentSituation | null>(null);
  const [people, setPeople] = useState<KnownPerson[]>([]);
  const [error, setError] = useState('');
  const check = useDialogAction({ keepsText: false });

  const load = useCallback(async () => {
    if (!token) return;
    setError('');
    try {
      setSituation(await getCurrentSituation(token));
    } catch (failure) {
      setError(failureText(failure, t('Your situation could not be loaded.')));
    }
  }, [token, t]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!token) return;
    // Without them a name can still be typed.
    Promise.all([listPartners(token, 0, 200), listHelpers(token)]).then(([partners, helpers]) => setPeople([
      ...partners.content.map((partner) => ({ key: `p${partner.id}`, name: partner.name, partnerId: partner.id, helperId: null })),
      ...helpers.content.map((helper) => ({ key: `h${helper.id}`, name: helper.name, partnerId: null, helperId: helper.id })),
    ])).catch(() => setPeople([]));
  }, [token]);

  function stillRight() {
    if (token) void check.run(async () => setSituation(await confirmSituation(token)), t('This could not be saved.'));
  }

  return (
    <PageSection title={t('My situation')} subtitle={t('What you have today, for all your dreams. Fill in what you like; nothing is required.')}>
      {error && <ErrorMessage message={error} onRetry={() => void load()} />}
      {!situation && !error && <Loading />}
      {situation && token && (
        <Stack spacing={2}>
          <Typography variant="body2" color="text.secondary">
            {t('Do not write ID or bank numbers, your salary or total savings, or anything about religion, health or family status.')}
          </Typography>
          {situation.checkDue && (
            <Alert severity="info" action={<Button variant="secondary" busy={check.running} onClick={stillRight}>{t('Yes, still right')}</Button>}>
              {t('Is this still right? You last checked it on {date}. If something changed, update it below.', { date: formatDate(new Date(situation.checkedAt ?? 0)) })}
            </Alert>
          )}
          <FormError failure={check.failure} slow={check.slow} />
          {!situation.checkDue && situation.checkedAt && (
            <Typography variant="body2" color="text.secondary">{t('Last checked on {date}', { date: formatDate(new Date(situation.checkedAt)) })}</Typography>
          )}
          <FilesCard token={token} situation={situation} onSaved={setSituation} />
          {ORDER.map((part) => (
            <PartCard key={part} token={token} part={part} situation={situation} people={people} onSaved={setSituation} />
          ))}
          <OwnFieldsCard token={token} situation={situation} onSaved={setSituation} />
          <ShareWithCoachCard token={token} />
        </Stack>
      )}
    </PageSection>
  );
}
