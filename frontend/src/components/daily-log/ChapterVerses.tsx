import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import { KHMER_TEXT } from '../../design/khmerText';
import { useI18n } from '../../i18n/I18nContext';
import type { ProverbLine } from '../../types/growth';
import { coversVerse, type ProverbsLanguage } from './proverbsLanguage';

/** V101 (FR-101-13): the smallest size of DESIGN.md; a browser makes a plain <sup> smaller. */
function VerseNumber({ number }: Readonly<{ number: number | string }>) {
  return <Box component="sup" sx={{ fontSize: 'var(--font-caption)', color: 'text.secondary', mr: 0.5 }}>{number}</Box>;
}

/**
 * V137: the words of one line in the chosen language. A verse without Khmer
 * stays in English, says so and is marked as English (FR-137-09).
 */
function VerseWords({ line, language }: Readonly<{ line: ProverbLine; language: ProverbsLanguage }>) {
  const { t } = useI18n();
  if (language === 'km' && line.textKm) {
    const number = line.kmTo && line.kmTo !== line.kmFrom ? `${line.kmFrom}–${line.kmTo}` : line.verse;
    return <><VerseNumber number={number} />{' '}{line.textKm}</>;
  }
  return (
    <>
      <VerseNumber number={line.verse} />{' '}<span lang="en">{line.text}</span>
      {language === 'km' && <Box component="span" sx={{ ml: 1, fontSize: 'var(--font-meta)', color: 'text.secondary' }}>{t('In English')}</Box>}
    </>
  );
}

/**
 * V101 (FR-101-13, FR-101-14): the verses of a chapter, one below the other
 * over the full width. With `onPick` each verse is a button to choose it
 * (V67 GW-FR-02); its name is its number and its text, so a screen reader
 * reads the verse itself. V137: in Khmer, joined verses are one line.
 */
export function ChapterVerses({ lines, language = 'en', chosen, onPick }: Readonly<{
  lines: ProverbLine[];
  language?: ProverbsLanguage;
  /** The number of the chosen verse, if any. */
  chosen?: number;
  onPick?: (line: ProverbLine) => void;
}>) {
  const khmer = language === 'km';
  // A joined verse shows once, at the first verse it covers.
  const shown = khmer ? lines.filter((line) => !line.textKm || line.kmFrom === undefined || line.kmFrom === line.verse) : lines;
  return (
    <Stack className="field-full" lang={language} spacing={0.5}>
      {shown.map((line) => {
        const on = coversVerse(line, language, chosen);
        // Only a line with Khmer words takes the Khmer font; an English one keeps the app's.
        const font = khmer && line.textKm ? KHMER_TEXT : undefined;
        return onPick ? (
          <Box key={line.verse} component="button" type="button" onClick={() => onPick(line)} aria-pressed={on}
            sx={{
              textAlign: 'left', font: 'inherit', fontSize: 'var(--font-body)', color: 'inherit', cursor: 'pointer', minHeight: 44,
              border: 1, borderRadius: 'var(--style-radius-control)', px: 1, py: 0.5,
              borderColor: on ? 'primary.main' : 'transparent',
              bgcolor: on ? 'action.selected' : 'transparent',
              ...font,
            }}>
            <VerseWords line={line} language={language} />
          </Box>
        ) : (
          <Box key={line.verse} component="p" sx={{ m: 0, fontSize: 'var(--font-body)', ...font }}><VerseWords line={line} language={language} /></Box>
        );
      })}
    </Stack>
  );
}
