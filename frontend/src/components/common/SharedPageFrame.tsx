import type { ReactNode } from 'react';
import Box from '@mui/material/Box';
import Container from '@mui/material/Container';
import Link from '@mui/material/Link';
import Typography from '@mui/material/Typography';
import { LOGO_SIZE } from '../../design/sizes';
import { currentLanguage, tr } from '../../i18n/translate';
import type { SharedLinkProblem } from '../../utils/sharedLinkProblem';
import { BrandMark } from './BrandMark';
import { Button } from './Button';
import { ErrorMessage } from './ErrorMessage';
import { Loading } from './Loading';

const LANGUAGES = [{ code: 'en', name: 'English' }, { code: 'km', name: 'ខ្មែរ' }] as const;

/** V110: the frame of a page opened by a share link: the logo, the language, and what went wrong with its next step. */
export function SharedPageFrame({ maxWidth, problem, onRetry, loading, children }: Readonly<{
  maxWidth: 'md' | 'lg';
  problem: SharedLinkProblem | null;
  onRetry: () => void;
  loading: boolean;
  children: ReactNode;
}>) {
  return (
    <Box component="main" sx={{ minHeight: '100vh', bgcolor: 'background.default', py: 4 }}>
      <Container maxWidth={maxWidth}>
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
            {problem.again && <Button onClick={onRetry}>{tr('Try again')}</Button>}
          </Box>
        )}
        {loading && !problem && <Loading />}
        {children}
      </Container>
    </Box>
  );
}
