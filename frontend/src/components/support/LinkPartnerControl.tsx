import { useEffect, useState } from 'react';
import FormControl from '@mui/material/FormControl';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import { linkHelperToPartner } from '../../api/helperApi';
import { listPartners } from '../../api/partnerApi';
import { useToast } from '../../context/ToastContext';
import { tr } from '../../i18n/translate';
import type { Helper, Partner } from '../../types/vision';
import { Button } from '../common/Button';

const NEW = 'new';

/**
 * V48 (FR-48-08, AC-48-14): an unlinked person or organization helper is
 * linked to a partner (chosen, or made from it), so Write a message is offered
 * and the person has one name.
 */
export function LinkPartnerControl({ token, helper, onLinked }: Readonly<{ token: string; helper: Helper; onLinked: () => void }>) {
  const { showToast } = useToast();
  const [opened, setOpened] = useState(false);
  const [partners, setPartners] = useState<Partner[]>([]);
  const [choice, setChoice] = useState(NEW);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (opened) {
      listPartners(token, 0, 500).then((page) => setPartners(page.content.filter((partner) => !partner.archived))).catch(() => setPartners([]));
    }
  }, [opened, token]);

  async function link() {
    setBusy(true);
    try {
      const linked = await linkHelperToPartner(token, helper.id, choice === NEW ? undefined : Number(choice));
      showToast(tr('{name} is now linked to a partner.', { name: linked.name }));
      onLinked();
    } catch (error) {
      showToast(error instanceof Error ? error.message : tr('Could not link this helper.'), { kind: 'error' });
    } finally {
      setBusy(false);
    }
  }

  if (!opened) {
    return <Button variant="secondary" onClick={() => setOpened(true)}>{tr('Link to a partner')}</Button>;
  }
  return (
    <div className="link-partner" role="group" aria-label={tr('Link to a partner')}>
      <FormControl size="small">
        <Select SelectDisplayProps={{ 'aria-label': tr('Partner') }} value={choice} onChange={(event) => setChoice(event.target.value)}>
          <MenuItem value={NEW}>{tr('Make a partner from {name}', { name: helper.name })}</MenuItem>
          {partners.map((partner) => <MenuItem key={partner.id} value={String(partner.id)}>{partner.name}</MenuItem>)}
        </Select>
      </FormControl>
      <Button disabled={busy} onClick={() => void link()}>{tr('Link')}</Button>
      <Button variant="text" onClick={() => setOpened(false)}>{tr('Cancel')}</Button>
    </div>
  );
}
