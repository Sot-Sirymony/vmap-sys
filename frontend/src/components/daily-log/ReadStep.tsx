import { useState } from 'react';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Button } from '../common/Button';
import { Disclosure } from '../common/Disclosure';
import { useI18n } from '../../i18n/I18nContext';
import type { DailyLog, ProverbLine } from '../../types/growth';
import { ChapterVerses } from './ChapterVerses';
import { coversVerse, type ProverbsLanguage } from './proverbsLanguage';
import { KhmerNotice, ProverbsLanguageSwitch } from './ProverbsLanguageSwitch';

/** V67 (GW-FR-02): a verse chosen in the Read step. */
export type PickedVerse = { chapter: number; verse: number; text: string; textKm?: string };

/**
 * V101 (FR-101-13 to FR-101-15): the chapter of the day over the full width,
 * with the buttons in view at the bottom while it is open.
 */
export function ReadStep({ log, primary, language, onLanguage, picked, onPick, onRead, onCapture }: Readonly<{
  log: DailyLog;
  /** This step has the page's blue button. */
  primary: boolean;
  /** V137: the language of the Proverbs, and the choice (FR-137-01). */
  language: ProverbsLanguage;
  onLanguage: (language: ProverbsLanguage) => void;
  picked: PickedVerse | null;
  onPick: (verse: PickedVerse | null) => void;
  onRead: () => void;
  onCapture: () => void;
}>) {
  const { t } = useI18n();
  const [extraOpen, setExtraOpen] = useState(false);
  const extra = log.extraReading ?? [];
  const chosen = picked?.chapter === log.chapter ? picked.verse : undefined;
  // GW-FR-02: tap to choose, tap another to replace, tap the chosen one again to clear.
  const toggle = (line: ProverbLine) => onPick(coversVerse(line, language, chosen)
    ? null : { chapter: log.chapter, verse: line.verse, text: line.text, textKm: line.textKm });
  const canCapture = chosen !== undefined && !log.verseOfDay;

  return (
    <>
      {log.khmer && <ProverbsLanguageSwitch language={language} onChange={onLanguage} />}
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
        {language === 'km' && log.khmer
          ? t('One chapter for each day of the month ({version})', { version: log.khmer.version })
          : t('One chapter for each day of the month (World English Bible)')}
        {!log.verseOfDay && <>{'. '}{t('Tap a verse to capture it as your verse of the day.')}</>}
      </Typography>
      {/* FR-137-08: the notice the rights holder asks for. */}
      {language === 'km' && log.khmer && <KhmerNotice notice={log.khmer.notice} />}
      <ChapterVerses lines={log.chapterText} language={language} chosen={chosen} onPick={log.verseOfDay ? undefined : toggle} />
      {/* V67 (GW-FR-01, BR-67-1): only on the last day of a short month; nothing is stored. */}
      {extra.length > 0 && (
        <Box sx={{ mt: 2 }}>
          <Disclosure label={t('Extra reading (optional)')} open={extraOpen} onToggle={setExtraOpen}
            hint={t('This month is short, so these chapters have no day of their own.')}>
            <Stack className="field-full" spacing={1}>
              {extra.map((chapter) => <ExtraChapterBlock key={chapter.chapter} chapter={chapter.chapter} lines={chapter.lines} language={language} />)}
            </Stack>
          </Disclosure>
        </Box>
      )}
      {(canCapture || !log.read) && (
        <div className="daily-step__bar">
          {canCapture && <Button variant={primary ? 'primary' : 'secondary'} onClick={onCapture}>{t('Capture this verse')}</Button>}
          {!log.read && <Button variant={primary && !canCapture ? 'primary' : 'secondary'} onClick={onRead}>{t('I have read it')}</Button>}
        </div>
      )}
    </>
  );
}

function ExtraChapterBlock({ chapter, lines, language }: Readonly<{ chapter: number; lines: ProverbLine[]; language: ProverbsLanguage }>) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  return (
    <Disclosure label={t('Proverbs {chapter}', { chapter })} open={open} onToggle={setOpen}>
      <ChapterVerses lines={lines} language={language} />
    </Disclosure>
  );
}
