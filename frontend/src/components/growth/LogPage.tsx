import { FormEvent, ReactNode, useCallback, useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { Button } from '../common/Button';
import { ErrorMessage } from '../common/ErrorMessage';
import { Loading } from '../common/Loading';
import { EmptyState } from '../common/EmptyState';
import { useAuth } from '../../context/AuthContext';
import { useI18n } from '../../i18n/I18nContext';
import { PageSection } from '../../pages/PageSection';

export type LogField = {
  key: string;
  label: string;
  kind: 'text' | 'textarea' | 'checkbox' | 'select' | 'date';
  required?: boolean;
  hint?: string;
  options?: { value: string; label: string }[];
};

type Entry = { id: number; entryDate?: string };
type Values = Record<string, string | boolean | null>;

type LogPageProps<T extends Entry> = {
  title: string;
  subtitle: string;
  intro?: ReactNode;
  addLabel: string;
  emptyText: string;
  fields: LogField[];
  /** The starting values of a new entry. */
  blank: Values;
  list: (token: string) => Promise<T[]>;
  create: (token: string, request: Values) => Promise<unknown>;
  update: (token: string, id: number, request: Values) => Promise<unknown>;
  archive: (token: string, id: number) => Promise<unknown>;
  /** The card's title line. */
  heading: (entry: T) => string;
  /** Extra lines under the title, such as a checklist or status. */
  details?: (entry: T) => ReactNode;
};

/**
 * V66 (GS-FR-23, GS-FR-26, GS-FR-28, GS-FR-29): a private log of dated entries
 * with one form to add or change an entry. Used by Setbacks & Attempts and the
 * Criticism, Character and Relationship logs (GS-NFR-03: owner only).
 */
export function LogPage<T extends Entry>(props: LogPageProps<T>) {
  const { t } = useI18n();
  const { token } = useAuth();
  const [entries, setEntries] = useState<T[] | null>(null);
  const [loadError, setLoadError] = useState('');
  const [editing, setEditing] = useState<number | 'new' | null>(null);
  const [values, setValues] = useState<Values>(props.blank);
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);
  const { list } = props;

  const load = useCallback(async () => {
    if (!token) return;
    setLoadError('');
    try {
      setEntries(await list(token));
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : t('Unable to load this page.'));
    }
  }, [token, list, t]);

  useEffect(() => {
    void load();
  }, [load]);

  function startNew() {
    setValues(props.blank);
    setSaveError('');
    setEditing('new');
  }

  function startEdit(entry: T) {
    const next: Values = { ...props.blank };
    for (const field of props.fields) {
      const value = (entry as Record<string, unknown>)[field.key];
      if (field.kind === 'checkbox') next[field.key] = Boolean(value);
      else next[field.key] = value === null || value === undefined ? '' : String(value);
    }
    setValues(next);
    setSaveError('');
    setEditing(entry.id);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!token || editing === null) return;
    setSaving(true);
    setSaveError('');
    const request: Values = {};
    for (const field of props.fields) {
      const value = values[field.key];
      const text = typeof value === 'string' ? value.trim() : value;
      // A blank date or choice is sent as null, so the server keeps its default.
      request[field.key] = text === '' && (field.kind === 'date' || field.kind === 'select') ? null : text;
    }
    try {
      if (editing === 'new') await props.create(token, request);
      else await props.update(token, editing, request);
      setEditing(null);
      await load();
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : t('Unable to save.'));
    } finally {
      setSaving(false);
    }
  }

  async function handleArchive(id: number) {
    if (!token) return;
    try {
      await props.archive(token, id);
      await load();
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : t('Unable to save.'));
    }
  }

  const missing = props.fields.some((field) => field.required && field.kind !== 'checkbox'
    && String(values[field.key] ?? '').trim() === '');

  return (
    <PageSection
      title={props.title}
      subtitle={props.subtitle}
      actions={editing === null ? <Button onClick={startNew}>{props.addLabel}</Button> : undefined}
    >
      <Stack spacing={2}>
        {props.intro}
        <Alert severity="info" variant="outlined">{t('Only you can see these entries. Your coach and the AI never read them.')}</Alert>
        {editing !== null && (
          <Card component="form" onSubmit={handleSubmit} aria-label={props.addLabel}>
            <CardContent>
              <Stack spacing={2}>
                {props.fields.map((field) => (
                  <LogFieldInput key={field.key} field={field} value={values[field.key]}
                    onChange={(value) => setValues((current) => ({ ...current, [field.key]: value }))} />
                ))}
                {saveError && <Alert severity="error">{saveError}</Alert>}
                <Stack direction="row" spacing={1}>
                  <Button type="submit" disabled={saving || missing}>{saving ? t('Saving...') : t('Save')}</Button>
                  <Button variant="secondary" onClick={() => setEditing(null)}>{t('Cancel')}</Button>
                </Stack>
              </Stack>
            </CardContent>
          </Card>
        )}
        {loadError && <ErrorMessage message={loadError} onRetry={() => void load()} />}
        {!entries && !loadError && <Loading />}
        {entries && entries.length === 0 && editing === null && <EmptyState>{props.emptyText}</EmptyState>}
        {entries?.map((entry) => (
          <Card key={entry.id} variant="outlined">
            <CardContent>
              <Stack direction="row" spacing={1} sx={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <Typography variant="subtitle1" component="h2">{props.heading(entry)}</Typography>
                  {entry.entryDate && <Typography variant="caption" color="text.secondary">{entry.entryDate}</Typography>}
                  {props.details?.(entry)}
                </div>
                <Stack direction="row" spacing={1}>
                  <Button variant="secondary" onClick={() => startEdit(entry)}>{t('Edit')}</Button>
                  <Button variant="text" onClick={() => void handleArchive(entry.id)}>{t('Archive')}</Button>
                </Stack>
              </Stack>
            </CardContent>
          </Card>
        ))}
      </Stack>
    </PageSection>
  );
}

function LogFieldInput({ field, value, onChange }: { field: LogField; value: string | boolean | null | undefined; onChange: (value: string | boolean) => void }) {
  const { t } = useI18n();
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
      helperText={field.hint ? t(field.hint) : undefined}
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
