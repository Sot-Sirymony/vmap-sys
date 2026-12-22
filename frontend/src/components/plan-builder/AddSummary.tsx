import { useId, useState } from 'react';
import MuiButton from '@mui/material/Button';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { tr } from '../../i18n/translate';
import type { AddPreview, ReviewRhythmChoice } from '../../types/vision';
import type { FixTarget } from './problems';
import { rhythmWords } from './rhythmWords';

const count = (names: string[], one: string, many: string) => (names.length === 1 ? tr(one) : tr(many, { count: names.length }));

/** One count that opens the names behind it. */
function Names({ label, names }: Readonly<{ label: string; names: string[] }>) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <Box component="li" sx={{ flexBasis: open ? '100%' : 'auto' }}>
      <MuiButton size="small" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}
        sx={{ textTransform: 'none', px: 0.5, minWidth: 0, textDecoration: 'underline', textUnderlineOffset: 3 }}>
        {label}
      </MuiButton>
      {open && (
        <Box component="ul" id={id} sx={{ m: 0, pl: 3 }}>
          {names.map((name, index) => (
            <Typography component="li" variant="body2" key={`${name}-${index}`} sx={{ overflowWrap: 'anywhere' }}>{name || tr('Untitled')}</Typography>
          ))}
        </Box>
      )}
    </Box>
  );
}

/** V76 (FR-76-43, FR-76-44): what Add plan will create, and what it changes in the saved plan, from the server. */
export function AddSummary({ preview, rhythm, onOpen }: Readonly<{
  preview: AddPreview;
  rhythm?: ReviewRhythmChoice | null;
  /** Opens the step a change is about, or When for the reviews. */
  onOpen: (target: FixTarget) => void;
}>) {
  const { creates, changes } = preview;
  const obstacles = count(creates.obstacles, '1 obstacle', '{count} obstacles');
  const lines: [string, string[]][] = [
    [count(creates.goals, '1 goal', '{count} goals'), creates.goals],
    [count(creates.steps, '1 step', '{count} steps'), creates.steps],
    [count(creates.tasks, '1 task', '{count} tasks'), creates.tasks],
    [obstacles, creates.obstacles],
    [count(creates.helpers, '1 helper on them', '{count} helpers on them'), creates.helpers],
    [count(creates.contacts, '1 new contact (To contact)', '{count} new contacts (To contact)'), creates.contacts],
    [count(creates.links, '1 link to someone already in Partners', '{count} links to people already in Partners'), creates.links],
  ];
  const shown = lines.filter(([, names]) => names.length > 0);
  return (
    <>
      <Box component="section" aria-labelledby="pb-creates">
        <Typography id="pb-creates" variant="subtitle1" component="h3" sx={{ fontWeight: 600 }}>{tr('What this will create')}</Typography>
        {shown.length === 0 && <Typography variant="body2">{tr('Nothing new to add yet.')}</Typography>}
        <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0, display: 'flex', flexWrap: 'wrap', columnGap: 1.5 }}>
          {shown.map(([label, names]) => <Names key={label} label={label} names={names} />)}
        </Box>
        <Typography variant="body2" color="text.secondary" sx={{ px: 0.5 }}>{rhythmWords(rhythm)}</Typography>
      </Box>
      {changes.length > 0 && (
        <Box component="section" aria-labelledby="pb-changes">
          <Typography id="pb-changes" variant="subtitle1" component="h3" sx={{ fontWeight: 600 }}>{tr('What this changes')}</Typography>
          <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
            {changes.map((change) => (
              <Box component="li" key={`${change.kind}:${change.itemKey ?? ''}`}>
                <MuiButton size="small" onClick={() => onOpen(change.kind === 'STEP_COMPLEX'
                  ? { stage: 'TASKS', itemKey: change.itemKey ?? undefined, field: 'title' } : { stage: 'WHEN' })}
                  sx={{ textTransform: 'none', px: 0.5, textAlign: 'left', textDecoration: 'underline', textUnderlineOffset: 3 }}>
                  {change.kind === 'STEP_COMPLEX' ? tr('Step "{step}" becomes complex', { step: change.title ?? '' })
                    : tr("The reviews you chose replace this dream's current ones")}
                </MuiButton>
              </Box>
            ))}
          </Box>
        </Box>
      )}
    </>
  );
}
