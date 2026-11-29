import { useEffect, useState, type FormEvent } from 'react';
import Alert from '@mui/material/Alert';
import Checkbox from '@mui/material/Checkbox';
import FormControl from '@mui/material/FormControl';
import FormControlLabel from '@mui/material/FormControlLabel';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import { Button } from '../common/Button';
import { Input } from '../common/Input';
import { Textarea } from '../common/Textarea';
import { tr } from '../../i18n/translate';
import type { Helper, HelperKind, HelperRequest, ObstacleType, Partner } from '../../types/vision';
import {
  DEFAULT_KIND, HELPER_CATEGORIES, HELPER_KINDS, HELPER_KIND_LABELS, kindCanBePartner,
} from '../../utils/helperCategories';

type Props = {
  /** The helper being edited, or null for a new one in {@code category}. */
  helper: Helper | null;
  category: ObstacleType;
  /** The user's partners, for a person or organization (D-38-2). */
  partners: Partner[];
  /** V38.2: a reference code to offer for this kind and details, such as U01. */
  onSuggestCode?: (kind: HelperKind, details: string) => Promise<string>;
  onSave: (request: HelperRequest) => Promise<void>;
  onCancel: () => void;
};

/**
 * V38 (D-38-1, D-38-2): add or edit a helper. A person or organization may be
 * linked to one of the user's partners, or added as a new partner in the same
 * step; a book, course, tool and so on never is. V38.2: the optional Code
 * (such as U01) is filled in for a new helper from the provider's first letter
 * until the user types their own; it can be changed or left blank.
 */
export function HelperForm({ helper, category: startCategory, partners, onSuggestCode, onSave, onCancel }: Readonly<Props>) {
  const [category, setCategory] = useState<ObstacleType>(helper?.category ?? startCategory);
  const [kind, setKind] = useState<HelperKind>(helper?.kind ?? DEFAULT_KIND[startCategory]);
  const [name, setName] = useState(helper?.name ?? '');
  const [details, setDetails] = useState(helper?.details ?? '');
  const [linkUrl, setLinkUrl] = useState(helper?.linkUrl ?? '');
  const [partnerId, setPartnerId] = useState(helper?.partnerId ? String(helper.partnerId) : '');
  const [alsoAddAsPartner, setAlsoAddAsPartner] = useState(false);
  const [referenceCode, setReferenceCode] = useState(helper?.referenceCode ?? '');
  // A code the user typed, or one the helper already has, is never replaced by a suggestion.
  const [codeTouched, setCodeTouched] = useState(Boolean(helper));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const person = kindCanBePartner(kind);

  useEffect(() => {
    if (codeTouched || !onSuggestCode) {
      return undefined;
    }
    let current = true;
    const timer = setTimeout(() => {
      onSuggestCode(kind, details).then((code) => {
        if (current) {
          setReferenceCode(code);
        }
      }).catch(() => undefined);
    }, 400);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [codeTouched, onSuggestCode, kind, details]);

  async function suggestCode() {
    if (!onSuggestCode) {
      return;
    }
    try {
      setReferenceCode(await onSuggestCode(kind, details));
      setCodeTouched(true);
    } catch {
      // A failed suggestion leaves the field as it is; the code is optional.
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    event.stopPropagation();
    if (!name.trim()) {
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onSave({
        category,
        kind,
        name: name.trim(),
        details: details.trim() || undefined,
        linkUrl: linkUrl.trim() || undefined,
        partnerId: person && partnerId ? Number(partnerId) : null,
        alsoAddAsPartner: person && !partnerId && alsoAddAsPartner,
        referenceCode: referenceCode.trim() || undefined,
      });
    } catch (saveError) {
      setError(saveError instanceof Error ? tr(saveError.message) : tr('Unable to save the helper.'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={(event) => void submit(event)} aria-label={helper ? tr('Edit helper') : tr('New helper')}>
      <Stack spacing={2}>
        {helper && (
          <label>
            {tr('Helper ID')}
            <Input value={helper.code} readOnly />
          </label>
        )}
        <label>
          {tr('Code')}
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <Input value={referenceCode} maxLength={40} placeholder={tr('Optional, for example U01')}
              onChange={(event) => { setReferenceCode(event.target.value); setCodeTouched(true); }} />
            {onSuggestCode && <Button variant="secondary" onClick={() => void suggestCode()}>{tr('Suggest')}</Button>}
          </Stack>
          <span className="field-hint">{tr('Your own short code. Suggested from the provider in Details (Udemy gives U01). Leave blank if you do not need one.')}</span>
        </label>
        <label>
          {tr('Name')}
          <Input value={name} onChange={(event) => setName(event.target.value)} required autoFocus maxLength={220} />
        </label>
        <label>
          {tr('Category')}
          <FormControl fullWidth size="small">
            <Select SelectDisplayProps={{ 'aria-label': tr('Category') }} value={category} onChange={(event) => setCategory(event.target.value as ObstacleType)}>
              {HELPER_CATEGORIES.map((item) => <MenuItem key={item.type} value={item.type}>{item.label}</MenuItem>)}
            </Select>
          </FormControl>
        </label>
        <label>
          {tr('Kind')}
          <FormControl fullWidth size="small">
            <Select SelectDisplayProps={{ 'aria-label': tr('Kind') }} value={kind} onChange={(event) => setKind(event.target.value as HelperKind)}>
              {HELPER_KINDS.map((item) => <MenuItem key={item} value={item}>{HELPER_KIND_LABELS[item]}</MenuItem>)}
            </Select>
          </FormControl>
        </label>
        {person && (
          <label>
            {tr('Partner')}
            <FormControl fullWidth size="small">
              <Select SelectDisplayProps={{ 'aria-label': tr('Partner') }} displayEmpty value={partnerId}
                onChange={(event) => setPartnerId(event.target.value)}>
                <MenuItem value="">{tr('None')}</MenuItem>
                {partners.map((partner) => <MenuItem key={partner.id} value={String(partner.id)}>{partner.name}</MenuItem>)}
              </Select>
            </FormControl>
            <span className="field-hint">{tr('Link a partner to write them a message from here.')}</span>
          </label>
        )}
        {person && !partnerId && !helper?.partnerId && (
          <FormControlLabel control={<Checkbox checked={alsoAddAsPartner} onChange={(event) => setAlsoAddAsPartner(event.target.checked)} />}
            label={tr('Also add as a partner')} />
        )}
        <label>
          {tr('Details')}
          <Textarea value={details} onChange={(event) => setDetails(event.target.value)} maxLength={2000} />
        </label>
        <label>
          {tr('Web link')}
          <Input type="url" value={linkUrl} onChange={(event) => setLinkUrl(event.target.value)} placeholder="https://" maxLength={500} />
        </label>
        {error && <Alert severity="error">{error}</Alert>}
        <Stack direction="row" spacing={1}>
          <Button type="submit" disabled={saving || !name.trim()}>{helper ? tr('Save') : tr('Add helper')}</Button>
          <Button variant="secondary" onClick={onCancel}>{tr('Cancel')}</Button>
        </Stack>
      </Stack>
    </form>
  );
}
