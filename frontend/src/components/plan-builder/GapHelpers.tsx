import { type ReactNode, useMemo, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import MuiButton from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Link from '@mui/material/Link';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { tr } from '../../i18n/translate';
import type { DraftGap, DraftGapHelper, HelperKind, ObstacleType } from '../../types/vision';
import { HELPER_KINDS, HELPER_KIND_LABELS, kindCanBePartner, usualHelp } from '../../utils/helperCategories';
import { safeHttpUrl } from '../../utils/safeUrl';
import { Button } from '../common/Button';
import { MAX_GAP_HELPERS, newKey, putHelper, sameHelper } from './draftModel';
import { type HelpChoices, choicesFor, sameName } from './helpChoices';
import { twoColumns } from './parts';

const PERSON_KINDS = HELPER_KINDS.filter(kindCanBePartner);
const OTHER_KINDS = HELPER_KINDS.filter((kind) => !kindCanBePartner(kind));

const helperName = (helper: DraftGapHelper) => helper.name?.trim() || helper.role?.trim() || tr('Untitled');

/** One helper or idea in a line: its name, kind, role and why, with one or two actions. */
function HelperLine({ helper, children }: Readonly<{ helper: DraftGapHelper; children: ReactNode }>) {
  const url = safeHttpUrl(helper.url);
  const name = helperName(helper);
  const details = [helper.kind ? HELPER_KIND_LABELS[helper.kind] : null, helper.role && helper.role !== helper.name ? helper.role : null, helper.why]
    .filter(Boolean).join(' · ');
  return (
    <Box component="li" sx={{ display: 'flex', alignItems: 'center', gap: 1, py: 0.5, borderBottom: 1, borderColor: 'divider' }}>
      <Box sx={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>
        <Typography variant="body2" sx={{ fontWeight: 600 }}>
          {url ? <Link href={url} target="_blank" rel="noopener noreferrer">{name}</Link> : name}
        </Typography>
        {details && <Typography variant="caption" color="text.secondary" component="p">{details}</Typography>}
        {helper.checkBeforeUse && <Chip size="small" variant="outlined" label={tr('Check before use')} />}
      </Box>
      {children}
    </Box>
  );
}

const list = { m: 0, p: 0, listStyle: 'none' } as const;

/**
 * V76 (FR-76-07 to FR-76-09): who or what can help with one gap. The line on
 * top comes from the one gap-to-help map (D-31-8), never from AI. Nothing is
 * created here: new people and resources are made when the plan is added.
 */
export function GapHelpers({ gap, kind, choices, onChange, suggest }: Readonly<{
  gap: DraftGap;
  kind: ObstacleType;
  choices: HelpChoices;
  onChange: (gap: DraftGap) => void;
  /** Suggest helpers and its state; left out when AI is off. */
  suggest?: ReactNode;
}>) {
  const [search, setSearch] = useState('');
  const [adding, setAdding] = useState<'person' | 'other' | null>(null);
  const helpers = gap.helpers ?? [];
  const ideas = gap.ideas ?? [];
  const full = helpers.length >= MAX_GAP_HELPERS;
  const offered = useMemo(() => choicesFor(choices, kind, search), [choices, kind, search]);
  const open = offered.filter((choice) => !helpers.some((helper) => sameHelper(helper, choice)));
  const add = (helper: DraftGapHelper) => {
    onChange(putHelper(gap, helper));
    setAdding(null);
  };
  const searchable = choices.partners.length + choices.helpers.length > 0;
  return (
    <Box component="section" aria-label={tr('Who or what can help?')} sx={{ display: 'grid', gap: 1 }}>
      <Typography variant="subtitle2" component="h3">{tr('Who or what can help?')}</Typography>
      <Typography variant="body2" color="text.secondary">{usualHelp(kind)}</Typography>
      {helpers.length > 0 && (
        <Box component="ul" aria-label={tr('Chosen helpers')} sx={list}>
          {helpers.map((helper) => (
            <HelperLine key={helper.key} helper={helper}>
              <MuiButton size="small" aria-label={tr('Remove {title}', { title: helperName(helper) })}
                onClick={() => onChange({ ...gap, helpers: helpers.filter((item) => item.key !== helper.key) })}>
                {tr('Remove')}
              </MuiButton>
            </HelperLine>
          ))}
        </Box>
      )}
      {full ? <Typography variant="body2" color="text.secondary">{tr('A gap can have up to 10 helpers.')}</Typography> : (
        <>
          {searchable && (
            <TextField size="small" type="search" label={tr('Find in your partners and helpers')} value={search}
              onChange={(event) => setSearch(event.target.value)} />
          )}
          {open.length > 0 && (
            <Box component="ul" aria-label={tr('Your partners and helpers')} sx={list}>
              {open.map((choice) => (
                <HelperLine key={`${choice.partnerId ?? ''}-${choice.helperId ?? ''}`} helper={choice}>
                  <MuiButton size="small" aria-label={tr('Use {name}', { name: helperName(choice) })} onClick={() => add(choice)}>{tr('Use')}</MuiButton>
                </HelperLine>
              ))}
            </Box>
          )}
          {search.trim() && offered.length === 0 && (
            <Typography variant="body2" color="text.secondary" role="status">{tr('No one and nothing by that name yet.')}</Typography>
          )}
          {choices.failed && <Alert severity="info">{tr('Your partners and helpers could not be loaded. You can still add someone new.')}</Alert>}
          {ideas.length > 0 && (
            <Box sx={{ display: 'grid', gap: 0.5 }}>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>{tr('Ideas from the AI')}</Typography>
              <Box component="ul" aria-label={tr('Ideas from the AI')} sx={list}>
                {ideas.map((idea) => (
                  <HelperLine key={idea.key} helper={idea}>
                    <MuiButton size="small" aria-label={tr('Use {name} for this gap', { name: helperName(idea) })} onClick={() => add(idea)}>
                      {tr('Use for this gap')}
                    </MuiButton>
                  </HelperLine>
                ))}
              </Box>
            </Box>
          )}
          {suggest}
          {adding ? (
            <NewHelper key={adding} person={adding === 'person'} choices={choices} onAdd={add} onCancel={() => setAdding(null)} />
          ) : (
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
              <Button variant="secondary" onClick={() => setAdding('person')}>{tr('New person or organisation')}</Button>
              <Button variant="secondary" onClick={() => setAdding('other')}>{tr('New book, course, tool or other')}</Button>
            </Box>
          )}
        </>
      )}
    </Box>
  );
}

/** FR-76-08: someone or something new, kept in the draft until Add plan. A name that is already there offers the one there is. */
function NewHelper({ person, choices, onAdd, onCancel }: Readonly<{
  person: boolean;
  choices: HelpChoices;
  onAdd: (helper: DraftGapHelper) => void;
  onCancel: () => void;
}>) {
  const [kind, setKind] = useState<HelperKind>(person ? 'PERSON' : 'BOOK');
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [url, setUrl] = useState('');
  const [tried, setTried] = useState(false);
  const known = sameName(choices, name);
  const link = url.trim();
  const badLink = link !== '' && (!safeHttpUrl(link) || /\s/.test(link));
  const save = () => {
    setTried(true);
    if (name.trim() && !badLink) {
      onAdd({ key: newKey('h'), kind, name: name.trim(), role: person ? role.trim() || null : null, url: person ? null : link || null });
    }
  };
  return (
    <Box role="group" aria-label={person ? tr('New person or organisation') : tr('New book, course, tool or other')} sx={{ display: 'grid', gap: 1 }}>
      <Box sx={twoColumns}>
        <TextField select size="small" label={tr('Kind')} value={kind} onChange={(event) => setKind(event.target.value as HelperKind)}>
          {(person ? PERSON_KINDS : OTHER_KINDS).map((item) => <MenuItem key={item} value={item}>{HELPER_KIND_LABELS[item]}</MenuItem>)}
        </TextField>
        <TextField size="small" required label={person ? tr('Name, or how you will find them') : tr('Name')} value={name}
          error={tried && !name.trim()} helperText={tried && !name.trim() ? tr('Enter a name.') : undefined}
          slotProps={{ htmlInput: { maxLength: 180 } }} onChange={(event) => setName(event.target.value)} />
        {person ? (
          <TextField size="small" label={tr('Role (optional)')} value={role} slotProps={{ htmlInput: { maxLength: 120 } }}
            onChange={(event) => setRole(event.target.value)} />
        ) : (
          <TextField size="small" type="url" label={tr('Link (optional)')} value={url} error={badLink}
            helperText={badLink ? tr('Use a web link that starts with http:// or https://.') : undefined}
            slotProps={{ htmlInput: { maxLength: 500 } }} onChange={(event) => setUrl(event.target.value)} />
        )}
      </Box>
      {known && (
        <Box role="status" sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
          <Typography variant="body2">{tr('You already have {name}', { name: helperName(known) })}</Typography>
          <MuiButton size="small" onClick={() => onAdd(known)}>{tr('Use it')}</MuiButton>
        </Box>
      )}
      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
        <Button variant="secondary" onClick={save}>{tr('Add helper')}</Button>
        <Button variant="text" onClick={onCancel}>{tr('Not now')}</Button>
      </Box>
    </Box>
  );
}
