import { useEffect, useState } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { getHelperMatches, listHelpers } from '../../api/helperApi';
import { listPartners } from '../../api/partnerApi';
import { tr } from '../../i18n/translate';
import type { Helper, HelperMatches, Obstacle, Partner } from '../../types/vision';
import { similarName } from '../../utils/similarName';
import { Button } from '../common/Button';
import { Input } from '../common/Input';

/** Who the message goes to: a helper there is, else a name (found among the partners, else added). */
export type Asked = { helperId?: number; name: string; email?: string | null };

const MAX_BUTTONS = 3;
const MAX_FOUND = 8;

const askable = (kind: string) => kind === 'PERSON' || kind === 'ORGANIZATION';

/**
 * V106 (FR-106-21, FR-106-22): up to 3 people as buttons, those on the obstacle first and then those who fit its kind;
 * a search over everybody; and "Someone new", where a similar name is pointed out. A person who cannot help with this
 * obstacle is not proposed, but can be found.
 */
export function WhoToAsk({ token, obstacle, preferred, value, onChange }: Readonly<{
  token: string;
  obstacle: Obstacle | null;
  /** The helper to choose first. */
  preferred?: number | null;
  value: Asked | null;
  onChange: (who: Asked | null) => void;
}>) {
  const [helpers, setHelpers] = useState<Helper[]>([]);
  const [partners, setPartners] = useState<Partner[]>([]);
  const [matches, setMatches] = useState<HelperMatches | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [attempt, setAttempt] = useState(0);
  const [search, setSearch] = useState('');
  const [someoneNew, setSomeoneNew] = useState(false);

  useEffect(() => {
    let current = true;
    setState('loading');
    Promise.all([listHelpers(token, { size: 500 }), listPartners(token, 0, 500)])
      .then(([helperPage, partnerPage]) => {
        if (!current) return;
        setHelpers(helperPage.content.filter((helper) => !helper.archived && askable(helper.kind)));
        setPartners(partnerPage.content);
        setState('ready');
      })
      .catch(() => current && setState('failed'));
    return () => { current = false; };
  }, [token, attempt]);

  useEffect(() => {
    if (!obstacle) return;
    // Proposals are a help; choosing works without them.
    const load = async () => setMatches(await getHelperMatches(token, obstacle.obstacleType, obstacle.id));
    load().catch(() => setMatches(null));
  }, [token, obstacle?.id, obstacle?.obstacleType]);

  const emailOf = (partnerId?: number | null) => partners.find((partner) => partner.id === partnerId)?.email;
  const asHelper = (helperId: number, name: string, partnerId?: number | null): Asked => ({ helperId, name, email: emailOf(partnerId) });

  const links = (obstacle?.helpers ?? []).filter((link) => !link.archived && askable(link.kind));
  const cannot = new Set(links.filter((link) => link.helpStatus === 'CANNOT_HELP').map((link) => link.helperId));
  const onObstacle = links.filter((link) => !cannot.has(link.helperId)).map((link) => asHelper(link.helperId, link.name, link.partnerId));

  // Everybody: each helper that is a person, then the partners who have no helper yet.
  const linked = new Set(helpers.map((helper) => helper.partnerId));
  const everybody: Asked[] = [
    ...helpers.map((helper) => asHelper(helper.id, helper.name, helper.partnerId)),
    ...partners.filter((partner) => !partner.archived && !linked.has(partner.id)).map((partner) => ({ name: partner.name, email: partner.email })),
  ];
  const fitting: Asked[] = [
    ...(matches?.helpers ?? []).filter((match) => askable(match.kind) && match.sameCategory)
      .map((match) => asHelper(match.id, match.name, helpers.find((helper) => helper.id === match.id)?.partnerId)),
    ...(matches?.partners ?? []).map((match): Asked => ({ name: match.name, email: emailOf(match.id) })),
    ...everybody,
  ].filter((person) => !person.helperId || !cannot.has(person.helperId));

  const proposals: Asked[] = [];
  for (const person of [...onObstacle, ...(state === 'ready' ? fitting : [])]) {
    if (proposals.length === MAX_BUTTONS) break;
    if (!proposals.some((item) => item.name === person.name)) proposals.push(person);
  }

  // The person the next step is about, else the first still to ask on this obstacle.
  const first = links.find((link) => link.helperId === preferred)
    ?? links.find((link) => link.helpStatus === 'TO_ASK') ?? links.find((link) => !cannot.has(link.helperId));
  useEffect(() => {
    if (first && !value) onChange(asHelper(first.helperId, first.name, first.partnerId));
  }, []);
  // The address arrives after the first choice.
  useEffect(() => {
    if (state !== 'ready' || !value?.helperId || value.email) return;
    const email = emailOf(links.find((link) => link.helperId === value.helperId)?.partnerId
      ?? helpers.find((helper) => helper.id === value.helperId)?.partnerId);
    if (email) onChange({ ...value, email });
  }, [state]);

  const wanted = search.trim().toLocaleLowerCase();
  const found = wanted ? everybody.filter((person) => person.name.toLocaleLowerCase().includes(wanted)).slice(0, MAX_FOUND) : [];
  const nobody = state === 'ready' && everybody.length === 0 && onObstacle.length === 0;
  const typing = someoneNew || nobody;
  const similar = typing && value && !value.helperId
    ? everybody.find((person) => similarName(person.name, value.name)) : undefined;

  const choose = (person: Asked) => {
    setSomeoneNew(false);
    setSearch('');
    onChange(person);
  };
  const chosen = (person: Asked) => Boolean(value) && !typing
    && (person.helperId ? person.helperId === value?.helperId : person.name === value?.name);
  const shown = value && !typing && !proposals.some(chosen) ? [...proposals, value] : proposals;

  return (
    <Box sx={{ display: 'grid', gap: 1 }}>
      <Box role="group" aria-label={tr('Who will you ask?')} sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
        <Typography variant="body2" component="span" sx={{ width: '100%' }}>{tr('Who will you ask?')}</Typography>
        {shown.map((person) => (
          <Button key={person.helperId ?? person.name} variant="secondary" aria-pressed={chosen(person)} onClick={() => choose(person)}>
            {person.name}
          </Button>
        ))}
        <Button variant="text" aria-pressed={typing} onClick={() => { setSomeoneNew(true); onChange(null); }}>{tr('Someone new')}</Button>
      </Box>
      {state === 'loading' && <Typography variant="body2" color="text.secondary" role="status">{tr('Loading your people…')}</Typography>}
      {state === 'failed' && (
        <Typography variant="body2" color="error" role="alert">
          {tr('Could not load your people.')}{' '}
          <Button variant="text" onClick={() => setAttempt((count) => count + 1)}>{tr('Try again')}</Button>
        </Typography>
      )}
      {state === 'ready' && everybody.length > proposals.length && (
        <label>
          {tr('Search your people')}
          <Input value={search} onChange={(event) => setSearch(event.target.value)} />
        </label>
      )}
      {wanted && (
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
          {found.map((person) => (
            <Button key={person.helperId ?? person.name} variant="secondary" onClick={() => choose(person)}>{person.name}</Button>
          ))}
          {found.length === 0 && <Typography variant="body2" color="text.secondary">{tr('Nobody by that name. Use Someone new.')}</Typography>}
        </Box>
      )}
      {typing && (
        <label>
          {tr('Their name')}
          <Input value={value?.helperId ? '' : value?.name ?? ''} maxLength={180} autoFocus={someoneNew}
            onChange={(event) => onChange(event.target.value ? { name: event.target.value } : null)} />
          <span className="field-hint">{tr('If they are already one of your people, they are linked, not added twice.')}</span>
        </label>
      )}
      {similar && (
        <Box><Button variant="text" onClick={() => choose(similar)}>{tr('Do you mean {name}?', { name: similar.name })}</Button></Box>
      )}
    </Box>
  );
}
