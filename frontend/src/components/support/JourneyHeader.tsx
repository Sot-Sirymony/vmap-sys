import { useEffect, useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router';
import Link from '@mui/material/Link';
import { HelpersIcon } from '../common/concept-icons';
import { listFollowUpsDue } from '../../api/followUpsDueApi';
import { tr } from '../../i18n/translate';
import { Button } from '../common/Button';
import { ICON_SIZE } from '../../design/sizes';

export type JourneyPage = 'obstacles' | 'helpers' | 'partners' | 'communication';

const PURPOSE: Record<JourneyPage, string> = {
  obstacles: 'Obstacles: what is in your way. Start from Get help when you are stuck.',
  helpers: 'Helpers: the people and resources that could help. Start from Get help when you are stuck.',
  partners: 'Partners: the people who can help. Start from Get help when you are stuck.',
  communication: 'Communication: the messages you send to ask for help, and their follow-ups.',
};

/** V48 (FR-48-13): how many follow-ups are due, or null until known (a failure shows no count). */
export function useFollowUpsDueCount(token: string | null | undefined, reloadKey: unknown = 0): number | null {
  const [count, setCount] = useState<number | null>(null);
  useEffect(() => {
    if (!token) {
      return;
    }
    listFollowUpsDue(token).then((rows) => setCount(rows.length)).catch(() => setCount(null));
  }, [token, reloadKey]);
  return count;
}

/**
 * V48 (FR-48-01): the same strip under the title of Obstacles, Helpers,
 * Partners and Communication: how the page fits the journey, Get help and
 * Follow-ups due ({n}).
 */
export function JourneyHeader({ page, ...actions }: Readonly<{ page: JourneyPage } & JourneyActionsProps>) {
  return (
    <div className="journey-header" role="region" aria-label={tr('Getting unstuck')}>
      <p className="journey-header__purpose">{tr(PURPOSE[page])}</p>
      <JourneyActions {...actions} />
    </div>
  );
}

type JourneyActionsProps = {
  token: string | null | undefined;
  /** The Obstacles page opens Get help itself; the others go there. */
  onGetHelp?: () => void;
  reloadKey?: unknown;
};

/** Get help and Follow-ups due. V78 (FR-78-05): Obstacles shows them beside its title, without the strip. */
export function JourneyActions({ token, onGetHelp, reloadKey }: Readonly<JourneyActionsProps>) {
  const navigate = useNavigate();
  const count = useFollowUpsDueCount(token, reloadKey);
  return (
      <div className="journey-header__actions">
        {/* V78 (FR-78-08, D-78-2): the page's own add button is the one solid button; Get help is an outline button. */}
        <Button variant="secondary" startIcon={<HelpersIcon size={ICON_SIZE.control} aria-hidden />} onClick={() => (onGetHelp ? onGetHelp() : navigate('/obstacles?getHelp=new'))}>
          {tr('Get help')}
        </Button>
        <Link component={RouterLink} to="/communication?tab=follow-ups" className="journey-header__due">
          {count === null ? tr('Follow-ups due') : tr('Follow-ups due ({count})', { count })}
        </Link>
      </div>
  );
}

/**
 * V48 (FR-48-13, Q-48-6): the Dashboard's way into Follow-ups due. Shown
 * only when something is due, as a count that links to the list.
 */
export function FollowUpsDueLink({ token }: Readonly<{ token: string | null | undefined }>) {
  const count = useFollowUpsDueCount(token);
  if (!count) {
    return null;
  }
  return (
    <p className="follow-ups-due-link" role="status">
      <Link component={RouterLink} to="/communication?tab=follow-ups">
        {count === 1 ? tr('1 follow-up is due') : tr('{count} follow-ups are due', { count })}
      </Link>
    </p>
  );
}
