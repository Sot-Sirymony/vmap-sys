import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router';
import Box from '@mui/material/Box';
import Container from '@mui/material/Container';
import Link from '@mui/material/Link';
import Typography from '@mui/material/Typography';
import { ApiError } from '../api/apiClient';
import { getSharedPlan } from '../api/planShareApi';
import { BrandMark } from '../components/common/BrandMark';
import { Button } from '../components/common/Button';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { Loading } from '../components/common/Loading';
import { SharedPlanView } from '../components/vision-map/SharedPlanView';
import { LOGO_SIZE } from '../design/sizes';
import { usePrivatePage } from '../hooks/usePrivatePage';
import { currentLanguage, tr } from '../i18n/translate';
import type { SharedPlan } from '../types/vision';

type Problem = { message: string; again: boolean };

/** FR-108-28: only the server can say that a link has ended. */
function problemOf(error: unknown): Problem {
  if (!(error instanceof ApiError)) {
    return { message: tr('No connection. The plan could not be loaded.'), again: true };
  }
  if (error.status === 404) {
    return { message: tr('This link has ended or was stopped.'), again: false };
  }
  return error.status === 429 ? { message: tr('This link was opened too often in a short time. Wait a minute.'), again: true }
    : { message: tr('Something went wrong on our side. The link may still work.'), again: true };
}

const LANGUAGES = [{ code: 'en', name: 'English' }, { code: 'km', name: 'ខ្មែរ' }] as const;

/**
 * V9 (v0.1 FR-10): what a partner or mentor sees through a share link, without
 * an account. Read-only: one dream, its goals and steps, and the owner's ask.
 * V108 (FR-108-24 to FR-108-29): in the reader's language, with the day it
 * shows and the day the link ends, and on paper.
 */
export function SharedPlanPage() {
  const shareToken = useParams().token ?? '';
  const [plan, setPlan] = useState<SharedPlan | null>(null);
  const [problem, setProblem] = useState<Problem | null>(null);
  usePrivatePage();

  const load = useCallback(() => {
    setProblem(null);
    getSharedPlan(shareToken).then(setPlan).catch((error) => setProblem(problemOf(error)));
  }, [shareToken]);

  useEffect(load, [load]);

  return (
    <Box component="main" sx={{ minHeight: '100vh', bgcolor: 'background.default', py: 4 }}>
      <Container maxWidth="md">
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 3, flexWrap: 'wrap' }}>
          <BrandMark size={LOGO_SIZE.shared} />
          <Typography variant="h6" component="p" sx={{ flex: 1 }}>Vision Map</Typography>
          {/* Links, not buttons: the texts of a page are chosen while it loads, and the choice needs no storage. */}
          <Box component="nav" aria-label={tr('Language')} className="no-print" sx={{ display: 'flex' }}>
            {LANGUAGES.map(({ code, name }) => (
              <Link key={code} href={`?lang=${code}`} lang={code} aria-current={currentLanguage() === code ? 'true' : undefined}
                underline={currentLanguage() === code ? 'none' : 'always'}
                color={currentLanguage() === code ? 'text.primary' : 'primary'}
                sx={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minHeight: 44, minWidth: 44, px: 1,
                  fontWeight: currentLanguage() === code ? 600 : 400 }}>
                {name}
              </Link>
            ))}
          </Box>
        </Box>
        {problem && (
          <Box sx={{ display: 'grid', gap: 1.5, justifyItems: 'start' }}>
            <ErrorMessage message={problem.message} />
            {problem.again && <Button onClick={load}>{tr('Try again')}</Button>}
          </Box>
        )}
        {!plan && !problem && <Loading />}
        {plan && (
          <SharedPlanView plan={plan} action={(
            <Button variant="secondary" className="no-print" onClick={() => window.print()}>{tr('Print or save as PDF')}</Button>
          )} />
        )}
      </Container>
    </Box>
  );
}
