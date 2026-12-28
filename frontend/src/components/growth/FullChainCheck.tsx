import { useCallback, useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { getChainFullCheck, takeChainFullCheck } from '../../api/growthApi';
import { useKeptAnswers } from '../../hooks/useKeptAnswers';
import { useStoredState } from '../../hooks/useStoredState';
import { useI18n } from '../../i18n/I18nContext';
import type { ChainFullCheck as ChainFullCheckData } from '../../types/growth';
import { fullStrength, HARD_RESULT, strengthText } from '../../utils/barrierStrength';
import { CHAIN_LABELS } from '../../utils/chains';
import { formatDay } from '../../utils/formatDay';
import { FULL_CHECK_STATEMENTS } from '../../utils/growthContent';
import { Button } from '../common/Button';
import { Loading } from '../common/Loading';
import { ChainChange } from './ChainChange';
import { CheckFooter, questionId, ResumeCheck, WayOn } from './CheckProgress';
import { ScaleButtons } from './ScaleButtons';

const COUNT = FULL_CHECK_STATEMENTS.length;
const SCORES = Array.from({ length: 10 }, (_, index) => index + 1);

/** V69 (DC-FR-01): one barrier's scores, oldest first; the takes come newest first. */
function historyOf(data: ChainFullCheckData, chainKey: string): number[] {
  return [...data.takes].reverse().flatMap((take) => take.scores.filter((score) => score.chainKey === chainKey).map((score) => score.score));
}

/**
 * V66 (GS-FR-24, BR-11, D-66-4): the full chain check, 18 statements scored
 * 1 to 10, three per chain. The highest chain is the focus chain (a tie goes
 * to the lower chain number); a new take opens 30 days after the last. The
 * quick check above it is unchanged.
 */
export function FullChainCheck({ token }: { token: string }) {
  const { t } = useI18n();
  const [data, setData] = useState<ChainFullCheckData | null>(null);
  const kept = useKeptAnswers('full-check', COUNT, SCORES);
  const { answers, answered } = kept;
  const [justTaken, setJustTaken] = useState(false);
  // V69 (D-69-2): closed for this result; the next hard result shows them again.
  const [helpClosedFor, setHelpClosedFor] = useStoredState<number | null>('vms-full-check-help-closed', null);
  const [taking, setTaking] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setData(await getChainFullCheck(token));
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : t('Unable to load the full check.'));
    }
  }, [token, t]);

  useEffect(() => {
    void load();
  }, [load]);

  async function submit() {
    setError('');
    try {
      setData(await takeChainFullCheck(token, answers.map((answer) => answer ?? 0)));
      kept.forget();
      setJustTaken(true);
      setTaking(false);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : t('Unable to save.'));
    }
  }

  if (!data) return error ? <Alert severity="error">{error}</Alert> : <Loading />;
  const latest = data.takes[0];
  const hard = latest?.scores.some((score) => score.score >= HARD_RESULT) && helpClosedFor !== latest.id;
  // Answers from before wait for "Go on"; asking for the check again says what is there.
  const resume = data.canTake && kept.paused;

  return (
    <Card component="section" aria-label={t('Full check')}>
      <CardContent>
        <Typography variant="subtitle1" component="h2">{t('Full check')}</Typography>
        <Typography variant="body2" color="text.secondary">
          {t('This one finds your focus barrier: the one to work on first. 18 statements, about 5 minutes.')}
        </Typography>
        {hard && (
          <Alert severity="info" sx={{ mt: 2 }} data-testid="help-lines"
            action={<Button variant="text" onClick={() => setHelpClosedFor(latest.id)}>{t('Close')}</Button>}>
            <Typography variant="body2">{t('If this feels heavy, you do not have to carry it alone.')}</Typography>
            <Typography variant="body2" sx={{ whiteSpace: 'pre-line' }}>{data.helpLines ?? t('Talk to your coach or someone you trust.')}</Typography>
          </Alert>
        )}
        {latest && (
          <Stack spacing={1} sx={{ mt: 2 }}>
            <Typography variant="body2">
              {t('Taken on {date}.', { date: formatDay(latest.takenOn) })}{' '}
              {data.canTake ? t('You can take it again now.')
                : data.takes.length === 1 ? t('Your first check. Your next one opens on {date}.', { date: formatDay(data.nextRetakeOn) })
                  : t('Your next full check opens on {date}.', { date: formatDay(data.nextRetakeOn) })}
            </Typography>
            <Box component="ul" sx={{ m: 0, p: 0, listStyle: 'none', display: 'grid', gap: 0.5 }}>
              {latest.scores.map((score) => (
                <Box component="li" key={score.chainKey} sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', columnGap: 1 }}>
                  <Typography variant="body2" component="span">
                    <strong>{t(CHAIN_LABELS[score.chainKey])}</strong>{': '}
                    {t('{strength} · {score} of {max}', { strength: strengthText(fullStrength(score.score)), score: score.score, max: 10 })}
                  </Typography>
                  {score.chainKey === latest.focusChain && <Chip size="small" color="primary" label={t('Focus barrier')} />}
                  <Box sx={{ flexBasis: '100%' }}><ChainChange chainKey={score.chainKey} history={historyOf(data, score.chainKey)} /></Box>
                </Box>
              ))}
            </Box>
            <Typography variant="body2" color="text.secondary">{t('More points mean that it holds you back more.')}</Typography>
            <WayOn to="/chain-plans" justTaken={justTaken}>{t('Go to the plan for "{barrier}"', { barrier: t(CHAIN_LABELS[latest.focusChain]) })}</WayOn>
          </Stack>
        )}
        {resume && (
          <Box sx={{ mt: 2 }}>
            <ResumeCheck check="full-check" count={COUNT} kept={{
              ...kept,
              goOn: () => { kept.goOn(); setTaking(true); },
              forget: () => { kept.forget(); setTaking(true); },
            }} />
          </Box>
        )}
        {/* V78 (FR-78-08): the assessment's Save is the page's one solid button. */}
        {data.canTake && !taking && !resume && (
          <Box sx={{ mt: 2 }}>
            <Button variant="secondary" onClick={() => setTaking(true)}>{latest ? t('Take the full check again') : t('Take the full check')}</Button>
          </Box>
        )}
        {data.canTake && taking && !resume && (
          <>
            <Stack component="ol" spacing={2} sx={{ pl: 2, mt: 2 }}>
              {FULL_CHECK_STATEMENTS.map((statement, index) => (
                <li key={statement.text} id={questionId('full-check', index)}>
                  <Typography variant="body1">{t(statement.text)}</Typography>
                  <ScaleButtons label={t(statement.text)} min={1} max={10} value={answers[index]}
                    low={t('Never true of me')} high={t('Always true of me')} onChange={(value) => kept.answer(index, value)} />
                </li>
              ))}
            </Stack>
            {error && <Alert severity="error" sx={{ mt: 1 }}>{error}</Alert>}
            <CheckFooter check="full-check" kept={kept} count={COUNT}>
              <Button onClick={() => void submit()} disabled={answered < COUNT}>{t('Save my answers')}</Button>
              <Button variant="secondary" onClick={() => { setTaking(false); kept.pause(); }}>{t('Cancel')}</Button>
            </CheckFooter>
          </>
        )}
      </CardContent>
    </Card>
  );
}
