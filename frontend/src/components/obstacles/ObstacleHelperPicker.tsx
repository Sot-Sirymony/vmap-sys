import { useGo } from '../in-place/useGo';
import { useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Checkbox from '@mui/material/Checkbox';
import Chip from '@mui/material/Chip';
import FormControl from '@mui/material/FormControl';
import FormControlLabel from '@mui/material/FormControlLabel';
import IconButton from '@mui/material/IconButton';
import ListSubheader from '@mui/material/ListSubheader';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { X } from 'lucide-react';
import { listCommunicationMessages } from '../../api/communicationApi';
import { createHelper } from '../../api/helperApi';
import { tr } from '../../i18n/translate';
import type { CommunicationMessage, Helper, HelperKind, HelpStatus, Obstacle, ObstacleHelperLink, ObstacleType, Partner, Severity } from '../../types/vision';
import {
  DEFAULT_KIND, HELPER_KINDS, HELPER_KIND_LABELS, HELP_STATUSES, HELP_STATUS_LABELS, helperCategoryFor, kindCanBePartner,
} from '../../utils/helperCategories';
import { communicationStatusLabels } from '../../utils/enumLabels';
import { Button } from '../common/Button';
import { HelperActionDialog, HelperActionSummary, actionIsOpen } from './HelperAction';
import { ICON_SIZE } from '../../design/sizes';
import { useSaveNumber } from '../../hooks/useSaveNumber';
import { failureText } from '../../utils/formErrors';

/** BR-38-1: the most helpers one obstacle can have. */
export const MAX_HELPERS = 10;

type Props = {
  token: string;
  obstacleType: ObstacleType;
  /** The helpers chosen for this obstacle, in order. */
  value: ObstacleHelperLink[];
  onChange: (next: ObstacleHelperLink[]) => void;
  /** The user's active helpers to choose from. */
  helpers: Helper[];
  /** A helper made here, so the page's list knows it too. */
  onHelperCreated: (helper: Helper) => void;
  /** For "Write a message": the obstacle as typed. */
  title: string;
  description: string;
  solution: string;
  /**
   * V38.9: the saved obstacle, so a saved helper can get a task or step. With
   * none (a new obstacle), the buttons wait until it is saved.
   */
  savedObstacle?: Obstacle | null;
  defaultOwner?: string;
  severity?: Severity | null;
  /** V38.9: the obstacle after an action was added, so the page can show it. */
  onActionCreated?: (obstacle: Obstacle) => void;
  /** V38.12: the user's partners, so a new person or organization helper can stand for one. */
  partners?: Partner[];
};

/** A helper chosen from the list, as the obstacle shows it. */
export function linkFor(helper: Pick<Helper, 'id' | 'code' | 'name' | 'kind' | 'category' | 'partnerId' | 'archived'>,
  helpStatus: HelpStatus = 'TO_ASK'): ObstacleHelperLink {
  return {
    helperId: helper.id, code: helper.code, name: helper.name, kind: helper.kind, category: helper.category,
    partnerId: helper.partnerId ?? null, helpStatus, note: null, archived: helper.archived,
  };
}

/**
 * V38 (D-38-3, D-38-4): the obstacle's helpers. Helpers of the obstacle's own
 * category are listed first; any other helper may still be chosen. Each has
 * its own help status and note. A new helper can be added without leaving the
 * form, its category set to the obstacle's type. Nothing is saved until the
 * obstacle is saved, except a new helper, which is created right away.
 */
export function ObstacleHelperPicker({
  token, obstacleType, value, onChange, helpers, onHelperCreated, title, description, solution,
  savedObstacle = null, defaultOwner = '', severity = null, onActionCreated, partners = [],
}: Readonly<Props>) {
  const go = useGo();
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [newKind, setNewKind] = useState<HelperKind>(DEFAULT_KIND[obstacleType]);
  // V38.12: a new person or organization can stand for a partner, chosen or added in the same step.
  const [newPartnerId, setNewPartnerId] = useState('');
  const [newAlsoPartner, setNewAlsoPartner] = useState(true);
  const [messages, setMessages] = useState<CommunicationMessage[]>([]);
  const [error, setError] = useState('');
  // V80 (FR-80-02): said when a new person helper was linked to a partner the user already had.
  const [linkedNote, setLinkedNote] = useState('');
  const [acting, setActing] = useState<{ link: ObstacleHelperLink; kind: 'TASK' | 'STEP' } | null>(null);
  // V38.9: only a helper already saved on the obstacle can get an action.
  const savedIds = new Set((savedObstacle?.helpers ?? []).map((link) => link.helperId));
  const closed = savedObstacle?.status === 'RESOLVED' || savedObstacle?.status === 'ACCEPTED';
  const savedObstacleId = savedObstacle?.id ?? null;

  // V38.12: the messages written for this obstacle, so each helper shows its latest one.
  useEffect(() => {
    if (!savedObstacleId) {
      setMessages([]);
      return;
    }
    listCommunicationMessages(token, 0, 100, false, 'id,desc', undefined, { obstacleId: savedObstacleId })
      .then((page) => setMessages(page.content))
      .catch(() => setMessages([]));
  }, [token, savedObstacleId]);

  function latestMessage(helperId: number): CommunicationMessage | undefined {
    return messages.filter((message) => message.relatedHelperId === helperId).sort((a, b) => b.id - a.id)[0];
  }
  const category = helperCategoryFor(obstacleType);
  const chosen = new Set(value.map((link) => link.helperId));
  const available = helpers.filter((helper) => !helper.archived && !chosen.has(helper.id));
  const suggested = available.filter((helper) => helper.category === obstacleType);
  const others = available.filter((helper) => helper.category !== obstacleType);
  const full = value.length >= MAX_HELPERS;

  function add(helperId: string) {
    const helper = helpers.find((item) => String(item.id) === helperId);
    if (helper && !full) {
      onChange([...value, linkFor(helper)]);
    }
  }

  function update(helperId: number, change: Partial<ObstacleHelperLink>) {
    onChange(value.map((link) => (link.helperId === helperId ? { ...link, ...change } : link)));
  }

  const saveNumber = useSaveNumber();

  function openNew() {
    saveNumber.renew();
    setNewName('');
    setNewKind(DEFAULT_KIND[obstacleType]);
    setNewPartnerId('');
    setNewAlsoPartner(true);
    setError('');
    setAdding(true);
  }

  async function saveNew() {
    if (!newName.trim()) {
      return;
    }
    setError('');
    try {
      const person = kindCanBePartner(newKind);
      const created = await createHelper(token, {
        category: obstacleType, kind: newKind, name: newName.trim(),
        partnerId: person && newPartnerId ? Number(newPartnerId) : null,
        alsoAddAsPartner: person && !newPartnerId && newAlsoPartner,
      }, saveNumber.of());
      onHelperCreated(created);
      setLinkedNote(created.partnerMatched ? tr('Linked to your partner {name}.', { name: created.partnerName ?? created.name }) : '');
      onChange([...value, linkFor(created)]);
      setAdding(false);
    } catch (saveError) {
      setError(failureText(saveError, tr('Unable to save the helper.')));
    }
  }

  /** V38.9: the new action and the status it set, kept in the form without losing unsaved edits. */
  function actionCreated(obstacle: Obstacle, helperId: number) {
    const saved = obstacle.helpers?.find((link) => link.helperId === helperId);
    if (saved) {
      update(helperId, { action: saved.action ?? null, helpStatus: saved.helpStatus });
    }
    setActing(null);
    onActionCreated?.(obstacle);
  }

  function writeMessage(link: ObstacleHelperLink) {
    // D-38-2: messages still go to the partner the helper stands for.
    const params = new URLSearchParams({
      create: 'message',
      partnerId: String(link.partnerId),
      audience: link.name,
      purpose: tr('Help with: {title}', { title }),
      problem: description,
      request: solution,
    });
    // V38.12: the message remembers the obstacle and helper, and saving it comes back here.
    if (savedObstacle && savedIds.has(link.helperId)) {
      params.set('obstacleId', String(savedObstacle.id));
      params.set('helperId', String(link.helperId));
    }
    go(`/communication?${params.toString()}`);
  }

  return (
    <Box className="field-full" component="section" aria-label={tr('Helpers')}>
      <Typography variant="subtitle2" component="h3">
        {tr('Helpers')} <Typography component="span" variant="caption" color="text.secondary">
          {tr('{count} of {max}', { count: value.length, max: MAX_HELPERS })}
        </Typography>
      </Typography>
      <Typography variant="caption" color="text.secondary" component="p">
        {tr('Who could help: {partner}', { partner: category.label })}
      </Typography>

      {value.length > 0 && (
        <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0, display: 'grid', gap: 1, mt: 1 }}>
          {value.map((link) => (
            <Box component="li" key={link.helperId}
              sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap', border: 1, borderColor: 'divider', borderRadius: 'var(--style-radius-control)', p: 1 }}>
              <Box sx={{ flex: '1 1 12rem', minWidth: 0 }}>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  {link.name}{link.archived ? ` ${tr('(archived)')}` : ''}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {HELPER_KIND_LABELS[link.kind]}
                  {link.category !== obstacleType ? ` · ${helperCategoryFor(link.category).label}` : ''}
                </Typography>
              </Box>
              <FormControl size="small" sx={{ minWidth: '8rem' }}>
                <Select SelectDisplayProps={{ 'aria-label': tr('Help status for {name}', { name: link.name }) }} value={link.helpStatus}
                  onChange={(event) => update(link.helperId, { helpStatus: event.target.value as HelpStatus })}>
                  {HELP_STATUSES.map((status) => <MenuItem key={status} value={status}>{HELP_STATUS_LABELS[status]}</MenuItem>)}
                </Select>
              </FormControl>
              <TextField size="small" label={tr('Note')} value={link.note ?? ''} sx={{ flex: '1 1 10rem' }}
                onChange={(event) => update(link.helperId, { note: event.target.value })}
                slotProps={{ htmlInput: { maxLength: 500, style: { fontSize: 'var(--font-input)' } } }} />
              {link.partnerId && (
                <Button variant="secondary" onClick={() => writeMessage(link)}>{tr('Write a message')}</Button>
              )}
              {savedObstacle && savedIds.has(link.helperId) && !closed && !link.archived && !actionIsOpen(link.action) && (
                <>
                  <Button variant="secondary" onClick={() => setActing({ link, kind: 'TASK' })}>{tr('Add task')}</Button>
                  <Button variant="secondary" onClick={() => setActing({ link, kind: 'STEP' })}>{tr('Add step')}</Button>
                </>
              )}
              <IconButton aria-label={tr('Remove {name}', { name: link.name })} size="small"
                onClick={() => onChange(value.filter((item) => item.helperId !== link.helperId))}>
                <X size={ICON_SIZE.control} aria-hidden />
              </IconButton>
              {latestMessage(link.helperId) && (
                <Box sx={{ flexBasis: '100%' }}>
                  <span className="field-hint">
                    {tr('Message')}: {latestMessage(link.helperId)?.subject || tr('(No subject)')}
                    {' · '}{communicationStatusLabels[latestMessage(link.helperId)?.status ?? 'DRAFT']}
                  </span>
                </Box>
              )}
              {link.action && (
                <Box sx={{ flexBasis: '100%' }}><HelperActionSummary action={link.action} /></Box>
              )}
            </Box>
          ))}
        </Box>
      )}

      <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap', mt: 1 }}>
        <FormControl size="small" sx={{ minWidth: '14rem', flex: '1 1 14rem' }} disabled={full || available.length === 0}>
          <Select SelectDisplayProps={{ 'aria-label': tr('Add a helper') }} displayEmpty value=""
            onChange={(event) => add(String(event.target.value))}>
            <MenuItem value="" disabled>{available.length === 0 ? tr('No other helpers yet') : tr('Add a helper')}</MenuItem>
            {suggested.length > 0 && (
              <ListSubheader>{tr('Suggested for {type}', { type: category.label })}</ListSubheader>
            )}
            {suggested.map((helper) => (
              <MenuItem key={helper.id} value={String(helper.id)}>{helper.name} · {HELPER_KIND_LABELS[helper.kind]}</MenuItem>
            ))}
            {others.length > 0 && <ListSubheader>{tr('Other helpers')}</ListSubheader>}
            {others.map((helper) => (
              <MenuItem key={helper.id} value={String(helper.id)}>
                {helper.name} · {helperCategoryFor(helper.category).label}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        {!adding && <Button variant="secondary" disabled={full} onClick={openNew}>{tr('Add a new helper')}</Button>}
      </Box>
      {full && <Typography variant="caption" color="text.secondary">{tr('An obstacle can have at most 10 helpers.')}</Typography>}

      {adding && (
        <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-start', flexWrap: 'wrap', mt: 1 }} role="group" aria-label={tr('New helper')}>
          <TextField size="small" label={tr('Helper name')} value={newName} required sx={{ flex: '1 1 12rem' }}
            onChange={(event) => setNewName(event.target.value)} slotProps={{ htmlInput: { maxLength: 220, style: { fontSize: 'var(--font-input)' } } }}
            helperText={tr('Category: {category}', { category: category.label })} />
          <FormControl size="small" sx={{ minWidth: '9rem' }}>
            <Select SelectDisplayProps={{ 'aria-label': tr('Kind') }} value={newKind} onChange={(event) => setNewKind(event.target.value as HelperKind)}>
              {HELPER_KINDS.map((kind) => <MenuItem key={kind} value={kind}>{HELPER_KIND_LABELS[kind]}</MenuItem>)}
            </Select>
          </FormControl>
          {kindCanBePartner(newKind) && (
            <FormControl size="small" sx={{ minWidth: '11rem' }}>
              <Select SelectDisplayProps={{ 'aria-label': tr('Partner') }} displayEmpty value={newPartnerId}
                onChange={(event) => setNewPartnerId(event.target.value)}>
                <MenuItem value="">{tr('No partner yet')}</MenuItem>
                {partners.filter((partner) => !partner.archived).map((partner) => (
                  <MenuItem key={partner.id} value={String(partner.id)}>{partner.name}</MenuItem>
                ))}
              </Select>
            </FormControl>
          )}
          {kindCanBePartner(newKind) && !newPartnerId && (
            <FormControlLabel control={<Checkbox checked={newAlsoPartner} onChange={(event) => setNewAlsoPartner(event.target.checked)} />}
              label={tr('Also add as a partner')} />
          )}
          <Button disabled={!newName.trim()} onClick={() => void saveNew()}>{tr('Save helper')}</Button>
          <Button variant="secondary" onClick={() => setAdding(false)}>{tr('Cancel')}</Button>
        </Box>
      )}
      {error && <Alert severity="error" sx={{ mt: 1 }}>{error}</Alert>}
      {linkedNote && <Alert severity="info" sx={{ mt: 1 }} role="status">{linkedNote}</Alert>}
      {!savedObstacle && value.length > 0 && (
        <Typography variant="caption" color="text.secondary" component="p">
          {tr('Save the obstacle to add a task or step for a helper.')}
        </Typography>
      )}
      {acting && savedObstacle && (
        <HelperActionDialog token={token} obstacleId={savedObstacle.id} obstacleSeverity={severity}
          helper={{ helperId: acting.link.helperId, name: acting.link.name, kind: acting.link.kind }} kind={acting.kind}
          defaultOwner={defaultOwner} partnerLinked={Boolean(acting.link.partnerId)} onClose={() => setActing(null)}
          onCreated={(obstacle) => actionCreated(obstacle, acting.link.helperId)} />
      )}
      {value.some((link) => link.partnerId) && (
        <Typography variant="caption" color="text.secondary" component="p">
          {tr('Save the obstacle first if you changed it, then write the message.')}
        </Typography>
      )}
    </Box>
  );
}
