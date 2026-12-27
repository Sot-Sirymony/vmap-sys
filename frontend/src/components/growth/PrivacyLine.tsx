import { useEffect, useState } from 'react';
import { Link as RouterLink } from 'react-router';
import Link from '@mui/material/Link';
import Typography from '@mui/material/Typography';
import { getEntryPrivacy } from '../../api/growthApi';
import { useAuth } from '../../context/AuthContext';
import { useI18n } from '../../i18n/I18nContext';
import type { EntryPrivacy } from '../../types/growth';

/**
 * What is written on the page, because each kind has its own readers:
 * `journal` fears and attitude, `log` the three plain logs, `criticism` the
 * Criticism Log (its own permission), and `plan` what counts as part of the
 * plan for a connected app: verses, checks, chain plans and passion checks.
 */
export type PrivateKind = 'journal' | 'log' | 'criticism' | 'plan';

type Translate = (text: string, values?: Record<string, string | number>) => string;

/** Everyone but the person who can read this kind of entry now, as names. */
export function readersOf(kind: PrivateKind, privacy: EntryPrivacy, t: Translate): string[] {
  const readers: string[] = [];
  if (kind === 'journal' && privacy.coachReadsJournals) readers.push(t('your coach {name}', { name: privacy.coachName ?? '' }));
  if (kind === 'journal' && privacy.dreamCoachReadsJournals) readers.push(t('the AI Dream Coach'));
  const [assistant, apps] = {
    journal: [privacy.assistantReadsReflections, privacy.reflectionApps] as const,
    log: [privacy.assistantReadsReflections, privacy.reflectionApps] as const,
    criticism: [privacy.assistantReadsCriticism, privacy.criticismApps] as const,
    plan: [privacy.assistantReadsPlan, privacy.planApps] as const,
  }[kind];
  if (assistant) readers.push(t('the AI assistant in this app'));
  return [...readers, ...apps];
}

/** V107 (FR-107-08, BR-107-2): one line that says who can read what is written here now, and where to change it. */
export function PrivacyLine({ kind }: Readonly<{ kind: PrivateKind }>) {
  const { t } = useI18n();
  const { token } = useAuth();
  const [privacy, setPrivacy] = useState<EntryPrivacy | 'unknown' | null>(null);

  useEffect(() => {
    if (!token) return undefined;
    let current = true;
    void (async () => {
      try {
        const answer = await getEntryPrivacy(token);
        if (current) setPrivacy(answer ?? 'unknown');
      } catch {
        if (current) setPrivacy('unknown');
      }
    })();
    return () => { current = false; };
  }, [token]);

  return (
    <Typography variant="body2" color="text.secondary" data-testid="privacy-line">
      {privacy === null ? t('Checking who can read this…') : (
        <>
          {sentence(kind, privacy, t)}{' '}
          <Link component={RouterLink} to="/settings/account">{t('Change who can read it')}</Link>
        </>
      )}
    </Typography>
  );
}

function sentence(kind: PrivateKind, privacy: EntryPrivacy | 'unknown', t: Translate) {
  // Never a promise that was not checked.
  if (privacy === 'unknown') return t('We could not check who can read this now. Your settings show it.');
  const readers = readersOf(kind, privacy, t);
  return readers.length === 0 ? t('Only you can read what you write here.')
    : t('What you write here can be read by you and by: {readers}.', { readers: readers.join(', ') });
}
