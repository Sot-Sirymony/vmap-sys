import { FormEvent, useCallback, useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { archiveVerse, createVerse, listVerses, updateVerse } from '../api/growthApi';
import { listVisionAreas } from '../api/visionAreaApi';
import { Button } from '../components/common/Button';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { Loading } from '../components/common/Loading';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../i18n/I18nContext';
import type { Verse, VerseRequest } from '../types/growth';
import type { VisionArea } from '../types/vision';
import { PageSection } from './PageSection';
import { LifeAreaSelect } from '../components/growth/LifeAreaSelect';

type Draft = { reference: string; ownWords: string; visionAreaId: string; whyMatters: string };
const BLANK: Draft = { reference: '', ownWords: '', visionAreaId: '', whyMatters: '' };

/**
 * V66 (GS-FR-09, GS-FR-10): every verse the user saved, searchable by words
 * and filtered by life area. A verse of the day is added from the Daily Log;
 * here the user can add a library verse, change one or archive it.
 */
export function VersesPage() {
  const { t } = useI18n();
  const { token } = useAuth();
  const [verses, setVerses] = useState<Verse[] | null>(null);
  const [areas, setAreas] = useState<VisionArea[]>([]);
  const [query, setQuery] = useState('');
  const [areaFilter, setAreaFilter] = useState('');
  const [loadError, setLoadError] = useState('');
  const [editing, setEditing] = useState<number | 'new' | null>(null);
  const [draft, setDraft] = useState<Draft>(BLANK);
  const [linked, setLinked] = useState<{ reference: string; chapter: number; verseNumber: number } | null>(null);
  const [saveError, setSaveError] = useState('');

  const load = useCallback(async () => {
    if (!token) return;
    setLoadError('');
    try {
      setVerses(await listVerses(token, query.trim(), areaFilter ? Number(areaFilter) : undefined));
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : t('Unable to load verses.'));
    }
  }, [token, query, areaFilter, t]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 250);
    return () => window.clearTimeout(timer);
  }, [load]);

  useEffect(() => {
    if (!token) return;
    listVisionAreas(token).then(setAreas).catch(() => setAreas([]));
  }, [token]);

  function startEdit(verse: Verse | null) {
    setSaveError('');
    if (verse === null) {
      setDraft(BLANK);
      setLinked(null);
      setEditing('new');
      return;
    }
    setDraft({
      reference: verse.reference,
      ownWords: verse.ownWords,
      visionAreaId: verse.visionAreaId ? String(verse.visionAreaId) : '',
      whyMatters: verse.whyMatters ?? '',
    });
    setLinked(verse.chapter && verse.verseNumber ? { reference: verse.reference, chapter: verse.chapter, verseNumber: verse.verseNumber } : null);
    setEditing(verse.id);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!token || editing === null) return;
    const request: VerseRequest = {
      reference: draft.reference.trim(),
      ownWords: draft.ownWords.trim(),
      visionAreaId: draft.visionAreaId ? Number(draft.visionAreaId) : null,
      whyMatters: draft.whyMatters.trim() || null,
      ofTheDay: false,
      // V67 (D-67-2): a picked verse keeps its link while its reference is unchanged.
      ...(linked && linked.reference === draft.reference.trim() ? { chapter: linked.chapter, verseNumber: linked.verseNumber } : {}),
    };
    try {
      if (editing === 'new') {
        await createVerse(token, request);
      } else {
        await updateVerse(token, editing, request);
      }
      setEditing(null);
      await load();
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : t('Unable to save.'));
    }
  }

  async function archive(verse: Verse) {
    if (!token) return;
    if (!window.confirm(t('Archive this verse? It leaves the library but stays in your export.'))) return;
    await archiveVerse(token, verse.id);
    await load();
  }

  return (
    <PageSection
      title={t('Verse Library')}
      subtitle={t('The verses you saved, in your own words, by life area')}
      actions={<Button onClick={() => startEdit(null)}>{t('Add a verse')}</Button>}
    >
      <Stack spacing={2}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <TextField label={t('Search')} value={query} onChange={(event) => setQuery(event.target.value)}
            size="small" sx={{ flex: 1 }} />
          <LifeAreaSelect token={token} areas={areas} value={areaFilter} onChange={setAreaFilter} emptyLabel={t('All life areas')}
            onAreasAdded={(added) => setAreas((current) => [...current, ...added])} />
        </Stack>

        {editing !== null && (
          <Card variant="outlined">
            <CardContent>
              <Stack component="form" spacing={2} onSubmit={(event) => void submit(event)}>
                <Typography variant="subtitle1" component="h2">{editing === 'new' ? t('Add a verse') : t('Change this verse')}</Typography>
                {saveError && <Alert severity="error">{saveError}</Alert>}
                <TextField required label={t('Reference')} placeholder={t('For example, Proverbs 3:5')} value={draft.reference}
                  onChange={(event) => setDraft({ ...draft, reference: event.target.value })} slotProps={{ htmlInput: { maxLength: 60 } }} />
                <TextField required multiline minRows={2} label={t('In my own words')} value={draft.ownWords}
                  onChange={(event) => setDraft({ ...draft, ownWords: event.target.value })} slotProps={{ htmlInput: { maxLength: 1000 } }} />
                <LifeAreaSelect token={token} areas={areas} value={draft.visionAreaId}
                  onChange={(value) => setDraft({ ...draft, visionAreaId: value })}
                  onAreasAdded={(added) => setAreas((current) => [...current, ...added])} />
                <TextField multiline minRows={2} label={t('Why it matters to me')} value={draft.whyMatters}
                  onChange={(event) => setDraft({ ...draft, whyMatters: event.target.value })} slotProps={{ htmlInput: { maxLength: 1000 } }} />
                <Stack direction="row" spacing={1}>
                  <Button type="submit" disabled={!draft.reference.trim() || !draft.ownWords.trim()}>{t('Save')}</Button>
                  <Button variant="secondary" onClick={() => setEditing(null)}>{t('Cancel')}</Button>
                </Stack>
              </Stack>
            </CardContent>
          </Card>
        )}

        {loadError && <ErrorMessage message={loadError} onRetry={() => void load()} />}
        {!verses && !loadError && <Loading />}
        {verses && verses.length === 0 && (
          <EmptyState>{query || areaFilter ? t('No verse matches this search.') : t('No verses yet. Save one from the Daily Log.')}</EmptyState>
        )}
        {verses?.map((verse) => (
          <Card key={verse.id} variant="outlined">
            <CardContent>
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 1 }}>
                <Typography variant="subtitle1" component="h2">{verse.reference}</Typography>
                <Typography variant="body2" color="text.secondary">{verse.verseDate}</Typography>
                {verse.ofTheDay && <Chip size="small" color="primary" label={t('Verse of the day')} />}
                {verse.visionAreaName && <Chip size="small" variant="outlined" label={verse.visionAreaName} />}
              </Stack>
              {/* V67 (GW-FR-03): a picked verse shows its WEB text. */}
              {verse.verseText && (
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1, fontStyle: 'italic' }}>{verse.verseText}</Typography>
              )}
              <Typography variant="body1" sx={{ mt: 1 }}>{verse.ownWords}</Typography>
              {verse.whyMatters && (
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                  {t('Why it matters')}: {verse.whyMatters}
                </Typography>
              )}
              <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
                <Button variant="text" onClick={() => startEdit(verse)}>{t('Edit')}</Button>
                <Button variant="text" onClick={() => void archive(verse)}>{t('Archive')}</Button>
              </Stack>
            </CardContent>
          </Card>
        ))}
      </Stack>
    </PageSection>
  );
}
