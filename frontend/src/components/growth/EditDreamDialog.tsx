import { announceResume } from '../move/resumeOffer';
import { useEffect, useState, useRef } from 'react';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import { listDreams, updateDream } from '../../api/dreamApi';
import type { Dream } from '../../types/vision';
import { useFormDraft } from '../../hooks/useFormDraft';
import { useI18n } from '../../i18n/I18nContext';
import type { DreamRequest } from '../../types/vision';
import { DraftRestoreBar } from '../common/DraftRestoreBar';
import { FormError } from '../common/FormError';
import { Button } from '../common/Button';
import { Loading } from '../common/Loading';
import { ClearableDate } from '../common/ClearableDate';

/**
 * V67 (GW-FR-11): the dream's vision fields, saved with the dream's other fields
 * as they are. Also opened by a monthly review's Revise (V81 D-81-4).
 */
export function EditDreamDialog({ token, dreamId, onClose, onSaved }: { token: string; dreamId: number; onClose: () => void; onSaved: () => Promise<void> }) {
  const loaded = useRef<Dream | undefined>(undefined);
  const { t } = useI18n();
  const [request, setRequest] = useState<DreamRequest | null>(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let live = true;
    listDreams(token)
      .then((dreams) => {
        const dream = dreams.find((item) => item.id === dreamId);
        if (!live) return;
        loaded.current = dream;
        if (dream) setRequest({ ...(dream as unknown as DreamRequest) });
        else setError(t('This dream is no longer available.'));
      })
      .catch((failure: unknown) => {
        if (live) setError(failure instanceof Error ? failure.message : t('Unable to load this page.'));
      });
    return () => {
      live = false;
    };
  }, [token, dreamId, t]);

  const draft = useFormDraft({
    name: 'dream-vision', id: dreamId, open: request !== null,
    values: {
      title: request?.title ?? '', description: request?.description ?? '', successDefinition: request?.successDefinition ?? '',
      targetDate: request?.targetDate ?? '',
    },
    onRestore: (kept) => setRequest((current) => current && { ...current, ...kept }),
  });

  async function save() {
    if (!request) return;
    setSaving(true);
    setError('');
    const forgetDraft = draft.saving();
    try {
      announceResume(loaded.current, await updateDream(token, dreamId, request));
      forgetDraft();
      await onSaved();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : t('Unable to save.'));
      setSaving(false);
    }
  }

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm" aria-labelledby="edit-dream-title">
      <DialogTitle id="edit-dream-title">{t('Edit the dream')}</DialogTitle>
      <DialogContent>
        {!request && !error && <Loading />}
        {request && (
          <Stack spacing={2} sx={{ mt: 1 }}>
            {draft.offered && <DraftRestoreBar onRestore={draft.restore} onDiscard={draft.discard} />}
            <TextField required label={t('Dream')} value={request.title}
              onChange={(event) => setRequest({ ...request, title: event.target.value })} />
            <TextField multiline minRows={2} label={t('Description')} value={request.description ?? ''}
              onChange={(event) => setRequest({ ...request, description: event.target.value })} />
            <TextField multiline minRows={2} label={t('What will success look like?')} value={request.successDefinition ?? ''}
              onChange={(event) => setRequest({ ...request, successDefinition: event.target.value })} />
            <ClearableDate label={t('Target date')} value={request.targetDate} onClear={() => setRequest({ ...request, targetDate: '' })}>
              <TextField type="date" label={t('Target date')} value={request.targetDate ?? ''}
                onChange={(event) => setRequest({ ...request, targetDate: event.target.value })}
                slotProps={{ inputLabel: { shrink: true } }} />
            </ClearableDate>
          </Stack>
        )}
      </DialogContent>
      <div className="dialog-error"><FormError failure={error} /></div>
      <DialogActions>
        <Button variant="secondary" onClick={onClose}>{t('Cancel')}</Button>
        <Button disabled={!request || !request.title.trim() || saving} onClick={() => void save()}>{saving ? t('Saving...') : t('Save')}</Button>
      </DialogActions>
    </Dialog>
  );
}
