import { useCallback, useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Link as RouterLink } from 'react-router';
import { getChainFullCheck, takeChainFullCheck } from '../../api/growthApi';
import { useI18n } from '../../i18n/I18nContext';
import type { ChainFullCheck as ChainFullCheckData } from '../../types/growth';
import { CHAIN_LABELS } from '../../utils/chains';
import { FULL_CHECK_STATEMENTS } from '../../utils/growthContent';
import { Button } from '../common/Button';
import { Loading } from '../common/Loading';
import { ScaleButtons } from './ScaleButtons';

/**
 * V66 (GS-FR-24, BR-11, D-66-4): the full chain check, 18 statements scored
 * 1 to 10, three per chain. The highest chain is the focus chain (a tie goes
 * to the lower chain number); a new take opens 30 days after the last. The
 * quick check above it is unchanged.
 */
export function FullChainCheck({ token }: { token: string }) {
  const { t } = useI18n();
  const [data, setData] = useState<ChainFullCheckData | null>(null);
  const [answers, setAnswers] = useState<(number | null)[]>(() => FULL_CHECK_STATEMENTS.map(() => null));
  const [taking, setTaking] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setData(await getChainFullCheck(token));
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : t('Unable to load the full chain check.'));
    }
  }, [token, t]);

  useEffect(() => {
    void load();
  }, [load]);

  async function submit() {
    setError('');
    try {
      setData(await takeChainFullCheck(token, answers.map((answer) => answer ?? 0)));
      setAnswers(FULL_CHECK_STATEMENTS.map(() => null));
      setTaking(false);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : t('Unable to save.'));
    }
  }

  if (!data) return error ? <Alert severity="error">{error}</Alert> : <Loading />;
  const latest = data.takes[0];
  const answered = answers.filter((answer) => answer !== null).length;

  return (
    <Card component="section" aria-label={t('Full chain check')} sx={{ mt: 2 }}>
      <CardContent>
        <Typography variant="subtitle1" component="h2">{t('Full chain check')}</Typography>
        <Typography variant="body2" color="text.secondary">
          {t('18 statements, 1 to 10. 1 means "never true of me", 10 means "always true of me". The highest chain becomes your focus chain.')}
        </Typography>
        {latest && (
          <Stack spacing={1} sx={{ mt: 2 }}>
            <Typography variant="body2">
              {t('Latest take: {date}. Focus chain: {chain}.', { date: latest.takenOn, chain: t(CHAIN_LABELS[latest.focusChain]) })}{' '}
              <Link component={RouterLink} to="/chain-plans">{t('Open the chain plans')}</Link>
            </Typography>
            <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', rowGap: 1 }}>
              {latest.scores.map((score) => (
                <Chip key={score.chainKey} size="small" color={score.chainKey === latest.focusChain ? 'primary' : 'default'}
                  label={`${score.number}. ${t(CHAIN_LABELS[score.chainKey])}: ${score.score}`} />
              ))}
            </Stack>
            {!data.canTake && (
              <Typography variant="body2" color="text.secondary">
                {t('Your next full check opens on {date}.', { date: data.nextRetakeOn ?? '' })}
              </Typography>
            )}
          </Stack>
        )}
        {/* V78 (FR-78-08): the assessment's Save is the page's one solid button. */}
        {data.canTake && !taking && (
          <Button variant="secondary" onClick={() => setTaking(true)}>{latest ? t('Take the full check again') : t('Take the full check')}</Button>
        )}
        {data.canTake && taking && (
          <>
            <Stack component="ol" spacing={2} sx={{ pl: 2, mt: 2 }}>
              {FULL_CHECK_STATEMENTS.map((statement, index) => (
                <li key={statement.text}>
                  <Typography variant="body1">{t(statement.text)}</Typography>
                  <ScaleButtons label={t(statement.text)} min={1} max={10} value={answers[index]}
                    onChange={(value) => setAnswers((current) => current.map((answer, at) => (at === index ? value : answer)))} />
                </li>
              ))}
            </Stack>
            {error && <Alert severity="error" sx={{ mt: 1 }}>{error}</Alert>}
            <Stack direction="row" spacing={2} sx={{ mt: 2, alignItems: 'center' }}>
              <Button onClick={() => void submit()} disabled={answered < FULL_CHECK_STATEMENTS.length}>{t('Save my answers')}</Button>
              <Button variant="secondary" onClick={() => setTaking(false)}>{t('Cancel')}</Button>
              <Typography variant="body2" color="text.secondary">
                {t('{answered} of {count} answered', { answered, count: FULL_CHECK_STATEMENTS.length })}
              </Typography>
            </Stack>
          </>
        )}
      </CardContent>
    </Card>
  );
}
