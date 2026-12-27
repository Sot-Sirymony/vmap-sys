import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import type { Language } from '../../i18n/translate';
import { tr } from '../../i18n/translate';
import { Button } from './Button';

const NAMES: [Language, string][] = [['en', 'English'], ['km', 'ខ្មែរ']];

/**
 * V106 (FR-106-33): the switch English / Khmer on a message. When the text was changed by hand it is not written again
 * without asking.
 */
export function MessageLanguageSwitch({ value, edited, onChange }: Readonly<{
  value: Language;
  /** The message holds changes made by hand. */
  edited: boolean;
  /** rewrite: write the message again in the new language. */
  onChange: (language: Language, rewrite: boolean) => void;
}>) {
  const [asking, setAsking] = useState<Language | null>(null);
  const answer = (rewrite: boolean) => {
    if (asking) onChange(asking, rewrite);
    setAsking(null);
  };
  return (
    <Box className="field-full" sx={{ display: 'grid', gap: 1 }}>
      <Box role="group" aria-label={tr('Message language')} sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
        <Typography variant="body2" component="span">{tr('Message language')}</Typography>
        {NAMES.map(([language, name]) => (
          <Button key={language} variant="secondary" aria-pressed={value === language} lang={language}
            onClick={() => { if (language !== value) { if (edited) setAsking(language); else onChange(language, true); } }}>
            {name}
          </Button>
        ))}
      </Box>
      {asking && (
        <Alert severity="warning" action={(
          <>
            <Button variant="text" onClick={() => answer(true)}>{tr('Write it again')}</Button>
            <Button variant="text" onClick={() => answer(false)}>{tr('Keep my text')}</Button>
          </>
        )}>
          {tr('You changed this message. Writing it again replaces your changes.')}
        </Alert>
      )}
    </Box>
  );
}
