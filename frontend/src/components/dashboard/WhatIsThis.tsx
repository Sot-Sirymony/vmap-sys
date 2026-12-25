import { useId, useState } from 'react';
import Box from '@mui/material/Box';
import { tr } from '../../i18n/translate';
import type { Rule } from './planSignals';

/** V102 (FR-102-15): "What is this?" opens the rule of each figure in one sentence. */
export function WhatIsThis({ rules, about }: Readonly<{ rules: Rule[]; about: string }>) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <Box sx={{ fontSize: 'var(--font-meta)', color: 'var(--text-secondary)', '& .link-button': { color: 'inherit', textDecorationColor: 'currentColor' } }}>
      <button type="button" className="link-button" aria-expanded={open} aria-controls={id} aria-describedby={`${id}-about`} onClick={() => setOpen(!open)}>
        {tr('What is this?')}
      </button>
      <span id={`${id}-about`} hidden>{about}</span>
      {open && <Box component="dl" id={id} sx={{ m: 0, mt: 1, display: 'grid', gap: 0.75 }}>
        {rules.map(({ term, meaning }) => (
          <div key={term}>
            <Box component="dt" sx={{ display: 'inline', fontWeight: 600, color: 'var(--text-primary)' }}>{term}: </Box>
            <Box component="dd" sx={{ display: 'inline', m: 0 }}>{meaning}</Box>
          </div>
        ))}
      </Box>}
    </Box>
  );
}
