import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import type { ProverbLine } from '../../types/growth';

/** V101 (FR-101-13): the smallest size of DESIGN.md; a browser makes a plain <sup> smaller. */
function VerseNumber({ number }: Readonly<{ number: number }>) {
  return <Box component="sup" sx={{ fontSize: 'var(--font-caption)', color: 'text.secondary', mr: 0.5 }}>{number}</Box>;
}

/**
 * V101 (FR-101-13, FR-101-14): the verses of a chapter, one below the other
 * over the full width. With `onPick` each verse is a button to choose it
 * (V67 GW-FR-02); its name is its number and its text, so a screen reader
 * reads the verse itself.
 */
export function ChapterVerses({ lines, chosen, onPick }: Readonly<{
  lines: ProverbLine[];
  /** The number of the chosen verse, if any. */
  chosen?: number;
  onPick?: (line: ProverbLine) => void;
}>) {
  return (
    <Stack className="field-full" lang="en" spacing={0.5}>
      {lines.map((line) => (onPick ? (
        <Box key={line.verse} component="button" type="button" onClick={() => onPick(line)} aria-pressed={chosen === line.verse}
          sx={{
            textAlign: 'left', font: 'inherit', fontSize: 'var(--font-body)', color: 'inherit', cursor: 'pointer', minHeight: 44,
            border: 1, borderRadius: 'var(--style-radius-control)', px: 1, py: 0.5,
            borderColor: chosen === line.verse ? 'primary.main' : 'transparent',
            bgcolor: chosen === line.verse ? 'action.selected' : 'transparent',
          }}>
          <VerseNumber number={line.verse} />{' '}{line.text}
        </Box>
      ) : (
        <Box key={line.verse} component="p" sx={{ m: 0, fontSize: 'var(--font-body)' }}><VerseNumber number={line.verse} />{' '}{line.text}</Box>
      )))}
    </Stack>
  );
}
