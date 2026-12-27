import { useCallback, useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import { getProfileAssessment, takeProfileAssessment } from '../api/growthApi';
import { WhenToUse } from '../components/growth/WhenToUse';
import { Button } from '../components/common/Button';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { Loading } from '../components/common/Loading';
import { CheckFooter, NotTherapyLine, questionId, ResumeCheck, WayOn } from '../components/growth/CheckProgress';
import { ScaleButtons } from '../components/growth/ScaleButtons';
import { useAuth } from '../context/AuthContext';
import { useKeptAnswers } from '../hooks/useKeptAnswers';
import { useI18n } from '../i18n/I18nContext';
import type { ProfileAssessment, ProfileBand, ProfileTake } from '../types/growth';
import { BAND_HINTS, BAND_LABELS, PROFILE_STATEMENTS } from '../utils/growthContent';
import { PageSection } from './PageSection';

const COUNT = PROFILE_STATEMENTS.length;
const SCORES = [1, 2, 3, 4, 5];

/**
 * V66 (GS-FR-18, GS-FR-19, BR-10): the ten-statement achiever profile, scored
 * 1 to 5. The total gives a band; a new take opens every 90 days and the
 * history stays.
 */
export function ProfileAssessmentPage() {
  const { t } = useI18n();
  const { token } = useAuth();
  const [data, setData] = useState<ProfileAssessment | null>(null);
  const kept = useKeptAnswers('profile', COUNT, SCORES);
  const { answers, answered } = kept;
  const [justTaken, setJustTaken] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!token) return;
    setLoadError('');
    try {
      setData(await getProfileAssessment(token));
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : t('Unable to load the assessment.'));
    }
  }, [token, t]);

  useEffect(() => {
    void load();
  }, [load]);

  const total = answers.reduce<number>((sum, answer) => sum + (answer ?? 0), 0);

  async function submit() {
    if (!token || answered < COUNT) return;
    setSaving(true);
    setSaveError('');
    try {
      setData(await takeProfileAssessment(token, answers.map((answer) => answer ?? 0)));
      kept.forget();
      setJustTaken(true);
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : t('Unable to save.'));
    } finally {
      setSaving(false);
    }
  }

  const latest = data?.takes[0];
  // V68 GM-FR-10: a retake is compared with the take before it; the first take is not.
  const previous = data?.takes[1];
  const comparison = latest && previous ? retakeComparison(latest, previous, data?.nextRetakeOn ?? '', t) : null;

  return (
    <PageSection title={t('Profile Assessment')} subtitle={t('Ten statements, each 1 to 5: where you stand today as an achiever')}>
      <WhenToUse page="profile-assessment" />
      {loadError && <ErrorMessage message={loadError} onRetry={() => void load()} />}
      {!data && !loadError && <Loading />}
      {data && (
        <Stack spacing={2}>
          {latest && (
            <Card variant="outlined">
              <CardContent>
                <Typography variant="subtitle1" component="h2">
                  {t('Latest result: {total} of 50, {band}', { total: latest.total, band: t(BAND_LABELS[latest.band]) })}
                </Typography>
                {comparison && <Typography variant="body1" sx={{ mt: 0.5 }} role="status">{comparison}</Typography>}
                <Typography variant="body2" sx={{ mt: 0.5 }}>{t(BAND_HINTS[latest.band])}</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                  {t('Taken on {date}.', { date: latest.takenOn })}{' '}
                  {data.canTake ? t('You can take it again now.') : t('Your next take opens on {date}.', { date: data.nextRetakeOn ?? '' })}
                </Typography>
                <WayOn to="/modules" justTaken={justTaken}>{t('Go to Session Path')}</WayOn>
              </CardContent>
            </Card>
          )}

          {data.canTake && kept.paused && <ResumeCheck check="profile" kept={kept} count={COUNT} />}
          {data.canTake && !kept.paused ? (
            <Card>
              <CardContent>
                <Typography variant="body2" sx={{ mb: 2 }}>
                  {t('1 means "not like me at all", 5 means "very much like me". Answer for how you act, not how you wish to act.')}
                </Typography>
                <Stack component="ol" spacing={2} sx={{ pl: 2, m: 0 }}>
                  {PROFILE_STATEMENTS.map((statement, index) => (
                    <li key={statement} id={questionId('profile', index)}>
                      <Typography variant="body1" id={`profile-${index}`}>{t(statement)}</Typography>
                      <ScaleButtons label={t(statement)} min={1} max={5} value={answers[index]}
                        low={t('Not like me at all')} high={t('Very much like me')} onChange={(value) => kept.answer(index, value)} />
                    </li>
                  ))}
                </Stack>
                {saveError && <Alert severity="error" sx={{ mt: 2 }}>{saveError}</Alert>}
                <CheckFooter check="profile" kept={kept} count={COUNT}
                  status={t('{answered} of {count} answered, total so far {total}', { answered, count: COUNT, total })}>
                  <Button onClick={() => void submit()} disabled={saving || answered < COUNT}>
                    {t('Save my answers')}
                  </Button>
                </CheckFooter>
              </CardContent>
            </Card>
          ) : null}

          {data.takes.length > 0 && (
            <Card variant="outlined">
              <CardContent>
                <Typography variant="subtitle1" component="h2">{t('History')}</Typography>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>{t('Date')}</TableCell>
                      <TableCell align="right">{t('Total')}</TableCell>
                      <TableCell>{t('Band')}</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {data.takes.map((take) => (
                      <TableRow key={take.id}>
                        <TableCell>{take.takenOn}</TableCell>
                        <TableCell align="right">{take.total}</TableCell>
                        <TableCell>{t(BAND_LABELS[take.band])}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          )}
          <NotTherapyLine />
        </Stack>
      )}
    </PageSection>
  );
}

const BAND_ORDER: Record<ProfileBand, number> = { DRIFTER: 0, PURSUER: 1, ACHIEVER: 2 };

/** V68 GM-FR-10: the retake line: up a band, the same band or down a band. */
export function retakeComparison(latest: ProfileTake, previous: ProfileTake, nextOn: string,
  t: (key: string, values?: Record<string, string | number>) => string): string {
  const diff = latest.total - previous.total;
  const signed = diff > 0 ? `+${diff}` : diff < 0 ? `\u2212${-diff}` : t('no change');
  const values = { total: latest.total, band: t(BAND_LABELS[latest.band]), old: t(BAND_LABELS[previous.band]), n: signed, date: nextOn };
  const order = BAND_ORDER[latest.band] - BAND_ORDER[previous.band];
  if (order > 0) return t('{total} of 50 · {band}. Up from {old} ({n}).', values);
  if (order < 0) return t('{total} of 50 · {band}. Down from {old} ({n}). Scores go up and down; your next take opens on {date}.', values);
  return t('{total} of 50 · {band}. Same band as last time ({n}).', values);
}
