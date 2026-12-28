import { FormEvent, ReactNode, useCallback, useEffect, useMemo, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Checkbox from '@mui/material/Checkbox';
import Chip from '@mui/material/Chip';
import FormControlLabel from '@mui/material/FormControlLabel';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useSearchParams } from 'react-router';
import { Button } from '../common/Button';
import { ErrorMessage } from '../common/ErrorMessage';
import { Loading } from '../common/Loading';
import { EmptyState } from '../common/EmptyState';
import { DraftRestoreBar } from '../common/DraftRestoreBar';
import { ListToolbar } from '../common/ListToolbar';
import { ShowArchivedToggle } from '../common/ShowArchivedToggle';
import { useAuth } from '../../context/AuthContext';
import { useI18n } from '../../i18n/I18nContext';
import { failed, useArchiveUndo } from '../../hooks/useArchiveUndo';
import { useEntryFocus } from '../../hooks/useEntryFocus';
import { useFormDraft } from '../../hooks/useFormDraft';
import { useListAddress } from '../../hooks/useListAddress';
import { PageSection } from '../../pages/PageSection';
import { WhenToUse, type WhenToUsePage } from './WhenToUse';
import { PrivacyLine, type PrivateKind } from './PrivacyLine';
import { useSaveNumber } from '../../hooks/useSaveNumber';

export type LogField = {
  key: string;
  label: string;
  kind: 'text' | 'textarea' | 'checkbox' | 'select' | 'date';
  required?: boolean;
  hint?: string;
  options?: { value: string; label: string }[];
  /** V67: shown (and sent) only while this is true, e.g. Outcome once Resolved is chosen. */
  showWhen?: (values: Values) => boolean;
  /** V67: a counter, and saving is refused past this length. */
  maxLength?: number;
};

type Entry = { id: number; entryDate?: string; archived?: boolean };
export type Values = Record<string, string | boolean | null>;

/** V107 (FR-107-06): one filter of a log, and the value an entry has for it. */
export type LogFilter<T> = { key: string; label: string; options: { value: string; label: string }[]; valueOf: (entry: T) => string };

/** V107: what the lines of an entry can ask of the page. */
export type LogEntryPage = {
  /** Reads the log again. */
  reload: () => Promise<void>;
  /** Puts the person back at this entry. */
  goBack: () => void;
};

type LogPageProps<T extends Entry> = {
  /** V107 (FR-107-04): names the form for its unsaved text, such as "setback". */
  name: string;
  /** V107 (FR-107-35): the page's "When do I use this?" line. */
  whenToUse: WhenToUsePage;
  title: string;
  subtitle: string;
  intro?: ReactNode;
  /** V107 (FR-107-08): decides who the privacy line names. */
  privacy: PrivateKind;
  addLabel: string;
  editLabel?: string;
  emptyText: string;
  fields: LogField[];
  /** The starting values of a new entry. */
  blank: Values;
  list: (token: string, includeArchived: boolean) => Promise<T[]>;
  /** V118 (FR-118-01): `saveNumber` is the number of this form's save. */
  create: (token: string, request: Values, saveNumber?: string) => Promise<unknown>;
  update: (token: string, id: number, request: Values, entry: T) => Promise<unknown>;
  archive: (token: string, id: number) => Promise<unknown>;
  restore: (token: string, id: number) => Promise<unknown>;
  filters?: LogFilter<T>[];
  /** The card's title line. */
  heading: (entry: T) => string;
  /** Extra lines under the title, such as a checklist or status. */
  details?: (entry: T, page: LogEntryPage) => ReactNode;
  /** V67: a card above the list, built from the entries that are not archived (GW-FR-07). */
  summary?: (entries: T[]) => ReactNode;
  /** V67: the form values of an entry, when they are not its fields as they are (GW-FR-06). */
  fromEntry?: (entry: T) => Values;
  /** V67: the request built from the form values, when it differs from them. */
  toRequest?: (values: Values) => Values;
  /** V67 (UX-03): a sentence that says what to fix, or null when the values can be saved. */
  validate?: (values: Values) => string | null;
  /** V107 (FR-107-07): opens the form for a new entry at once, for a link that asks for it. */
  startOpen?: boolean;
  /** Another action beside the add button. */
  moreActions?: ReactNode;
  /** What stands below the list. */
  after?: ReactNode;
};

/** V107 (FR-107-06): the search and filters show from this many entries on, and this many show at first. */
const TOOLBAR_FROM = 10;
const PAGE_OF = 30;
const NO_FILTERS: never[] = [];

const domId = (id: number) => `log-entry-${id}`;

/**
 * V66 (GS-FR-23, GS-FR-26, GS-FR-28, GS-FR-29): a private log of dated entries
 * with one form to add or change an entry. Used by Setbacks & Attempts, the
 * Criticism, Character and Relationship logs, and since V107 the fear log.
 * V107: archive has Undo, archived entries can come back, unsaved text is kept
 * for this tab, and long logs can be searched.
 */
export function LogPage<T extends Entry>(props: Readonly<LogPageProps<T>>) {
  const { t } = useI18n();
  const { token } = useAuth();
  const { list, filters = NO_FILTERS as LogFilter<T>[] } = props;
  const [entries, setEntries] = useState<T[] | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [editing, setEditing] = useState<number | 'new' | null>(props.startOpen ? 'new' : null);
  const [values, setValues] = useState<Values>(props.blank);
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);
  const [shownCount, setShownCount] = useState(PAGE_OF);
  const { formHeading, listTop, goBackTo } = useEntryFocus(editing, domId);
  // V67 (GW-FR-10): a link such as /relationship-log?entry=12 brings that entry into view.
  const [searchParams] = useSearchParams();
  const focusId = Number(searchParams.get('entry')) || null;

  const rules = useMemo(() => Object.fromEntries(filters.map((filter) =>
    [filter.key, (value: string) => filter.options.some((option) => option.value === value)] as const)), [filters]);
  const address = useListAddress(rules, { privateSearch: true });
  const draft = useFormDraft({ name: `log-${props.name}`, id: editing === 'new' ? null : editing, open: editing !== null, values, onRestore: setValues });

  const load = useCallback(async () => {
    if (!token) return;
    setLoadError('');
    try {
      setEntries(await list(token, showArchived));
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : t('Unable to load this page.'));
    }
  }, [token, list, showArchived, t]);

  useEffect(() => {
    void load();
  }, [load]);

  const { rowError, archive, restore } = useArchiveUndo({
    archive: useCallback((id: number) => props.archive(token ?? '', id), [props.archive, token]),
    restore: useCallback((id: number) => props.restore(token ?? '', id), [props.restore, token]),
    reload: load,
  });

  const words = address.search.trim().toLowerCase();
  const found = entries?.filter((entry) => filters.every((filter) => {
    const wanted = address.filters[filter.key];
    return !wanted || filter.valueOf(entry) === wanted;
  }) && (!words || searchText(entry, props).includes(words))) ?? [];
  // An entry a link asks for is shown, however old it is.
  const linkedAt = focusId ? found.findIndex((entry) => entry.id === focusId) : -1;
  const shown = found.slice(0, Math.max(shownCount, linkedAt + 1));
  const withToolbar = (entries?.length ?? 0) >= TOOLBAR_FROM || address.hasFilters;

  const linkedReady = linkedAt !== -1;
  useEffect(() => {
    if (focusId && linkedReady) document.getElementById(domId(focusId))?.scrollIntoView?.({ block: 'center' });
  }, [focusId, linkedReady]);

  function open(id: number | 'new', next: Values) {
    setValues(next);
    setSaveError('');
    setEditing(id);
  }

  function startEdit(entry: T) {
    if (props.fromEntry) {
      open(entry.id, { ...props.blank, ...props.fromEntry(entry) });
      return;
    }
    const next: Values = { ...props.blank };
    for (const field of props.fields) {
      const value = (entry as Record<string, unknown>)[field.key];
      if (field.kind === 'checkbox') next[field.key] = Boolean(value);
      else next[field.key] = value === null || value === undefined ? '' : String(value);
    }
    open(entry.id, next);
  }

  function close(backTo: number | null) {
    setEditing(null);
    goBackTo(backTo);
  }

  const saveNumber = useSaveNumber();
  // A form that is closed or opened again is another save.
  useEffect(() => saveNumber.renew(), [editing, saveNumber]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!token || editing === null) return;
    const problem = props.validate?.(values) ?? null;
    if (problem) {
      setSaveError(problem);
      return;
    }
    setSaving(true);
    setSaveError('');
    const saved = draft.saving();
    const request = requestFrom(props, values);
    try {
      let id: number | null = null;
      if (editing === 'new') {
        id = ((await props.create(token, request, saveNumber.of())) as { id?: number } | null | undefined)?.id ?? null;
      } else {
        id = editing;
        const entry = entries?.find((each) => each.id === editing);
        if (entry) await props.update(token, editing, request, entry);
      }
      saved();
      await load();
      close(id);
    } catch (error) {
      setSaveError(failed(t('This entry could not be saved.'), error));
    } finally {
      setSaving(false);
    }
  }

  const visible = props.fields.filter((field) => !field.showWhen || field.showWhen(values));
  const missing = visible.some((field) => field.required && field.kind !== 'checkbox'
    && String(values[field.key] ?? '').trim() === '');
  const tooLong = visible.some((field) => field.maxLength !== undefined && String(values[field.key] ?? '').length > field.maxLength);
  const formTitle = editing === 'new' ? props.addLabel : props.editLabel ?? t('Edit this entry');
  const archived = { shown: showArchived, toggle: () => setShowArchived((current) => !current) };

  return (
    <PageSection
      title={props.title}
      subtitle={props.subtitle}
      actions={<>
        {props.moreActions}
        {editing === null && <Button onClick={() => open('new', props.blank)}>{props.addLabel}</Button>}
      </>}
    >
      <Stack spacing={2}>
        <WhenToUse page={props.whenToUse} />
        {props.intro}
        <PrivacyLine kind={props.privacy} />
        {editing !== null && (
          <Card component="form" onSubmit={(event: FormEvent) => void handleSubmit(event)} aria-label={formTitle}>
            <CardContent>
              <Stack spacing={2}>
                <Typography variant="subtitle1" component="h2" ref={formHeading} tabIndex={-1} sx={{ scrollMarginTop: 96, outline: 'none' }}>{formTitle}</Typography>
                {draft.offered && <DraftRestoreBar onRestore={draft.restore} onDiscard={draft.discard} />}
                {visible.map((field) => (
                  <LogFieldInput key={field.key} field={field} value={values[field.key]}
                    onChange={(value) => setValues((current) => ({ ...current, [field.key]: value }))} />
                ))}
                {saveError && <Alert severity="error">{saveError}</Alert>}
                <Stack direction="row" spacing={1}>
                  <Button type="submit" disabled={saving || missing || tooLong}>{saving ? t('Saving...') : t('Save')}</Button>
                  <Button variant="secondary" onClick={() => close(editing === 'new' ? null : editing)}>{t('Cancel')}</Button>
                </Stack>
              </Stack>
            </CardContent>
          </Card>
        )}
        {loadError && <ErrorMessage message={loadError} onRetry={() => void load()} />}
        {!entries && !loadError && <Loading />}
        {entries && props.summary?.(entries.filter((entry) => !entry.archived))}
        {entries && (
          <Stack spacing={2} ref={listTop} tabIndex={-1} sx={{ outline: 'none' }} role="region" aria-label={t('Entries')}>
            {withToolbar ? (
              <ListToolbar list={address} entityLabel={t('entries')} archived={archived} results={found.length}
                filters={filters.map((filter) => ({ key: filter.key, label: filter.label, kind: 'choice', options: filter.options }))} />
            ) : <ShowArchivedToggle checked={showArchived} onToggle={archived.toggle} />}
            {found.length === 0 && editing === null && (
              <EmptyState>{address.hasFilters ? t('No entry matches this search.') : props.emptyText}</EmptyState>
            )}
            {shown.map((entry) => (
              <LogEntryCard key={entry.id} entry={entry} heading={props.heading(entry)} linked={focusId === entry.id}
                error={rowError?.id === entry.id ? rowError.message : ''}
                onEdit={() => startEdit(entry)}
                onArchive={() => void archive(entry.id).then((done) => { if (done) goBackTo(null); })}
                onRestore={() => void restore(entry.id).then((done) => { if (done) goBackTo(entry.id); })}>
                {props.details?.(entry, { reload: load, goBack: () => goBackTo(entry.id) })}
              </LogEntryCard>
            ))}
            {found.length > shown.length && (
              <Button variant="secondary" onClick={() => setShownCount(shown.length + PAGE_OF)}>
                {t('Show more ({count} left)', { count: found.length - shown.length })}
              </Button>
            )}
          </Stack>
        )}
        {props.after}
      </Stack>
    </PageSection>
  );
}

/** What the search looks through: the title line and everything the person typed. */
function searchText<T extends Entry>(entry: T, { heading, fields }: Pick<LogPageProps<T>, 'heading' | 'fields'>) {
  const typed = fields.filter((field) => field.kind === 'text' || field.kind === 'textarea')
    .map((field) => (entry as Record<string, unknown>)[field.key]).filter((value) => typeof value === 'string');
  return [heading(entry), ...typed].join(' ').toLowerCase();
}

function requestFrom<T extends Entry>({ fields, toRequest }: Pick<LogPageProps<T>, 'fields' | 'toRequest'>, values: Values): Values {
  const request: Values = {};
  for (const field of fields) {
    if (field.showWhen && !field.showWhen(values)) continue;
    const value = values[field.key];
    const text = typeof value === 'string' ? value.trim() : value;
    // A blank date or choice is sent as null, so the server keeps its default.
    request[field.key] = text === '' && (field.kind === 'date' || field.kind === 'select') ? null : text;
  }
  return toRequest ? toRequest(request) : request;
}

/** One entry. On a phone its actions stand below the text (NFR-107-03). */
function LogEntryCard({ entry, heading, linked, error, onEdit, onArchive, onRestore, children }: Readonly<{
  entry: Entry; heading: string; linked: boolean; error: string;
  onEdit: () => void; onArchive: () => void; onRestore: () => void; children?: ReactNode;
}>) {
  const { t } = useI18n();
  const titleId = `${domId(entry.id)}-title`;
  return (
    <Card id={domId(entry.id)} variant="outlined" tabIndex={-1}
      sx={linked ? { borderColor: 'primary.main', borderWidth: 2 } : undefined}>
      <CardContent>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <Box sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
            <Typography id={titleId} variant="subtitle1" component="h2">{heading}</Typography>
            {entry.entryDate && <Typography variant="caption" color="text.secondary" sx={{ mr: 1 }}>{entry.entryDate}</Typography>}
            {entry.archived && <Chip size="small" variant="outlined" sx={{ mr: 1 }} label={t('Archived')} />}
            {children}
          </Box>
          <Stack direction="row" spacing={1} sx={{ flexShrink: 0 }}>
            {entry.archived ? (
              <Button variant="secondary" aria-describedby={titleId} onClick={onRestore}>{t('Restore')}</Button>
            ) : (
              <>
                <Button variant="secondary" aria-describedby={titleId} onClick={onEdit}>{t('Edit')}</Button>
                <Button variant="text" aria-describedby={titleId} onClick={onArchive}>{t('Archive')}</Button>
              </>
            )}
          </Stack>
        </Stack>
        {error && <Alert severity="error" sx={{ mt: 1 }}>{error}</Alert>}
      </CardContent>
    </Card>
  );
}

function LogFieldInput({ field, value, onChange }: { field: LogField; value: string | boolean | null | undefined; onChange: (value: string | boolean) => void }) {
  const { t } = useI18n();
  const length = String(value ?? '').length;
  const over = field.maxLength !== undefined && length > field.maxLength;
  if (field.kind === 'checkbox') {
    return (
      <FormControlLabel
        control={<Checkbox checked={Boolean(value)} onChange={(event) => onChange(event.target.checked)} />}
        label={t(field.label)}
      />
    );
  }
  return (
    <TextField
      label={t(field.label)}
      value={String(value ?? '')}
      onChange={(event) => onChange(event.target.value)}
      required={field.required}
      error={over}
      helperText={over ? t('Keep it to {count} characters.', { count: field.maxLength?.toLocaleString('en') ?? '' })
        : field.maxLength !== undefined ? `${length} / ${field.maxLength.toLocaleString('en')}` : field.hint ? t(field.hint) : undefined}
      select={field.kind === 'select'}
      type={field.kind === 'date' ? 'date' : 'text'}
      multiline={field.kind === 'textarea'}
      minRows={field.kind === 'textarea' ? 2 : undefined}
      size="small"
      fullWidth
      slotProps={field.kind === 'date' ? { inputLabel: { shrink: true } } : undefined}
    >
      {field.kind === 'select' && field.options?.map((option) => (
        <MenuItem key={option.value} value={option.value}>{t(option.label)}</MenuItem>
      ))}
    </TextField>
  );
}
