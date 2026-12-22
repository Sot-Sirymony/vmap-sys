import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { tr } from '../../i18n/translate';
import type { DraftHelper, DraftRisk, PlanDraftContent } from '../../types/vision';
import { planItems } from './draftModel';
import { ItemCard, twoColumns } from './parts';
import { fieldId } from './problems';

/**
 * The cards for helpers of the whole dream or a goal, and for a risk from an
 * older draft that has no step yet. V76 (FR-76-10, FR-76-11): gaps and their
 * helpers now sit on the steps (StepNeeds) and in the summary (GapsSummary).
 */

const SUPPORT_TYPES = ['MENTOR', 'EXPERT', 'ADVISOR', 'COLLEAGUE', 'FINANCIAL', 'TECHNICAL', 'EMOTIONAL', 'OTHER'];
const label = (value: string) => tr(value.charAt(0) + value.slice(1).toLowerCase());

export type Target = { key: string; label: string };

/** Where a helper can point: the whole dream, a goal or a step. */
export function helperTargets(content: PlanDraftContent): Target[] {
  return [{ key: '', label: tr('The whole dream') }, ...planItems(content).map((item) => ({
    key: item.key, label: item.kind === 'GOAL' ? item.title : `— ${item.title}`,
  }))];
}

/** V17 BL-FR-37: a risk sits on a step, or on a new step made for it under a goal; never on the whole dream. */
export function riskTargets(content: PlanDraftContent): Target[] {
  return [
    { key: '', label: tr('Choose its step') },
    ...planItems(content).map((item) => (item.kind === 'GOAL'
      ? { key: `${NEW_STEP_FOR_RISK}${item.key}`, label: tr('A new step for this risk, in: {goal}', { goal: item.title }) }
      : { key: item.key, label: `— ${item.title}` })),
  ];
}

/** The select's value: the key when it is one of the choices, otherwise none. */
export function targetValue(targets: Target[], key?: string | null) {
  return key && targets.some((target) => target.key === key) ? key : '';
}

/** V17 BL-FR-37: the server reads "newstep:{goalKey}" as "make a new step for this risk under that goal". */
export const NEW_STEP_FOR_RISK = 'newstep:';

function TargetSelect({ targets, value, onChange, id }: { targets: Target[]; value: string; onChange: (key: string | null) => void; id?: string }) {
  return (
    <TextField select size="small" label={tr('For')} value={value} id={id} onChange={(event) => onChange(event.target.value || null)}>
      {targets.map((target) => <MenuItem key={target.key || 'dream'} value={target.key}>{target.label}</MenuItem>)}
    </TextField>
  );
}

/** PB-FR-23: link a matching partner, or add a new contact to reach. */
export function HelperCard({ helper, targets, linkValue, onChange, onRemove }: {
  helper: DraftHelper;
  targets: Target[];
  linkValue: string;
  onChange: (patch: Partial<DraftHelper>) => void;
  onRemove: () => void;
}) {
  const matches = helper.matches ?? [];
  const choice = helper.partnerId != null ? String(helper.partnerId) : 'new';
  const options = [
    ...matches.map((match) => ({ value: String(match.partnerId), label: tr('Link {name}', { name: `${match.name}${match.role ? ` (${match.role})` : ''}` }) })),
    ...(helper.partnerId != null && !matches.some((match) => match.partnerId === helper.partnerId)
      ? [{ value: String(helper.partnerId), label: tr('Link {name}', { name: helper.partnerName ?? tr('your partner') }) }]
      : []),
    { value: 'new', label: tr('Add as a new contact to reach') },
  ];
  return (
    <ItemCard title={helper.role} fromAi={helper.requestId != null} edited={helper.edited} onRemove={onRemove}>
      <Box sx={twoColumns}>
        <TextField size="small" label={tr('Role')} value={helper.role} id={fieldId(helper.key, 'role')} onChange={(event) => onChange({ role: event.target.value })} />
        <TextField select size="small" label={tr('Kind of support')} value={helper.supportType}
          onChange={(event) => onChange({ supportType: event.target.value })}>
          {SUPPORT_TYPES.map((type) => <MenuItem key={type} value={type}>{label(type)}</MenuItem>)}
        </TextField>
        <TargetSelect targets={targets} value={linkValue} onChange={(key) => onChange({ linkKey: key })} />
        <TextField select size="small" label={tr('Who')} value={choice} onChange={(event) => {
          const value = event.target.value;
          const match = matches.find((item) => String(item.partnerId) === value);
          onChange(value === 'new'
            ? { partnerId: null, partnerName: null }
            : { partnerId: Number(value), partnerName: match?.name ?? helper.partnerName ?? null });
        }}>
          {options.map((option) => <MenuItem key={option.value} value={option.value}>{option.label}</MenuItem>)}
        </TextField>
      </Box>
      {choice === 'new' && (
        <TextField size="small" label={tr('Name, or how you will find them')} value={helper.name ?? ''}
          onChange={(event) => onChange({ name: event.target.value })} />
      )}
    </ItemCard>
  );
}

/** V76 (FR-76-14): a risk of an older draft waits for its step; choosing one makes it a gap there. */
export function UnplacedRisk({ risk, targets, linkValue, onChange, onRemove }: {
  risk: DraftRisk;
  targets: Target[];
  linkValue: string;
  onChange: (patch: Partial<DraftRisk>) => void;
  onRemove: () => void;
}) {
  return (
    <ItemCard title={risk.title} fromAi={risk.requestId != null} edited={risk.edited} onRemove={onRemove}>
      {risk.fromFears && <Chip size="small" variant="outlined" label={tr('From your fear journal')} sx={{ justifySelf: 'start' }} />}
      <Box sx={twoColumns}>
        <TextField size="small" label={tr('What exactly?')} value={risk.title} required id={fieldId(risk.key, 'title')}
          onChange={(event) => onChange({ title: event.target.value })} />
        <TextField select size="small" label={tr('Step')} value={linkValue} id={fieldId(risk.key, 'link')}
          slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }}
          onChange={(event) => onChange({ linkKey: event.target.value || null })}>
          {targets.map((target) => <MenuItem key={target.key || 'none'} value={target.key}>{target.label}</MenuItem>)}
        </TextField>
      </Box>
      <Typography variant="caption" color="text.secondary">{tr('Choose the step this gap is on, or a new step for it.')}</Typography>
    </ItemCard>
  );
}
