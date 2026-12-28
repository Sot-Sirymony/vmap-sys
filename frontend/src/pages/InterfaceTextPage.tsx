import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import { listUiTextOverrides, resetUiTextOverride, saveUiTextOverride } from '../api/uiTextApi';
import { Button } from '../components/common/Button';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { Loading } from '../components/common/Loading';
import { SearchBar } from '../components/common/SearchBar';
import { InterfaceTextEditor } from '../components/interface-text/InterfaceTextEditor';
import { InterfaceTextRow, lineButtonId } from '../components/interface-text/InterfaceTextRow';
import { findLines, interfaceTextLines, type InterfaceTextLine, type TextFilter } from '../components/interface-text/interfaceTexts';
import { useAuth } from '../context/AuthContext';
import { useListAddress } from '../hooks/useListAddress';
import { useUnsavedChangesPrompt } from '../hooks/useUnsavedChangesPrompt';
import { currentLanguage, setOverrides, tr, type Language } from '../i18n/translate';
import type { UiTextOverride } from '../types/vision';
import { oneOf } from '../utils/listFilters';
import { can } from '../utils/permissions';
import { PageSection } from './PageSection';

const LANGUAGES: { value: Language; label: string }[] = [{ value: 'km', label: 'ខ្មែរ (Khmer)' }, { value: 'en', label: 'English' }];
const MORE = 50;
const ADDRESS = { lang: oneOf(['km', 'en']), show: oneOf(['changed', 'missing']) };

/** The line that was saved last, with the way back (FR-119-30). */
type Note = { source: string; text: string; undo?: () => Promise<UiTextOverride[]> };

const without = (changes: UiTextOverride[], source: string) => changes.filter((change) => change.sourceText !== source);

/**
 * FR-20: admin-only editing of interface text, per language. The server enforces the role.
 *
 * V119 (FR-119-25 to FR-119-30): a list of lines, one open at a time; the search, the filter and the language stand in the address.
 */
export function InterfaceTextPage() {
  const { token, user } = useAuth();
  const allowed = can(user, 'MANAGE_INTERFACE_TEXT');
  const address = useListAddress(ADDRESS);
  const language = (address.filters.lang || (currentLanguage() === 'km' ? 'km' : 'en')) as Language;
  const filter: TextFilter = address.filters.show === 'missing' && language !== 'km' ? 'all' : (address.filters.show || 'all') as TextFilter;
  const [changes, setChanges] = useState<UiTextOverride[] | null>(null);
  const [loadError, setLoadError] = useState('');
  const [openSource, setOpenSource] = useState<string | null>(null);
  const [changed, setChanged] = useState(false);
  const [note, setNote] = useState<Note | null>(null);
  const [undoError, setUndoError] = useState('');
  const [limit, setLimit] = useState(MORE);

  const load = useCallback(async (isCurrent: () => boolean) => {
    if (!token || !allowed) {
      return;
    }
    setLoadError('');
    setChanges(null);
    try {
      const next = await listUiTextOverrides(token, language);
      if (isCurrent()) setChanges(next);
    } catch (error) {
      if (isCurrent()) setLoadError(error instanceof Error ? tr(error.message) : tr('Unable to load interface text.'));
    }
  }, [token, allowed, language]);

  // Another language: its own texts, and an answer for the one before is thrown away.
  useEffect(() => {
    let current = true;
    setOpenSource(null);
    setChanged(false);
    setNote(null);
    void load(() => current);
    return () => {
      current = false;
    };
  }, [load]);

  const { ask, question } = useUnsavedChangesPrompt(changed && openSource !== null ? tr('The text of "{source}" is not saved.', { source: openSource }) : null);

  const lines = useMemo(() => (changes ? interfaceTextLines(language, changes) : []), [language, changes]);
  const counts = useMemo(() => ({
    all: lines.length,
    changed: lines.filter((line) => line.change).length,
    missing: lines.filter((line) => line.missing).length,
  }), [lines]);
  const search = useDeferredValue(address.search);
  const found = useMemo(() => findLines(lines, filter, search, note?.source), [lines, filter, search, note?.source]);

  const askRef = useRef(ask);
  askRef.current = ask;
  const openRef = useRef(openSource);
  openRef.current = openSource;
  const press = useCallback((source: string) => askRef.current(() => {
    setChanged(false);
    setNote(null);
    setUndoError('');
    setOpenSource(openRef.current === source ? null : source);
  }), []);

  if (!allowed) {
    return (
      <PageSection title={tr('Interface text')} subtitle={tr('Change the words the app uses')}>
        <Alert severity="info">{tr('Only an administrator can edit interface text.')}</Alert>
      </PageSection>
    );
  }

  /** FR-119-02: a search, a filter or a language closes the open text, so it asks before a changed one. */
  function look(change: () => void) {
    ask(() => {
      if (changed) {
        setChanged(false);
        setOpenSource(null);
      }
      setNote(null);
      setLimit(MORE);
      change();
    });
  }

  /** Keeps the cached changes for this device in step, when editing the language in use. */
  function applyHere(next: UiTextOverride[]) {
    setChanges(next);
    if (language === currentLanguage()) {
      setOverrides(Object.fromEntries(next.map((change) => [change.sourceText, change.text])));
    }
  }

  /** The line closes and keeps the focus; the message with Undo stands under it. */
  function close(source: string, next: UiTextOverride[], undo?: Note['undo']) {
    applyHere(next);
    setChanged(false);
    setOpenSource(null);
    setUndoError('');
    setNote({ source, text: undo ? tr('Saved. People see it when they load VMS again.') : tr('The text is back as it was.'), undo });
    document.getElementById(lineButtonId(source))?.focus();
  }

  /** Puts back the text a line had before: an earlier change, or the app's own words. */
  async function putBack(source: string, before: UiTextOverride | undefined, others: UiTextOverride[], id?: number): Promise<UiTextOverride[]> {
    if (!token) return others;
    if (before) return [...others, await saveUiTextOverride(token, language, source, before.text)];
    if (id !== undefined) await resetUiTextOverride(token, id);
    return others;
  }

  async function undo(from: Note) {
    if (!from.undo) return;
    setUndoError('');
    try {
      close(from.source, await from.undo());
    } catch (error) {
      setUndoError(error instanceof Error ? tr(error.message) : tr('Unable to save this text.'));
    }
  }

  /** The box of the open line, or the message of the last save. */
  function below(line: InterfaceTextLine, now: UiTextOverride[], signedIn: string) {
    const others = without(now, line.source);
    if (openSource === line.source) {
      return (
        <InterfaceTextEditor
          token={signedIn}
          language={language}
          line={line}
          onChanged={setChanged}
          onSaved={(saved) => close(line.source, [...others, saved], () => putBack(line.source, line.change, others, saved.id))}
          onReset={(removed) => close(line.source, others, () => putBack(line.source, removed, others))}
        />
      );
    }
    return note && (
      <Box sx={{ px: 1, pb: 1 }}>
        <Alert severity="success" role="status"
          action={note.undo && <Button variant="text" onClick={() => void undo(note)}>{tr('Undo')}</Button>}>
          {note.text}
        </Alert>
        {undoError && <Alert severity="error">{undoError}</Alert>}
      </Box>
    );
  }

  return (
    <PageSection title={tr('Interface text')} subtitle={tr('Change the words the app uses, in each language, without a code change')}>
      <Stack spacing={2}>
        <Alert severity="info">
          {tr('Changes apply to every account on this server. Keep placeholders such as {count} exactly as they are. Pages already open show a change after they reload.', { count: '{count}' })}
        </Alert>
        <Card>
          <CardContent>
            <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
              <Select
                size="small"
                value={language}
                onChange={(event) => look(() => address.setFilters({ lang: event.target.value, show: '' }))}
                SelectDisplayProps={{ 'aria-label': tr('Language') }}
              >
                {LANGUAGES.map((option) => <MenuItem key={option.value} value={option.value} lang={option.value}>{option.label}</MenuItem>)}
              </Select>
              <Box sx={{ flex: 1, minWidth: 200 }}>
                <SearchBar value={address.search} onChange={(value) => look(() => address.setSearch(value))} entityLabel="text" onBlur={address.settle} />
              </Box>
              {changes && (
                <ToggleButtonGroup exclusive size="small" value={filter} aria-label={tr('Show')}
                  onChange={(_event, value: TextFilter | null) => value && look(() => address.setFilters({ show: value === 'all' ? '' : value }))}
                  sx={{ flexWrap: 'wrap', '& .MuiToggleButton-root': { minHeight: 44 } }}>
                  <ToggleButton value="all">{tr('All ({count})', { count: counts.all })}</ToggleButton>
                  <ToggleButton value="changed">{tr('Changed ({count})', { count: counts.changed })}</ToggleButton>
                  {language === 'km' && <ToggleButton value="missing">{tr('No Khmer yet ({count})', { count: counts.missing })}</ToggleButton>}
                </ToggleButtonGroup>
              )}
            </Box>
          </CardContent>
        </Card>
        {loadError && <ErrorMessage message={loadError} onRetry={() => void load(() => true)} tryAgain />}
        {!changes && !loadError && <Loading />}
        {changes && token && (
          <>
            <Typography variant="body2" color="text.secondary" role="status">
              {found.length > limit
                ? tr('Showing {shown} of {count}', { shown: limit, count: found.length })
                : tr('{count} found', { count: found.length })}
            </Typography>
            <Stack component="ul" spacing={0.5} sx={{ listStyle: 'none', p: 0, m: 0 }}>
              {found.slice(0, limit).map((line) => (
                <InterfaceTextRow key={line.source} line={line} language={language} open={openSource === line.source} onPress={press}>
                  {openSource === line.source || note?.source === line.source ? below(line, changes, token) : null}
                </InterfaceTextRow>
              ))}
            </Stack>
            {found.length > limit && (
              <Box sx={{ '& .MuiButton-root': { minHeight: 44 } }}>
                <Button variant="secondary" onClick={() => setLimit(limit + MORE)}>{tr('Show 50 more')}</Button>
              </Box>
            )}
          </>
        )}
      </Stack>
      {question}
    </PageSection>
  );
}
