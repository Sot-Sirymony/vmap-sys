import type { ReactNode } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardHeader from '@mui/material/CardHeader';
import FormControlLabel from '@mui/material/FormControlLabel';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import Switch from '@mui/material/Switch';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { tr } from '../../i18n/translate';
import type { AiSettings } from '../../types/vision';
import { Button } from '../common/Button';
import { SaveKind } from '../common/SaveKind';
import type { AiSettingsDraft } from './aiSettingsDraft';
import { API_KEY_FIELD } from './ApiKeyCard';
import { PageSwitchesField } from './page-assistant/PageSwitchesField';

type GroupProps = Readonly<{ settings: AiSettings; draft: AiSettingsDraft; onEdit: (change: Partial<AiSettingsDraft>) => void }>;

const money = (value: number) => Number(value).toFixed(2);

/** V119 (FR-119-12): a group of settings that waits for the bar at the bottom of the page. */
function Group({ title, subheader, children }: Readonly<{ title: string; subheader?: string; children: ReactNode }>) {
  return (
    <Card component="section" aria-label={title}>
      <CardHeader title={title} subheader={subheader} />
      <CardContent>
        <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 2, maxWidth: 480 }}>
          <SaveKind />
          {children}
        </Box>
      </CardContent>
    </Card>
  );
}

/** V119 (FR-119-20): whether AI works now, why not, and what it cost this month, in one line. */
export function aiStateText(settings: AiSettings): string {
  if (settings.keySource === 'NONE') return tr('AI is off. Add a key first.');
  if (!settings.enabled) return tr('AI is off. A key is saved.');
  return tr('AI is on. ${spent} of ${budget} used this month.', {
    spent: money(settings.spendThisMonthUsd), budget: money(settings.monthlyBudgetUsd),
  });
}

/** FR-119-20, FR-119-22: the state and the main switch, first on the page. */
export function AiStateGroup({ settings, draft, onEdit }: GroupProps) {
  const noKey = settings.keySource === 'NONE';
  const budget = Number(settings.monthlyBudgetUsd);
  return (
    <Group title={tr('AI features')} subheader={tr('AI stays off for everyone until you turn it on here.')}>
      <Typography sx={{ fontWeight: 700 }}>{aiStateText(settings)}</Typography>
      {budget > 0 && Number(settings.spendThisMonthUsd) >= budget * 0.8 && (
        <Alert severity="warning">{tr('AI spend has passed 80% of this month\'s budget.')}</Alert>
      )}
      <FormControlLabel
        control={<Switch checked={!noKey && draft.enabled} disabled={noKey} onChange={(event) => onEdit({ enabled: event.target.checked })} />}
        label={tr('Turn on AI features')}
      />
      {noKey && (
        <Box>
          <Typography variant="body2" color="text.secondary">{tr('AI needs a Claude API key before it can be turned on.')}</Typography>
          <Button variant="text" onClick={() => document.getElementById(API_KEY_FIELD)?.focus()}>{tr('Go to the key')}</Button>
        </Box>
      )}
    </Group>
  );
}

export function BudgetGroups({ settings, draft, onEdit }: GroupProps) {
  return (
    <>
      <Group title={tr('Budget and limits')}>
        <TextField
          size="small"
          type="number"
          label={tr('Monthly budget (US dollars)')}
          helperText={tr('AI pauses for everyone when this is reached.')}
          value={draft.budget}
          onChange={(event) => onEdit({ budget: event.target.value })}
          slotProps={{ htmlInput: { min: 0, max: 1000, step: '0.01' } }}
        />
        <Typography variant="body2">
          {tr('Spent this month: ${spent} of ${budget} ({count} requests)', {
            spent: Number(settings.spendThisMonthUsd).toFixed(2),
            budget: Number(settings.monthlyBudgetUsd).toFixed(2),
            count: settings.requestsThisMonth,
          })}
        </Typography>
        <TextField
          size="small"
          type="number"
          label={tr('AI requests per person per day')}
          helperText={tr('Chat messages, goal and step suggestions and plan reviews all count. Keeps one person from using the whole budget.')}
          value={draft.dailyLimit}
          onChange={(event) => onEdit({ dailyLimit: event.target.value })}
          slotProps={{ htmlInput: { min: 1, max: 500 } }}
        />
        <TextField
          size="small"
          type="number"
          label={tr('AI requests per Build my plan session')}
          helperText={tr('One draft plan for a dream. When it runs out, people keep building with the questions, or add their plan to start a new session.')}
          value={draft.sessionLimit}
          onChange={(event) => onEdit({ sessionLimit: event.target.value })}
          slotProps={{ htmlInput: { min: 1, max: 100 } }}
        />
      </Group>
      <Group title={tr('Help in a crisis')}>
        <TextField
          multiline
          minRows={3}
          size="small"
          label={tr('Help lines shown in a crisis')}
          helperText={tr('Shown to anyone whose message suggests they may be in crisis. Your safeguarding lead should check these numbers.')}
          value={draft.helpLines}
          onChange={(event) => onEdit({ helpLines: event.target.value })}
          slotProps={{ htmlInput: { maxLength: 2000 } }}
        />
      </Group>
      <Group title={tr('Models')}>
        <label>
          {tr('Model')}
          <Select fullWidth size="small" value={draft.model} onChange={(event) => onEdit({ model: event.target.value })} SelectDisplayProps={{ 'aria-label': tr('Model') }}>
            {settings.models.map((option) => <MenuItem key={option.id} value={option.id}>{option.label}</MenuItem>)}
          </Select>
        </label>
        <label>
          {tr('Model for plan building')}
          <Select fullWidth size="small" displayEmpty value={draft.planModel} onChange={(event) => onEdit({ planModel: event.target.value })}
            SelectDisplayProps={{ 'aria-label': tr('Model for plan building') }}>
            <MenuItem value="">{tr('Same as above')}</MenuItem>
            {settings.models.map((option) => <MenuItem key={option.id} value={option.id}>{option.label}</MenuItem>)}
          </Select>
          <Typography variant="caption" color="text.secondary">
            {tr('Used for goal, step and task suggestions, helpers and risks, and plan checks. A stronger model builds better plans; a cheaper one stretches the budget.')}
          </Typography>
        </label>
        <label>
          {tr('Model for Streamline suggestions')}
          <Select fullWidth size="small" displayEmpty value={draft.streamlineModel} onChange={(event) => onEdit({ streamlineModel: event.target.value })}
            SelectDisplayProps={{ 'aria-label': tr('Model for Streamline suggestions') }}>
            <MenuItem value="">{tr('Same as plan building')}</MenuItem>
            {settings.models.map((option) => <MenuItem key={option.id} value={option.id}>{option.label}</MenuItem>)}
          </Select>
          <Typography variant="caption" color="text.secondary">
            {tr('Streamline suggestions and picks are short. A faster model such as Haiku answers sooner and costs less. Summary advice and chat keep the models above.')}
          </Typography>
        </label>
      </Group>
      <Group title={tr('Where AI helps')}>
        {/* V15 (AH-FR-57): the page assistant and helpers, page by page, for everyone. */}
        <PageSwitchesField legend={tr('Page assistant and helpers are on for')} pagesOff={draft.pagesOff} onChange={(pagesOff) => onEdit({ pagesOff })} />
        <FormControlLabel
          control={<Switch checked={draft.aiReminders} onChange={(event) => onEdit({ aiReminders: event.target.checked })} />}
          label={tr('Add an AI encouragement to reminder emails')}
        />
        <Typography variant="caption" color="text.secondary" sx={{ mt: -1.5 }}>
          {tr('Quotes each person\'s own "why it matters". Only for people who gave AI consent. Each email is one AI request, about $0.005.')}
        </Typography>
      </Group>
    </>
  );
}

export function GuidelinesGroup({ draft, onEdit }: Omit<GroupProps, 'settings'>) {
  return (
    <Group title={tr('Guidelines and owner roles')}>
      <TextField
        multiline
        minRows={3}
        size="small"
        label={tr('Program coaching guidelines (optional)')}
        helperText={tr('Added to the built-in guidelines, for example your program\'s tone or local examples. The built-in safety rules always apply and cannot be turned off here. Try a few conversations after a change.')}
        value={draft.guidelines}
        onChange={(event) => onEdit({ guidelines: event.target.value })}
        slotProps={{ htmlInput: { maxLength: 4000 } }}
      />
      {/* V31 v2 (DC-FR-66): roles the AI may name as an owner, beyond the built-in list. */}
      <TextField
        multiline
        minRows={2}
        size="small"
        label={tr('Extra owner roles (optional)')}
        helperText={tr('Roles the AI may name as the owner of a step or task, one per line or separated by commas, for example Translator. Names of people are always removed.')}
        value={draft.ownerRoles}
        onChange={(event) => onEdit({ ownerRoles: event.target.value })}
        slotProps={{ htmlInput: { maxLength: 2000 } }}
      />
    </Group>
  );
}
