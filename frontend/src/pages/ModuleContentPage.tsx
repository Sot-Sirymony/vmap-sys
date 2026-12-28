import { useCallback, useEffect, useRef, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import FormControl from '@mui/material/FormControl';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import useMediaQuery from '@mui/material/useMediaQuery';
import { ApiError } from '../api/apiClient';
import { listModuleContent, reorderModules, restoreModuleContent, updateModuleContent } from '../api/moduleContentApi';
import { Button } from '../components/common/Button';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { Loading } from '../components/common/Loading';
import { BringBackTextDialog } from '../components/modules/BringBackTextDialog';
import { ModuleOrderList, moduleButtonId } from '../components/modules/ModuleOrderList';
import { formOf, isChanged, notSavedText, type ModuleFormState } from '../components/modules/moduleText';
import { ModuleTextForm } from '../components/modules/ModuleTextForm';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useLeaveQuestion, useUnsavedChangesPrompt } from '../hooks/useUnsavedChangesPrompt';
import { tr } from '../i18n/translate';
import type { ModuleContent } from '../types/vision';
import { can } from '../utils/permissions';
import { PageSection } from './PageSection';

const LANGUAGES = [{ value: 'en', label: 'English' }, { value: 'km', label: 'ខ្មែរ (Khmer)' }];

/** The modules, with the language they were asked for (FR-119-06). */
type Loaded = { language: string; modules: ModuleContent[] };

const numbersOf = (modules: ModuleContent[]) => modules.map((module) => module.number);

/** The modules in the order of `numbers`, with their places. */
function inOrder(modules: ModuleContent[], numbers: number[]): ModuleContent[] {
  const byNumber = new Map(modules.map((module) => [module.number, module]));
  return numbers.flatMap((number, index) => {
    const module = byNumber.get(number);
    return module ? [{ ...module, position: index + 1 }] : [];
  });
}

function messageOf(error: unknown, fallback: string): string {
  return error instanceof Error ? tr(error.message) : fallback;
}

/**
 * FR-78: admin-only editing of module text and order. The server enforces the role.
 *
 * V119: the form holds the text of one module in one language, both named on its button. The order is a draft of its own.
 */
export function ModuleContentPage() {
  const { token, user } = useAuth();
  const { showToast } = useToast();
  const allowed = can(user, 'MANAGE_MODULE_CONTENT');
  const phone = useMediaQuery('(max-width:899.95px)');
  const [language, setLanguage] = useState('km');
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [form, setForm] = useState<ModuleFormState | null>(null);
  const [order, setOrder] = useState<number[] | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [bringingBack, setBringingBack] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [outdated, setOutdated] = useState(false);
  const [orderError, setOrderError] = useState('');
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [ordering, setOrdering] = useState(false);
  /** The newest request: a slower answer for a language left meanwhile is thrown away. */
  const request = useRef(0);
  /** The module to open once a language is loaded. */
  const wanted = useRef<number | null>(null);

  const open = useCallback((module: ModuleContent, itsLanguage: string) => {
    wanted.current = module.number;
    setForm(formOf(module, itsLanguage));
    setSaved(false);
    setSaveError('');
    setOutdated(false);
  }, []);

  const load = useCallback(async () => {
    if (!token || !allowed) {
      return;
    }
    request.current += 1;
    const own = request.current;
    setLoaded(null);
    setForm(null);
    setLoadError('');
    try {
      const modules = await listModuleContent(token, language);
      if (own !== request.current) return;
      setLoaded({ language, modules });
      const first = modules.find((module) => module.number === wanted.current) ?? modules[0];
      if (first) open(first, language);
    } catch (error) {
      if (own === request.current) setLoadError(messageOf(error, tr('Unable to load module content.')));
    }
  }, [token, allowed, language, open]);

  useEffect(() => {
    void load();
  }, [load]);

  const modules = loaded?.modules ?? [];
  const selected = modules.find((module) => module.number === form?.number) ?? null;
  const textMessage = form && isChanged(form) ? notSavedText(form.language, form.saved.title) : null;
  const orderMessage = order ? tr('The new order of the modules is not saved.') : null;
  const { question } = useUnsavedChangesPrompt(textMessage ?? orderMessage);
  // Another module or language closes only the text; the order stays.
  const { ask, question: textQuestion } = useLeaveQuestion();

  // On a phone the list and the form take turns, and the focus goes with them (FR-119-33).
  const wasOpen = useRef(false);
  useEffect(() => {
    if (!phone || wasOpen.current === formOpen) return;
    wasOpen.current = formOpen;
    document.getElementById(formOpen ? 'module-form-heading' : moduleButtonId(wanted.current ?? 0))?.focus();
  }, [phone, formOpen]);

  if (!allowed) {
    return (
      <PageSection title={tr('Module content')} subtitle={tr('Edit the text and order of the modules')}>
        <Alert severity="info">{tr('Only an administrator can edit module content.')}</Alert>
      </PageSection>
    );
  }

  function select(number: number) {
    const module = modules.find((item) => item.number === number);
    if (!module || !loaded || saving) return;
    // The module that is open already, such as after the way back on a phone: what was typed is still there.
    if (number === form?.number) {
      setFormOpen(true);
      return;
    }
    ask(textMessage, () => {
      open(module, loaded.language);
      setFormOpen(true);
    });
  }

  /** The answer of the server becomes the text of the form, unless something was typed while it was on its way. */
  function takeOver(answer: ModuleContent, from: ModuleFormState) {
    setLoaded((current) => current && current.language === from.language ? {
      ...current, modules: current.modules.map((module) => (module.number === from.number ? { ...answer, position: module.position } : module)),
    } : current);
    setForm((current) => {
      if (current?.number !== from.number || current.language !== from.language) return current;
      const next = formOf(answer, from.language);
      return current.typed === from.typed ? next : { ...next, typed: current.typed };
    });
  }

  async function save() {
    if (!token || !form) {
      return;
    }
    const from = form;
    const { labels, ...text } = from.typed;
    setSaveError('');
    setOutdated(false);
    setSaved(false);
    setSaving(true);
    try {
      takeOver(await updateModuleContent(token, from.number, from.language, { ...text, fieldLabels: labels, version: from.version }), from);
      setSaved(true);
    } catch (error) {
      setSaveError(messageOf(error, tr('Unable to save this module.')));
      setOutdated(error instanceof ApiError && error.status === 409);
    } finally {
      setSaving(false);
    }
  }

  async function bringBack() {
    if (!token || !form) return;
    const from = form;
    const answer = await restoreModuleContent(token, from.number, from.language, from.version ?? 0);
    takeOver(answer, from);
    setBringingBack(false);
    setSaveError('');
    setSaved(true);
  }

  async function sendOrder(next: number[], before: number[]) {
    if (!token) return;
    setOrderError('');
    setOrdering(true);
    try {
      await reorderModules(token, next);
      setLoaded((current) => current && { ...current, modules: inOrder(current.modules, next) });
      // After Undo a newer draft of the order stays.
      setOrder((current) => (current === next ? null : current));
      showToast(tr('Order saved.'), { action: { label: tr('Undo'), onClick: () => void sendOrder(before, next) }, duration: 8000 });
    } catch (error) {
      setOrderError(messageOf(error, tr('Unable to change the order.')));
    } finally {
      setOrdering(false);
    }
  }

  const savedOrder = numbersOf(modules);
  const showList = !phone || !formOpen;
  const showForm = !phone || formOpen;

  return (
    <PageSection title={tr('Module content')} subtitle={tr('Changes apply to every account on this server')}>
      <Stack spacing={2}>
        {showList && (
          <label>
            {tr('Language')}
            <FormControl fullWidth size="small">
              <Select value={language} disabled={saving} SelectDisplayProps={{ 'aria-label': tr('Language') }}
                onChange={(event) => ask(textMessage, () => setLanguage(event.target.value))}>
                {LANGUAGES.map((option) => <MenuItem key={option.value} value={option.value}>{option.label}</MenuItem>)}
              </Select>
            </FormControl>
          </label>
        )}
        {loadError && (
          <>
            <Alert severity="error">{language === 'km' ? tr('The Khmer text could not be loaded.') : tr('The English text could not be loaded.')}</Alert>
            <ErrorMessage message={loadError} onRetry={() => void load()} tryAgain />
          </>
        )}
        {!loaded && !loadError && <Loading />}
        {loaded && token && (
          <Box sx={{ display: 'grid', gap: 2, alignItems: 'start', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 5fr) minmax(0, 7fr)' } }}>
            {showList && (
              <Stack spacing={1}>
                {orderError && <Alert severity="error">{orderError}</Alert>}
                <ModuleOrderList
                  modules={inOrder(modules, order ?? savedOrder)}
                  language={loaded.language}
                  selectedNumber={form?.number ?? null}
                  orderChanged={order !== null}
                  busy={ordering}
                  onSelect={select}
                  onOrder={(next) => setOrder(next.join() === savedOrder.join() ? null : next)}
                  onSave={() => order && void sendOrder(order, savedOrder)}
                  onDiscard={() => {
                    setOrder(null);
                    setOrderError('');
                  }}
                />
              </Stack>
            )}
            {showForm && selected && form && (
              <Stack spacing={1}>
                {phone && <Box sx={{ '& .MuiButton-root': { minHeight: 44 } }}><Button variant="text" onClick={() => setFormOpen(false)}>{tr('Back to the modules')}</Button></Box>}
                <ModuleTextForm
                  token={token}
                  module={selected}
                  form={form}
                  busy={saving}
                  saved={saved}
                  error={saveError}
                  onLoadNewest={outdated ? () => ask(textMessage, () => void load()) : undefined}
                  onType={(change) => {
                    setSaved(false);
                    setForm((current) => current && { ...current, typed: { ...current.typed, ...change } });
                  }}
                  onSave={() => void save()}
                  onBringBack={selected.previous ? () => ask(textMessage, () => {
                    setForm((current) => current && { ...current, typed: current.saved });
                    setBringingBack(true);
                  }) : undefined}
                />
              </Stack>
            )}
          </Box>
        )}
      </Stack>
      {bringingBack && selected?.previous && form && (
        <BringBackTextDialog module={selected} before={selected.previous} language={form.language} onRestore={bringBack} onClose={() => setBringingBack(false)} />
      )}
      {question}
      {textQuestion}
    </PageSection>
  );
}
