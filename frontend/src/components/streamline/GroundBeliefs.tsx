import Box from '@mui/material/Box';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import MenuItem from '@mui/material/MenuItem';
import Radio from '@mui/material/Radio';
import RadioGroup from '@mui/material/RadioGroup';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useEffect, useRef, useState } from 'react';
import { surface } from '../../design/surface';
import { tr } from '../../i18n/translate';
import type { BeliefBasis, LimitSource, StreamlineBelief, StreamlineBeliefInput, StreamlineItem } from '../../types/streamline';
import { Button } from '../common/Button';
import { BASIS_HINTS, BASIS_LABELS, FIVE_QUESTIONS, LIMIT_SOURCE_LABELS } from './groundLabels';

const BASES: BeliefBasis[] = ['CHECKED', 'INHERITED', 'NOT_SURE'];
const SOURCES: LimitSource[] = ['PHYSICS', 'LAW_OR_SAFETY', 'PERSON', 'SUPPLIER_OR_MARKET', 'HABIT', 'NOT_SURE'];
export const MAX_BELIEFS = 30;

/** The shape the server takes for a belief, from a belief as shown. */
export function beliefInput(belief: StreamlineBelief, patch: Partial<StreamlineBeliefInput> = {}): StreamlineBeliefInput {
  return {
    text: belief.text,
    basis: belief.basis,
    limit: belief.limit,
    limitSource: belief.limitSource,
    ownerName: belief.ownerName,
    ownerUnnamed: belief.ownerUnnamed,
    itemId: belief.itemId,
    ...patch,
  };
}

export type BeliefActions = {
  add: (text: string) => Promise<boolean>;
  update: (belief: StreamlineBelief, patch: Partial<StreamlineBeliefInput>) => Promise<boolean>;
  remove: (belief: StreamlineBelief) => void;
};

/**
 * V82 Part 2 (FR-82-15, FR-82-16, NFR-82-03): what you believe. One belief per
 * line; Enter adds the next. Each line has the three marks, "This is a limit"
 * with its source and, for a person, their name, and a link to an item.
 * Inherited lines are struck through and say "Inherited" in words.
 */
export function GroundBeliefs({ beliefs, items, readOnly, draft, onDraft, actions }: {
  beliefs: StreamlineBelief[];
  items: StreamlineItem[];
  readOnly: boolean;
  /** FR-82-19: the unsaved new line, kept in the browser until saved. */
  draft: string;
  onDraft: (text: string) => void;
  actions: BeliefActions;
}) {
  const input = useRef<HTMLInputElement | null>(null);
  const full = beliefs.length >= MAX_BELIEFS;

  async function addDraft() {
    const text = draft.trim();
    if (!text || full) return;
    if (await actions.add(text)) {
      onDraft('');
      input.current?.focus();
    }
  }

  return (
    <Box sx={{ display: 'grid', gap: 1.5 }}>
      <Typography variant="body2" sx={{ fontWeight: 600 }}>{tr('Only checked facts may limit your plan.')}</Typography>
      {!readOnly && (
        <Box component="section" aria-label={tr('Five questions')} sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
          {FIVE_QUESTIONS().map((question) => (
            <Button key={question} variant="text" disabled={full}
              onClick={() => { onDraft(`${question} `); window.setTimeout(() => input.current?.focus(), 0); }}>
              {question}
            </Button>
          ))}
        </Box>
      )}
      {beliefs.length === 0 && readOnly && <Typography variant="body2">{tr('No beliefs written.')}</Typography>}
      <Box component="ol" aria-label={tr('Your beliefs')} sx={{ listStyle: 'none', m: 0, p: 0, display: 'grid', gap: 1 }}>
        {beliefs.map((belief, index) => (
          <BeliefRow key={belief.id} belief={belief} number={index + 1} items={items} readOnly={readOnly} actions={actions} />
        ))}
      </Box>
      {!readOnly && (
        <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-start', flexWrap: 'wrap' }}>
          <TextField size="small" label={tr('A belief')} value={draft} inputRef={input} sx={{ flex: '1 1 260px' }}
            slotProps={{ htmlInput: { maxLength: 300 } }}
            disabled={full}
            helperText={full ? tr('Up to {count} beliefs. Remove one to add another.', { count: MAX_BELIEFS }) : tr('Press Enter to add it and start the next line.')}
            onChange={(event) => onDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                void addDraft();
              }
            }} />
          <Button variant="secondary" onClick={() => void addDraft()} disabled={full || !draft.trim()}>{tr('Add')}</Button>
        </Box>
      )}
    </Box>
  );
}

function BeliefRow({ belief, number, items, readOnly, actions }: {
  belief: StreamlineBelief; number: number; items: StreamlineItem[]; readOnly: boolean; actions: BeliefActions;
}) {
  const [text, setText] = useState(belief.text);
  const [owner, setOwner] = useState(belief.ownerName ?? '');
  // A person limit is saved once it names the person or is marked as a role (V45 rule), so the choice waits here until then.
  const [source, setSource] = useState<LimitSource | null>(belief.limitSource);
  useEffect(() => setText(belief.text), [belief.text]);
  useEffect(() => setOwner(belief.ownerName ?? ''), [belief.ownerName]);
  useEffect(() => setSource(belief.limitSource), [belief.limitSource]);
  const inherited = belief.basis === 'INHERITED';
  const basisWord = belief.basis ? BASIS_LABELS()[belief.basis] : tr('No mark yet');
  const groupName = `belief-basis-${belief.id}`;
  const linked = items.find((item) => item.id === belief.itemId);

  if (readOnly) {
    return (
      <Box component="li" sx={{ ...surface('inset'), p: 1 }} data-testid="belief-row">
        <Typography variant="body2">
          <Box component="span" sx={inherited ? { textDecoration: 'line-through', color: 'var(--text-secondary)' } : undefined}>{belief.text}</Box>
          {' · '}<strong>{basisWord}</strong>
          {belief.limit && ` · ${tr('Limit: {source}', { source: belief.limitSource ? LIMIT_SOURCE_LABELS()[belief.limitSource] : tr('Not sure') })}`}
          {belief.limit && belief.ownerName && ` (${belief.ownerName})`}
          {(linked || belief.itemCode) && ` · ${tr('Linked to {code}', { code: linked?.code ?? belief.itemCode ?? '' })}`}
        </Typography>
      </Box>
    );
  }

  return (
    <Box component="li" sx={{ ...surface('inset'), p: 1, display: 'grid', gap: 0.75 }} data-testid="belief-row">
      <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
        <TextField size="small" label={tr('Belief {number}', { number })} value={text} sx={{ flex: '1 1 260px', ...(inherited && {
          '& input': { textDecoration: 'line-through', color: 'var(--text-secondary)' },
        }) }}
          slotProps={{ htmlInput: { maxLength: 300 } }}
          onChange={(event) => setText(event.target.value)}
          onBlur={() => {
            const trimmed = text.trim();
            if (trimmed && trimmed !== belief.text) void actions.update(belief, { text: trimmed });
            else if (!trimmed) setText(belief.text);
          }} />
        {/* NFR-82-02: the mark in words, not only the strike-through. */}
        <Typography variant="body2" sx={{ fontWeight: 600 }} data-testid="belief-basis">{basisWord}</Typography>
        <Button variant="text" onClick={() => actions.remove(belief)} aria-label={tr('Remove belief {number}', { number })}>{tr('Remove')}</Button>
      </Box>
      <RadioGroup row aria-label={tr('How do you know belief {number}?', { number })} name={groupName} value={belief.basis ?? ''}
        onChange={(event) => void actions.update(belief, { basis: event.target.value as BeliefBasis })}>
        {BASES.map((basis) => (
          <FormControlLabel key={basis} value={basis} control={<Radio size="small" />}
            label={<span title={BASIS_HINTS()[basis]}>{BASIS_LABELS()[basis]}</span>} />
        ))}
      </RadioGroup>
      <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
        <FormControlLabel control={<Checkbox size="small" checked={belief.limit}
          onChange={(event) => void actions.update(belief, event.target.checked ? { limit: true, limitSource: belief.limitSource ?? 'NOT_SURE' } : { limit: false })} />}
          label={tr('This is a limit')} />
        {belief.limit && (
          <TextField select size="small" label={tr('Where the limit comes from')} value={source ?? 'NOT_SURE'} sx={{ minWidth: 200 }}
            onChange={(event) => {
              const chosen = event.target.value as LimitSource;
              setSource(chosen);
              if (chosen !== 'PERSON' || belief.ownerName || belief.ownerUnnamed) void actions.update(belief, { limitSource: chosen });
            }}>
            {SOURCES.map((source) => <MenuItem key={source} value={source}>{LIMIT_SOURCE_LABELS()[source]}</MenuItem>)}
          </TextField>
        )}
        {belief.limit && source === 'PERSON' && (
          <>
            <TextField size="small" label={tr('Who set it')} value={owner} disabled={belief.ownerUnnamed} sx={{ minWidth: 160 }}
              slotProps={{ htmlInput: { maxLength: 120 } }}
              onChange={(event) => setOwner(event.target.value)}
              onBlur={() => {
                const trimmed = owner.trim();
                if (trimmed && trimmed !== (belief.ownerName ?? '')) void actions.update(belief, { limitSource: 'PERSON', ownerName: trimmed, ownerUnnamed: false });
              }} />
            <FormControlLabel control={<Checkbox size="small" checked={belief.ownerUnnamed}
              onChange={(event) => void actions.update(belief, { limitSource: 'PERSON', ownerUnnamed: event.target.checked, ownerName: event.target.checked ? null : owner.trim() || null })} />}
              label={tr('A role, not a person')} />
          </>
        )}
        <TextField select size="small" label={tr('Link to an item')} value={belief.itemId ?? ''} sx={{ minWidth: 200 }}
          onChange={(event) => void actions.update(belief, { itemId: event.target.value === '' ? null : Number(event.target.value) })}>
          <MenuItem value="">{tr('No item')}</MenuItem>
          {items.filter((item) => !item.archived || item.id === belief.itemId).map((item) => (
            <MenuItem key={item.id} value={item.id}>{item.code} · {item.title}</MenuItem>
          ))}
        </TextField>
      </Box>
    </Box>
  );
}
