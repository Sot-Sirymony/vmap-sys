import { FormEvent, useCallback, useEffect, useState } from 'react';
import { PageNotices } from '../components/common/PageNotices';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardHeader from '@mui/material/CardHeader';
import Stack from '@mui/material/Stack';
import Link from '@mui/material/Link';
import Typography from '@mui/material/Typography';
import { useLocation, useNavigate, useSearchParams } from 'react-router';
import { getChainAssessments, saveChainAssessment } from '../api/chainAssessmentApi';
import { WhenToUse } from '../components/growth/WhenToUse';
import { Button } from '../components/common/Button';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { Loading } from '../components/common/Loading';
import { useAuth } from '../context/AuthContext';
import { CheckFooter, NotTherapyLine, questionId, ResumeCheck } from '../components/growth/CheckProgress';
import { FullChainCheck } from '../components/growth/FullChainCheck';
import { ScaleButtons } from '../components/growth/ScaleButtons';
import { useKeptAnswers } from '../hooks/useKeptAnswers';
import { AssessmentExplainCard } from '../components/ai/AssessmentExplainCard';
import type { ChainAssessmentSummary, ChainScoreKey } from '../types/vision';
import { localDateIso } from '../utils/localDate';
import { useI18n } from '../i18n/I18nContext';
import { PageSection } from './PageSection';
import { HelpWithThis, PageAssistantProvider, PageHelpButton } from '../components/ai/page-assistant/PageAssistant';
import { hasPractice, PRACTICE_ID, PracticeCard, WhatChangedCard } from '../components/assessment/AssessmentHelpers';
import { MyInnerBlockersCard } from '../components/inner-blockers/MyInnerBlockersCard';
import { quickStrength, strengthText } from '../utils/barrierStrength';
import { formatDay } from '../utils/formatDay';
import { STATEMENT_GUIDE } from '../utils/assessmentContent';
import { CHAINS, chainScore, fearLinkSuggested, retiredChainsIn } from '../utils/chains';

const SCORES = [1, 2, 3, 4, 5];


/** FR-71: the six-chain self-assessment, its retake, and progress from the baseline. */
export function AssessmentPage() {
  const { t } = useI18n();
  const { token } = useAuth();
  const navigate = useNavigate();
  const { hash } = useLocation();
  // V57 (FR-57-12, AC-57-12): started from step 2 of Build my plan, the page offers the way back after saving.
  const [searchParams] = useSearchParams();
  const buildDreamId = searchParams.get('from') === 'build' && /^\d+$/.test(searchParams.get('dreamId') ?? '')
    ? Number(searchParams.get('dreamId')) : null;
  const [justSaved, setJustSaved] = useState(false);
  // V107 (FR-107-24): with a result, the statements open on request, so the page has one solid button at most.
  const [again, setAgain] = useState(false);
  const [summary, setSummary] = useState<ChainAssessmentSummary | null>(null);
  const kept = useKeptAnswers('quick-check', CHAINS.length, SCORES);
  const [loadError, setLoadError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);
  // V15 (AH-FR-23): which statements have their plain explanation open.
  const [explained, setExplained] = useState<Partial<Record<ChainScoreKey, boolean>>>({});

  const load = useCallback(async () => {
    if (!token) {
      return;
    }
    setLoadError('');
    try {
      setSummary(await getChainAssessments(token));
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : t('Unable to load your assessment.'));
    }
  }, [token]);

  // V36 (D-36-2): links from Strengths and Gaps open this page at My inner blockers, once it has loaded.
  const loaded = summary !== null;
  useEffect(() => {
    if (loaded && hash === '#my-inner-blockers') {
      document.getElementById('my-inner-blockers-section')?.scrollIntoView?.({ block: 'start' });
    }
  }, [loaded, hash]);

  useEffect(() => {
    void load();
  }, [load]);

  const complete = kept.missing.length === 0;
  const scores = Object.fromEntries(CHAINS.map((chain, index) => [chain.key, kept.answers[index]])) as Record<ChainScoreKey, number | null>;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!token || !complete) {
      return;
    }
    setSaving(true);
    setSaveError('');
    try {
      // V17 BL-FR-30: the six current chains, all answered (complete is checked above).
      await saveChainAssessment(token, {
        takenOn: localDateIso(),
        settlingScore: scores.settlingScore as number,
        fearScore: scores.fearScore as number,
        criticismScore: scores.criticismScore as number,
        prioritiesScore: scores.prioritiesScore as number,
        persistenceScore: scores.persistenceScore as number,
        visionScore: scores.visionScore as number,
      });
      kept.forget();
      setAgain(false);
      setJustSaved(true);
      await load();
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : t('Unable to save your assessment.'));
    } finally {
      setSaving(false);
    }
  }

  const assessments = summary?.assessments ?? [];
  const baseline = assessments[0];
  const latest = assessments[assessments.length - 1];
  // V17 BL-FR-31: a chain is compared from the first take that measured it; retired chains are labelled.
  const firstMeasured = (key: ChainScoreKey) => assessments.find((take) => chainScore(take, key) !== null);
  const retired = retiredChainsIn(assessments);
  const showForm = !baseline || again || buildDreamId !== null || kept.answered > 0;
  const quickPoints = (score: number | null) => (score === null ? null
    : t('{strength} · {score} of {max}', { strength: strengthText(quickStrength(score)), score, max: 5 }));

  function goToPractice() {
    const practice = document.getElementById(PRACTICE_ID);
    practice?.scrollIntoView?.({ block: 'start' });
    practice?.focus({ preventScroll: true });
  }

  return (
    // V15 (AH-FR-01): the page assistant on the Assessment page. It never suggests a score (AH-FR-24).
    <PageAssistantProvider page="ASSESSMENT">
    <PageSection
      title={t('Chain Assessment')}
      subtitle={t('See how much each of six common barriers holds you back')}
      actions={(
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
          <PageHelpButton />
          <Button variant="secondary" onClick={() => navigate('/strengths')}>{t('Strengths and Gaps')}</Button>
        </Box>
      )}
    >
      <WhenToUse page="assessment" />
      {/* V78 (FR-78-06): the saved note and the retake notes share one notice area. */}
      <PageNotices notices={[
        justSaved && buildDreamId === null && {
          // V107 (FR-107-27): one way on, to this week's practice.
          key: 'saved', text: t('Your check is saved.'),
          action: latest && hasPractice(latest) && <Button variant="secondary" onClick={goToPractice}>{t("Go to this week's practice")}</Button>,
        },
        justSaved && buildDreamId !== null && {
          key: 'saved-build',
          text: t('Your check is saved. Your plan shows the new result.'),
          action: <Button variant="secondary" onClick={() => navigate(`/dreams/${buildDreamId}/build?stage=INNER`)}>{t('Back to your plan')}</Button>,
        },
        summary?.retakeAfterModule && !summary.retakeSuggested && {
          // V15 (AH-FR-28): a rule, no AI.
          key: 'retake-module',
          text: t('It has been 4 weeks or more since your last assessment, and you have finished a module since. Take it again to see what has changed.'),
        },
        summary?.retakeSuggested && {
          key: 'retake',
          text: `${t('It has been 12 weeks or more since your last assessment. Take it again to see what has changed.')} ${t('Look again at your strengths and gaps too.')}`,
          action: <Button variant="text" onClick={() => navigate('/strengths')}>{t('Strengths and Gaps')}</Button>,
        },
      ]} />
      {loadError && <ErrorMessage message={loadError} onRetry={() => void load()} />}
      {!summary && !loadError && <Loading />}
      {summary && (
        <Stack spacing={2}>
          <div>
            <Typography variant="h6" component="h2">{t('Quick check: 2 minutes')}</Typography>
            <Typography variant="body2" color="text.secondary">
              {t('This one shows at a glance what holds you back, and gives you a practice for this week.')}{' '}
              {latest && t('Taken on {date}.', { date: formatDay(latest.takenOn) })}{' '}{latest && t('You can take it again at any time.')}
            </Typography>
          </div>
          {baseline && (
            <Card>
              <CardHeader
                action={<HelpWithThis area="result" label={t('your result')} />}
                title={t('Your results')}
                subheader={summary.improvementPercent === null || summary.improvementPercent === undefined
                  ? t('Baseline taken {date}, averaging {score} of 5', { date: baseline.takenOn, score: baseline.averageScore })
                  : t('{percent}% since your baseline on {date}', { percent: `${summary.improvementPercent > 0 ? '+' : ''}${summary.improvementPercent}`, date: baseline.takenOn })}
              />
              <CardContent>
                <Box component="table" sx={{ width: '100%', borderCollapse: 'collapse', '& th, & td': { textAlign: 'left', py: 0.5 } }}>
                  <thead>
                    <tr>
                      <th scope="col">{t('Barrier')}</th>
                      <th scope="col">{t('Baseline')}</th>
                      <th scope="col">{t('Latest')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {CHAINS.map((chain) => (
                      <tr key={chain.key}>
                        <td>{t(chain.label)}</td>
                        <td>{chainScore(firstMeasured(chain.key), chain.key) ?? '—'}</td>
                        <td>{quickPoints(chainScore(latest, chain.key)) ?? t('Not measured yet')}</td>
                      </tr>
                    ))}
                    {retired.map((chain) => (
                      <tr key={chain.key} className="chain-retired">
                        <td>{t(chain.label)}</td>
                        <td>{chainScore(assessments.find((take) => chainScore(take, chain.key) !== null), chain.key)}</td>
                        <td>{t('No longer measured (moved to step gaps)')}</td>
                      </tr>
                    ))}
                  </tbody>
                </Box>
                <Typography variant="body2" color="text.secondary">{t('Fewer points mean that it holds you back more.')}</Typography>
                {fearLinkSuggested(latest) && (
                  // V17 BL-FR-34: a low fear or criticism score links to the fear journal.
                  <Alert severity="info" sx={{ mt: 2 }}
                    action={<Button variant="secondary" onClick={() => navigate('/journal?newFear=1')}>{t('Write it down in the fear journal')}</Button>}>
                    {t('Fear of failure or criticism is holding you back right now. Writing the fear down and planning one small test makes it smaller.')}
                  </Alert>
                )}
              </CardContent>
            </Card>
          )}

          {baseline && token && <AssessmentExplainCard token={token} />}
          {latest && token && <PracticeCard token={token} latest={latest} />}
          {assessments.length > 1 && token && <WhatChangedCard token={token} />}
          {!showForm && <Box><Button variant="secondary" onClick={() => setAgain(true)}>{t('Take it again')}</Button></Box>}
          {showForm && kept.paused && <ResumeCheck check="quick-check" kept={{ ...kept, forget: () => { kept.forget(); setAgain(true); } }} count={CHAINS.length} />}
          {showForm && !kept.paused && <Card>
            <CardHeader
              title={baseline ? t('Take it again') : t('Take your baseline')}
              subheader={t('Saving twice in one day replaces that day.')}
            />
            <CardContent>
              <Box component="form" onSubmit={(event) => void handleSubmit(event)} sx={{ display: 'grid', gap: 2 }}>
                {CHAINS.map((chain, index) => (
                  <Box key={chain.key} id={questionId('quick-check', index)}>
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, flexWrap: 'wrap' }}>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>{t(chain.label)}</Typography>
                      <HelpWithThis area={`statement:${chain.key}`} title={t(chain.label)} />
                    </Box>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>{t(chain.question)}</Typography>
                    <Link component="button" type="button" variant="body2" aria-expanded={Boolean(explained[chain.key])}
                      onClick={() => setExplained((current) => ({ ...current, [chain.key]: !current[chain.key] }))} sx={{ mb: 0.5 }}>
                      {t('What does this mean?')}
                    </Link>
                    {explained[chain.key] && (
                      <Box sx={{ p: 1, mb: 1, borderRadius: 'var(--style-radius-control)', bgcolor: 'action.hover' }}>
                        <Typography variant="body2">{t(STATEMENT_GUIDE[chain.key].meaning)}</Typography>
                        <Typography variant="body2" color="text.secondary">{t(STATEMENT_GUIDE[chain.key].low)}</Typography>
                        <Typography variant="body2" color="text.secondary">{t(STATEMENT_GUIDE[chain.key].high)}</Typography>
                        <Typography variant="caption" color="text.secondary">{t('The score is your own judgement.')}</Typography>
                      </Box>
                    )}
                    <ScaleButtons label={t(chain.label)} min={1} max={5} value={kept.answers[index]}
                      low={t('Rarely true')} high={t('Almost always true')} onChange={(score) => kept.answer(index, score)} />
                  </Box>
                ))}
                {saveError && <Alert severity="error">{saveError}</Alert>}
                <CheckFooter check="quick-check" kept={kept} count={CHAINS.length} names={CHAINS.map((chain) => t(chain.label))}>
                  <Button type="submit" disabled={saving || !complete}>{saving ? t('Saving…') : t('Save assessment')}</Button>
                </CheckFooter>
              </Box>
            </CardContent>
          </Card>}
          {token && <FullChainCheck token={token} />}
          {token && <MyInnerBlockersCard token={token} />}
          <NotTherapyLine />
        </Stack>
      )}
    </PageSection>
    </PageAssistantProvider>
  );
}
