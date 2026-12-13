import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Checkbox from '@mui/material/Checkbox';
import Chip from '@mui/material/Chip';
import FormControlLabel from '@mui/material/FormControlLabel';
import Link from '@mui/material/Link';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { Link as RouterLink } from 'react-router';
import { suggestHelpersAndRisks } from '../../api/aiPlanApi';
import { tr } from '../../i18n/translate';
import type { DraftHelper, DraftRisk, Dream, PlanDraftContent, ResourceIdea } from '../../types/vision';
import { safeHttpUrl } from '../../utils/safeUrl';
import { Button } from '../common/Button';
import { Loading } from '../common/Loading';
import { SuggestionRating } from '../ai/SuggestionRating';
import {
  type DraftUpdate, addHelpersAndRisks, emptyHelper, emptyRisk, helperFromSuggestion, planItems, removeHelper, removeRisk,
  riskFromSuggestion, updateHelper, updateRisk,
} from './draftModel';
import { ItemCard, Prompts, twoColumns } from './parts';
import { fieldId } from './problems';
import { whoCouldHelp } from '../../utils/helperCategories';
import { useAiAction } from './useAiAction';

// CLAUDE.md: which kind of helper fits which gap. V38 (D-38-6): Knowledge and
// Time use the shared helper category labels; the others already matched.
const GAPS: [string, string][] = [
  ['Knowledge', whoCouldHelp('KNOWLEDGE')],
  ['Skill', 'Technical expert or trainer'],
  ['Time', whoCouldHelp('TIME')],
  ['Money', 'Financial partner or sponsor'],
  ['Motivation', 'Accountability partner'],
  ['Decision', 'Advisor'],
];

// PB-FR-25: the kind of helper that fits each kind of gap (CLAUDE.md), as the server suggests it.
const HELPER_FOR_GAP: Record<string, string> = {
  KNOWLEDGE: whoCouldHelp('KNOWLEDGE'),
  SKILL: 'Technical expert or trainer',
  TIME: whoCouldHelp('TIME'),
  MONEY: 'Financial partner or sponsor',
  MOTIVATION: 'Accountability partner',
  DECISION: 'Advisor',
  PARTNER: 'Advisor',
  SYSTEM: 'Technical expert or trainer',
};

const SUPPORT_TYPES = ['MENTOR', 'EXPERT', 'ADVISOR', 'COLLEAGUE', 'FINANCIAL', 'TECHNICAL', 'EMOTIONAL', 'OTHER'];
const OBSTACLE_TYPES = ['KNOWLEDGE', 'SKILL', 'TIME', 'MONEY', 'MOTIVATION', 'PARTNER', 'SYSTEM', 'DECISION', 'OTHER'];
const SEVERITIES = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
const label = (value: string) => tr(value.charAt(0) + value.slice(1).toLowerCase());

type Props = {
  dream: Dream;
  content: PlanDraftContent;
  onChange: (update: DraftUpdate) => void;
  token: string;
  language: string;
  aiReady: boolean;
};

/**
 * Stage 5: who can help and what could get in the way. With AI, the plan
 * builder names kinds of helpers, matched to the participant's own partners on
 * the server (PB-FR-23), likely obstacles with the kind of helper that fits each
 * (PB-FR-24, PB-FR-25), and resources, approved ones first (PB-FR-40). The fear
 * journal is used only when ticked for this request (PB-FR-26). Without AI,
 * helpers and risks can be written by hand with the same guide.
 */
export function HelpersStage({ dream, content, onChange, token, language, aiReady }: Props) {
  const ai = useAiAction();
  const [useFears, setUseFears] = useState(false);
  const [resources, setResources] = useState<ResourceIdea[]>([]);
  const helpers = content.helpers ?? [];
  const risks = content.risks ?? [];
  const items = planItems(content);
  const targets = helperTargets(content);
  const riskTargetList = riskTargets(content);
  // V53 (FR-53-12): helpers and risks tied to a step show under that step; the rest are edited here.
  const stepKeys = new Set(items.filter((item) => item.kind === 'STEP').map((item) => item.key));
  const onStep = (key?: string | null) => !!key && stepKeys.has(key);
  const titleOf = (key?: string | null) => items.find((item) => item.key === key)?.title ?? '';
  const here = { helpers: helpers.filter((helper) => !onStep(helper.linkKey)), risks: risks.filter((risk) => !onStep(risk.linkKey)) };
  const elsewhere = { helpers: helpers.filter((helper) => onStep(helper.linkKey)), risks: risks.filter((risk) => onStep(risk.linkKey)) };

  const suggest = () => ai.run('helpers', async () => {
    const answer = await suggestHelpersAndRisks(token, dream.id, language, {
      items, useFears, ask: { answers: content.clarifications ?? [] },
    });
    const newHelpers = answer.helpers.map((helper) => helperFromSuggestion(helper, answer.requestId));
    const newRisks = answer.risks.map((risk) => riskFromSuggestion(risk, newHelpers, answer.requestId));
    onChange((current) => addHelpersAndRisks(current, newHelpers, newRisks));
    setResources(answer.resources);
    return { requestId: answer.requestId };
  });

  return (
    <Stack spacing={2}>
      <Prompts questions={[
        'Who has already done something like this?',
        'Which step could be held up, and by what?',
        'What is missing: knowledge, skill, time, money, motivation or a decision?',
      ]} />
      {aiReady && (
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
          <Button disabled={ai.busy !== null || items.length === 0} onClick={() => void suggest()}>{tr('Suggest helpers and risks')}</Button>
          <FormControlLabel control={<Checkbox checked={useFears} onChange={(event) => setUseFears(event.target.checked)} />}
            label={tr('Also use my fear journal for this')} />
        </Box>
      )}
      {ai.busy && <Box><Loading /><Typography variant="caption" color="text.secondary">{tr('This can take up to 30 seconds.')}</Typography></Box>}
      {ai.error && <Alert severity="error">{ai.error}</Alert>}
      <SuggestionRating key={ai.requestId ?? 'none'} token={token} requestId={ai.requestId} />

      {(elsewhere.helpers.length > 0 || elsewhere.risks.length > 0) && (
        <Box>
          <Typography variant="body2" sx={{ fontWeight: 600 }}>{tr('On the steps')}</Typography>
          <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
            {elsewhere.helpers.map((helper) => (
              <Typography component="li" variant="body2" key={helper.key}>
                {tr('Helper')}: {helper.partnerName || helper.name || helper.role || tr('Untitled')} · {titleOf(helper.linkKey)}
              </Typography>
            ))}
            {elsewhere.risks.map((risk) => (
              <Typography component="li" variant="body2" key={risk.key}>
                {tr('Risk')}: {risk.title || tr('Untitled')} · {titleOf(risk.linkKey)}
              </Typography>
            ))}
          </Box>
          <Typography variant="caption" color="text.secondary">{tr('Change these under their step, in More details.')}</Typography>
        </Box>
      )}

      <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>{tr('Helpers for the dream or a goal')}</Typography>
      {here.helpers.length === 0 && <Typography variant="body2" color="text.secondary">{tr('No helpers yet.')}</Typography>}
      {here.helpers.map((helper) => (
        <HelperCard key={helper.key} helper={helper} targets={targets} linkValue={targetValue(targets, helper.linkKey)}
          onChange={(patch) => onChange((current) => updateHelper(current, helper.key, patch))}
          onRemove={() => onChange((current) => removeHelper(current, helper.key))} />
      ))}
      <Box>
        <Button variant="secondary" onClick={() => onChange((current) => addHelpersAndRisks(current, [emptyHelper()], []))}>
          {tr('Add a helper')}
        </Button>
      </Box>

      <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>{tr('Risks not on a step yet')}</Typography>
      {here.risks.length === 0 && <Typography variant="body2" color="text.secondary">{tr('No risks yet.')}</Typography>}
      {here.risks.map((risk) => (
        <RiskCard key={risk.key} risk={risk} helpers={helpers} targets={riskTargetList} linkValue={targetValue(riskTargetList, risk.linkKey)}
          onChange={(patch) => onChange((current) => updateRisk(current, risk.key, patch))}
          onRemove={() => onChange((current) => removeRisk(current, risk.key))} />
      ))}
      <Box>
        <Button variant="secondary" onClick={() => onChange((current) => addHelpersAndRisks(current, [], [emptyRisk()]))}>
          {tr('Add a risk')}
        </Button>
      </Box>

      {resources.length > 0 && (
        <Box sx={{ display: 'grid', gap: 0.5 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>{tr('Resources')}</Typography>
          {resources.map((resource, index) => {
            const url = resource.url ? safeHttpUrl(resource.url) : null;
            return (
              <Typography key={index} variant="body2">
                {url ? <Link href={url} target="_blank" rel="noopener noreferrer">{resource.name}</Link> : resource.name}
                {resource.why ? ` — ${resource.why}` : ''}{' '}
                {resource.checkBeforeUse && <Chip size="small" variant="outlined" label={tr('Check before use')} />}
              </Typography>
            );
          })}
        </Box>
      )}

      <Box sx={{ overflowX: 'auto' }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>{tr('If you are missing')}</TableCell>
              <TableCell>{tr('Look for')}</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {GAPS.map(([gap, helper]) => (
              <TableRow key={gap}>
                <TableCell>{tr(gap)}</TableCell>
                <TableCell>{tr(helper)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Box>
      <Typography variant="caption" color="text.secondary">
        {tr('New helpers are added to your')}{' '}
        <Link component={RouterLink} to="/partners">{tr('Partners page')}</Link>
        {' '}{tr('as "To contact", and risks to your')}{' '}
        <Link component={RouterLink} to="/obstacles">{tr('Obstacles page')}</Link>, {tr('when you add the plan.')}
      </Typography>
    </Stack>
  );
}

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
    { key: '', label: tr('Choose a step') },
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

/** PB-FR-24, PB-FR-25: an obstacle, the part of the plan it threatens, and who could help. */
export function RiskCard({ risk, helpers, targets, linkValue, onChange, onRemove }: {
  risk: DraftRisk;
  helpers: DraftHelper[];
  targets: Target[];
  linkValue: string;
  onChange: (patch: Partial<DraftRisk>) => void;
  onRemove: () => void;
}) {
  const helperValue = risk.helperKey && helpers.some((helper) => helper.key === risk.helperKey) ? risk.helperKey : '';
  return (
    <ItemCard title={risk.title} fromAi={risk.requestId != null} edited={risk.edited} onRemove={onRemove}>
      {risk.fromFears && <Chip size="small" color="secondary" variant="outlined" label={tr('From your fear journal')} sx={{ justifySelf: 'start' }} />}
      <TextField size="small" label={tr('Risk')} value={risk.title} required id={fieldId(risk.key, 'title')} onChange={(event) => onChange({ title: event.target.value })} />
      <Box sx={twoColumns}>
        <TextField select size="small" label={tr('Kind of gap')} value={risk.obstacleType}
          onChange={(event) => onChange({ obstacleType: event.target.value })}>
          {OBSTACLE_TYPES.map((type) => <MenuItem key={type} value={type}>{label(type)}</MenuItem>)}
        </TextField>
        <TextField select size="small" label={tr('Severity')} value={risk.severity} onChange={(event) => onChange({ severity: event.target.value })}>
          {SEVERITIES.map((severity) => <MenuItem key={severity} value={severity}>{label(severity)}</MenuItem>)}
        </TextField>
        <TargetSelect targets={targets} value={linkValue} id={fieldId(risk.key, 'link')} onChange={(key) => onChange({ linkKey: key })} />
        <TextField select size="small" label={tr('Who could help')} value={helperValue}
          onChange={(event) => onChange({ helperKey: event.target.value || null })}>
          <MenuItem value="">{tr('No one yet')}</MenuItem>
          {helpers.map((helper) => <MenuItem key={helper.key} value={helper.key}>{helper.partnerName ?? helper.role ?? tr('Helper')}</MenuItem>)}
        </TextField>
      </Box>
      {!linkValue && (
        // V17 BL-FR-37: the plan cannot be added until each risk names its step.
        <Typography variant="caption" color="warning.main">{tr('Choose the step this risk holds up, or a new step for it.')}</Typography>
      )}
      <TextField size="small" label={tr('First way to handle it')} value={risk.solution ?? ''} multiline
        onChange={(event) => onChange({ solution: event.target.value })} />
      {HELPER_FOR_GAP[risk.obstacleType] && (
        <Typography variant="caption" color="text.secondary">
          {tr('Who fits this kind of gap: {helper}', { helper: tr(HELPER_FOR_GAP[risk.obstacleType]) })}
        </Typography>
      )}
    </ItemCard>
  );
}
