import { useContext, useEffect, useState } from 'react';
import Box from '@mui/material/Box';
import MuiButton from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import Typography from '@mui/material/Typography';
import { tr } from '../../i18n/translate';
import type { PlanDraftContent } from '../../types/vision';
import { Button } from '../common/Button';
import {
  type DraftUpdate, addHelpersAndRisks, allGaps, emptyHelper, openOldDraft, removeHelper, removeRisk, updateHelper, updateRisk,
} from './draftModel';
import { FocusContext } from './focus';
import { HelperCard, UnplacedRisk, helperTargets, riskTargets, targetValue } from './HelpersStage';
import { Disclosure } from './parts';
import { gapLine } from './StepNeeds';

/**
 * V76 (FR-76-10): every gap of the dream in one folded list, each a button
 * that opens its step and gap. More holds helpers for the whole dream or a
 * goal (FR-76-13). A risk from an older draft that has no step yet waits here
 * for one (FR-76-14).
 */
export function GapsSummary({ content, onChange, onOpenGap }: Readonly<{
  content: PlanDraftContent;
  onChange: (update: DraftUpdate) => void;
  onOpenGap: (goalKey: string, gapKey: string, taskKey?: string) => void;
}>) {
  const [open, setOpen] = useState(false);
  const [more, setMore] = useState(false);
  const [noHelper, setNoHelper] = useState(false);
  const request = useContext(FocusContext);
  const helpers = content.helpers ?? [];
  const risks = content.risks ?? [];
  const wanted = request?.target.itemKey;
  const seq = request?.seq;
  useEffect(() => {
    // Show me on a helper or a risk kept here opens the list it is in.
    if (risks.some((risk) => risk.key === wanted)) {
      setOpen(true);
    } else if (helpers.some((helper) => helper.key === wanted)) {
      setOpen(true);
      setMore(true);
    }
    // Only a new request opens it; editing must not.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seq]);
  const gaps = allGaps(content);
  const without = gaps.filter(({ gap }) => (gap.helpers ?? []).length === 0);
  const shown = noHelper ? without : gaps;
  const targets = helperTargets(content);
  const stepTargets = riskTargets(content);
  return (
    <Disclosure label={tr('Gaps and help for this dream ({count})', { count: gaps.length + risks.length })} id="pb-dream-gaps"
      open={open} onToggle={setOpen}>
      {risks.map((risk) => (
        <UnplacedRisk key={risk.key} risk={risk} targets={stepTargets} linkValue={targetValue(stepTargets, risk.linkKey)}
          onChange={(patch) => onChange((current) => openOldDraft(updateRisk(current, risk.key, patch)))}
          onRemove={() => onChange((current) => removeRisk(current, risk.key))} />
      ))}
      {gaps.length === 0 && risks.length === 0 && (
        <Typography variant="body2" color="text.secondary">
          {tr('No gaps yet. Answer the question at the end of each step to add one.')}
        </Typography>
      )}
      {gaps.length > 0 && (
        <>
          <FormControlLabel control={<Checkbox size="small" checked={noHelper} onChange={(event) => setNoHelper(event.target.checked)} />}
            label={tr('No helper yet ({count})', { count: without.length })} />
          {shown.length === 0 && <Typography variant="body2" color="text.secondary">{tr('Every gap has a helper.')}</Typography>}
          <Box component="ul" aria-label={tr('Gaps')} sx={{ m: 0, p: 0, listStyle: 'none' }}>
            {shown.map(({ goal, step, gap, task }) => (
              <Box component="li" key={gap.key} sx={{ borderBottom: 1, borderColor: 'divider' }}>
                <MuiButton fullWidth color="inherit" onClick={() => onOpenGap(goal.key, gap.key, task?.key)}
                  sx={{ display: 'grid', justifyContent: 'start', justifyItems: 'start', textAlign: 'left', px: 0.5, overflowWrap: 'anywhere' }}>
                  <Typography component="span" variant="body2" sx={{ fontWeight: 600 }}>{task?.title || step.title || tr('Untitled step')}</Typography>
                  <Typography component="span" variant="body2">{[gapLine(gap), gap.note].filter(Boolean).join(' · ')}</Typography>
                  {(gap.helpers ?? []).length > 0 && (
                    <Typography component="span" variant="body2" color="text.secondary">
                      {(gap.helpers ?? []).map((helper) => helper.name || helper.role).join(', ')}
                    </Typography>
                  )}
                </MuiButton>
              </Box>
            ))}
          </Box>
        </>
      )}
      <Disclosure label={helpers.length > 0 ? tr('More: helpers for the whole dream ({count})', { count: helpers.length })
        : tr('More: helpers for the whole dream')} open={more} onToggle={setMore}>
        {helpers.map((helper) => (
          <HelperCard key={helper.key} helper={helper} targets={targets} linkValue={targetValue(targets, helper.linkKey)}
            onChange={(patch) => onChange((current) => updateHelper(current, helper.key, patch))}
            onRemove={() => onChange((current) => removeHelper(current, helper.key))} />
        ))}
        {helpers.length < 10 && (
          <Box>
            <Button variant="secondary" onClick={() => onChange((current) => addHelpersAndRisks(current, [emptyHelper()], []))}>
              {tr('Add a helper')}
            </Button>
          </Box>
        )}
      </Disclosure>
    </Disclosure>
  );
}
