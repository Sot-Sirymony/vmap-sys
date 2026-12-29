import { useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import { listProverbChapter } from '../../api/growthApi';
import { useI18n } from '../../i18n/I18nContext';
import type { ProverbLine } from '../../types/growth';

const CHAPTERS = Array.from({ length: 31 }, (_, index) => index + 1);

/** V136 (FR-136-17): pick a chapter and verse of Proverbs. Typing the reference stays possible. */
export function ProverbPicker({ token, chapter, verseNumber, onPick }: Readonly<{
  token: string;
  chapter?: number;
  verseNumber?: number;
  onPick: (chapter: number, verseNumber: number) => void;
}>) {
  const { t } = useI18n();
  const [open, setOpen] = useState(chapter ?? 0);
  const [loaded, setLoaded] = useState<{ chapter: number; lines: ProverbLine[] } | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => setOpen(chapter ?? 0), [chapter]);
  useEffect(() => {
    if (!open) return;
    let current = true;
    setFailed(false);
    listProverbChapter(token, open)
      .then((lines) => { if (current) setLoaded({ chapter: open, lines }); })
      .catch(() => { if (current) setFailed(true); });
    return () => { current = false; };
  }, [token, open]);

  const lines = loaded?.chapter === open ? loaded.lines : [];
  const chosen = open === chapter && lines.some((line) => line.verse === verseNumber) ? verseNumber : 0;

  return (
    <Stack spacing={1}>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
        <TextField select size="small" label={t('Proverbs chapter')} value={open || ''} sx={{ minWidth: 180 }}
          onChange={(event) => setOpen(Number(event.target.value))}>
          {CHAPTERS.map((number) => <MenuItem key={number} value={number}>{number}</MenuItem>)}
        </TextField>
        <TextField select size="small" label={t('Proverbs verse')} value={chosen || ''} disabled={lines.length === 0} sx={{ flex: 1, minWidth: 0 }}
          onChange={(event) => onPick(open, Number(event.target.value))}
          slotProps={{ select: { renderValue: (value) => `${value}` } }}>
          {lines.map((line) => (
            <MenuItem key={line.verse} value={line.verse} lang="en" sx={{ whiteSpace: 'normal' }}>{line.verse}. {line.text}</MenuItem>
          ))}
        </TextField>
      </Stack>
      {failed && <Alert severity="error">{t('Unable to load this chapter. Pick it again, or type the reference.')}</Alert>}
    </Stack>
  );
}
