import { FormEvent, useState } from 'react';
import Box from '@mui/material/Box';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import { createPartner, listPartners } from '../../api/partnerApi';
import { FormError } from '../common/FormError';
import { Button } from '../common/Button';
import { Input } from '../common/Input';
import { Modal } from '../common/Modal';
import { tr } from '../../i18n/translate';
import type { Partner } from '../../types/vision';
import { toFailure, type FormFailure } from '../../utils/formErrors';

export type WhoKind = 'PERSON' | 'RESOURCE';

/** The same name, with case and spaces ignored (as the server matches a person helper to a partner). */
const nameKey = (name: string) => name.trim().replace(/\s+/g, ' ').toLowerCase();

/**
 * V80 (FR-80-12, D-80-2): one add for "Who can help". A person needs only a name and is entered once: a name the
 * user already has is not added again. Contact details wait behind More details (the full partner form). A
 * resource opens the helper form.
 */
export function AddWhoCanHelpDialog({ token, initialKind, onClose, onAdded, onMoreDetails, onResource }: Readonly<{
  token: string;
  initialKind: WhoKind;
  onClose: () => void;
  onAdded: (partner: Partner) => void;
  onMoreDetails: (name: string) => void;
  onResource: () => void;
}>) {
  const [kind, setKind] = useState<WhoKind>(initialKind);
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<FormFailure | string>('');

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (kind === 'RESOURCE') {
      onResource();
      return;
    }
    const trimmed = name.trim();
    if (!trimmed) {
      return;
    }
    setSaving(true);
    setError('');
    try {
      const found = await listPartners(token, 0, 50, false, undefined, trimmed);
      const existing = found.content.find((partner) => nameKey(partner.name) === nameKey(trimmed));
      if (existing) {
        setError(tr('{name} is already one of your people.', { name: existing.name }));
        return;
      }
      onAdded(await createPartner(token, { name: trimmed, supportType: 'OTHER', status: 'TO_CONTACT' }));
    } catch (addError) {
      setError(toFailure(addError, tr('Unable to add this person.')));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={tr('Add to Who can help')} onClose={onClose}>
      <Box component="form" onSubmit={(event: FormEvent) => void submit(event)} sx={{ display: 'grid', gap: 1.5, pt: 1 }}>
        <ToggleButtonGroup exclusive size="small" value={kind} aria-label={tr('Person or resource')}
          onChange={(_event, value: WhoKind | null) => { if (value) { setKind(value); setError(''); } }}>
          <ToggleButton value="PERSON">{tr('Person')}</ToggleButton>
          <ToggleButton value="RESOURCE">{tr('Resource')}</ToggleButton>
        </ToggleButtonGroup>
        {kind === 'PERSON' ? (
          <label>
            {tr('Their name')}
            <Input value={name} onChange={(event) => setName(event.target.value)} maxLength={180} autoFocus required />
            <span className="field-hint">{tr('A name is enough. Add contact details later, or now under More details.')}</span>
          </label>
        ) : (
          <Typography variant="body2">{tr('A book, course, tool, process or other resource. It opens the resource form.')}</Typography>
        )}
        <FormError failure={error} />
        <Box className="dialog-actions" sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
          <Button type="submit" disabled={saving || (kind === 'PERSON' && !name.trim())}>
            {kind === 'PERSON' ? (saving ? tr('Saving…') : tr('Add')) : tr('Continue')}
          </Button>
          {kind === 'PERSON' && <Button variant="secondary" onClick={() => onMoreDetails(name.trim())}>{tr('More details')}</Button>}
          <Button variant="text" onClick={onClose}>{tr('Cancel')}</Button>
        </Box>
      </Box>
    </Modal>
  );
}
