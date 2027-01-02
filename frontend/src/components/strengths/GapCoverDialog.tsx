import { FormEvent, useState } from 'react';
import { offered } from '../../utils/visibility';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import FormControl from '@mui/material/FormControl';
import FormControlLabel from '@mui/material/FormControlLabel';
import MenuItem from '@mui/material/MenuItem';
import Radio from '@mui/material/Radio';
import RadioGroup from '@mui/material/RadioGroup';
import Select from '@mui/material/Select';
import Typography from '@mui/material/Typography';
import { FormError } from '../common/FormError';
import { Button } from '../common/Button';
import { Disclosure } from '../common/Disclosure';
import { Input } from '../common/Input';
import { Modal } from '../common/Modal';
import { Textarea } from '../common/Textarea';
import { useI18n } from '../../i18n/I18nContext';
import { tr } from '../../i18n/translate';
import type { GapCoverMethod, GapCoverRequest, GapHelperMatch, Goal, PartnerSupportType, SelfAssessmentItem } from '../../types/vision';
import { gapCoverMethodLabels, partnerSupportTypeLabels } from '../../utils/enumLabels';
import { addDays } from '../../utils/growthContent';
import { localDateIso } from '../../utils/localDate';

// V79 (FR-79-15): what each way creates, in everyday words, without course module names.
const METHOD_HINTS: Record<GapCoverMethod, string> = {
  PARTNER: tr('A person who has this. They are added to your Partners, ready to ask.'),
  DELEGATE: tr('Someone or something else does it for you. Noted on your list of work to hand off.'),
  RESOURCE: tr('Money, a tool, time or access you need. Noted on your list of resources to find.'),
  LEARN: tr('You build it yourself. A dated learning step is added to one of this dream\'s goals.'),
  ACCEPT: tr('It does not matter enough to act on. Nothing is added; write why.'),
};

/** V79 (FR-79-17): a learning step is due 30 days from today unless changed. */
const LEARN_DAYS = 30;

const METHODS: GapCoverMethod[] = ['PARTNER', 'DELEGATE', 'RESOURCE', 'LEARN', 'ACCEPT'];

type GapCoverDialogProps = {
  item: SelfAssessmentItem;
  goals: Goal[];
  /** V134 (FR-134-23): the person's own partners and helpers that fit this gap, best first. */
  matches?: GapHelperMatch[];
  learnInUse: number;
  learnLimit: number;
  saving: boolean;
  error: string;
  onSubmit: (request: GapCoverRequest) => void;
  onClose: () => void;
};

/**
 * FR-82: choose exactly one way to cover a gap that matters a lot. "Learn it
 * myself" is offered only while fewer than the limit are being learned
 * (BR-62), so the user covers most gaps another way instead of fixing them all.
 */
export function GapCoverDialog({ item, goals, matches = [], learnInUse, learnLimit, saving, error, onSubmit, onClose }: GapCoverDialogProps) {
  const { t } = useI18n();
  const learnFull = learnInUse >= learnLimit;
  const [method, setMethod] = useState<GapCoverMethod>('PARTNER');
  const [note, setNote] = useState('');
  const [partnerName, setPartnerName] = useState('');
  const [supportType, setSupportType] = useState<PartnerSupportType>('OTHER');
  // V79 (FR-79-17): the dream's first goal and a date 30 days ahead, both changeable.
  const [goalId, setGoalId] = useState<number | ''>(goals.length > 0 ? goals[0].id : '');
  const [targetDate, setTargetDate] = useState(() => addDays(localDateIso(), LEARN_DAYS));
  const [moreOpen, setMoreOpen] = useState(false);
  const [own, setOwn] = useState<GapHelperMatch | null>(null);

  const ready = (() => {
    if (own) return true;
    switch (method) {
      case 'PARTNER':
        return Boolean(partnerName.trim());
      case 'LEARN':
        return !learnFull && goalId !== '' && Boolean(targetDate);
      default:
        return Boolean(note.trim());
    }
  })();

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!ready) {
      return;
    }
    if (own) {
      const person = own.kind === 'PERSON' || own.kind === 'ORGANIZATION';
      onSubmit({ method: person ? 'PARTNER' : 'RESOURCE', partnerId: own.partnerId ?? undefined, helperId: own.helperId ?? undefined });
      return;
    }
    const trimmedNote = note.trim() || undefined;
    switch (method) {
      case 'PARTNER':
        onSubmit({ method, partnerName: partnerName.trim(), partnerSupportType: supportType, note: trimmedNote });
        break;
      case 'LEARN':
        onSubmit({ method, goalId: Number(goalId), targetDate, note: trimmedNote });
        break;
      default:
        onSubmit({ method, note: trimmedNote });
    }
  }

  const noteLabel: Record<GapCoverMethod, string> = {
    PARTNER: tr('What will they help with? (optional)'),
    DELEGATE: tr('Who or what will carry it?'),
    RESOURCE: tr('Who or what could supply it?'),
    LEARN: tr('How will you learn it? (optional)'),
    ACCEPT: tr('Why does it not matter enough?'),
  };

  return (
    <Modal title={t('How will you cover this gap?')} onClose={onClose}>
      <Box component="form" onSubmit={handleSubmit} sx={{ display: 'grid', gap: 1.5, pt: 1 }}>
        <Typography variant="body2" sx={{ fontWeight: 600 }}>{item.description}</Typography>
        <Typography variant="body2" color="text.secondary">
          {t('Choose one way. You do not have to fix every gap yourself.')}
        </Typography>
        {matches.length > 0 && (
          <RadioGroup value={own ? String(matches.indexOf(own)) : ''} onChange={(event) => setOwn(matches[Number(event.target.value)] ?? null)}
            aria-label={t('From your own partners and helpers')}>
            <Typography variant="subtitle2">{t('From your own partners and helpers')}</Typography>
            {matches.map((match, index) => (
              <FormControlLabel key={`${match.partnerId}-${match.helperId}`} value={String(index)} control={<Radio size="small" />} label={(
                <Box>
                  <Typography variant="body2">{match.name}</Typography>
                  <Typography variant="caption" color="text.secondary">
                    {match.matchedOn.length > 0 ? t('Fits because of: {words}', { words: match.matchedOn.join(', ') }) : t('Named in this gap')}
                  </Typography>
                </Box>
              )} />
            ))}
            <Typography variant="subtitle2" sx={{ mt: 1 }}>{t('Or another way')}</Typography>
          </RadioGroup>
        )}
        <RadioGroup value={own ? '' : method} onChange={(event) => { setOwn(null); setMethod(event.target.value as GapCoverMethod); }} aria-label={t('Way to cover it')}>
          {METHODS.map((value) => (
            <FormControlLabel
              key={value}
              value={value}
              disabled={value === 'LEARN' && learnFull}
              control={<Radio size="small" />}
              label={
                <Box>
                  <Typography variant="body2">{t(gapCoverMethodLabels[value])}</Typography>
                  <Typography variant="caption" color="text.secondary">
                    {value === 'LEARN' && learnFull
                      ? t('You are already learning {count} gaps yourself. Cover this one another way, so you are not trying to fix everything at once.', { count: learnLimit })
                      : t(METHOD_HINTS[value])}
                  </Typography>
                </Box>
              }
            />
          ))}
        </RadioGroup>

        {!own && method === 'PARTNER' && (
          <>
            <Typography variant="caption" color="text.secondary">
              {t('For knowledge: a mentor or an expert. For a skill: a trainer or a technical partner. For time: a colleague. For money: a sponsor.')}
            </Typography>
            <label>
              {t('Who can help?')}
              <Input value={partnerName} onChange={(event) => setPartnerName(event.target.value)} maxLength={180} required />
            </label>
            {/* V79 (FR-79-16): only the name is needed; the support type stays Other unless chosen. */}
            <Disclosure label={t('More details (optional)')} open={moreOpen} onToggle={setMoreOpen}>
            <label>
              {t('Support type')}
              <FormControl fullWidth size="small">
                <Select
                  SelectDisplayProps={{ 'aria-label': t('Support type') }}
                  value={supportType}
                  onChange={(event) => setSupportType(event.target.value as PartnerSupportType)}
                >
                  {(Object.keys(partnerSupportTypeLabels) as PartnerSupportType[]).map((value) => (
                    <MenuItem value={value} key={value}>{t(partnerSupportTypeLabels[value])}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </label>
            </Disclosure>
          </>
        )}

        {!own && method === 'LEARN' && !learnFull && (
          goals.length === 0 ? (
            <Alert severity="info">{t('This dream has no goals yet. Add a goal on the Vision Map first, or cover this gap another way.')}</Alert>
          ) : (
            <>
              <label>
                {t('Goal')}
                <FormControl fullWidth size="small">
                  <Select
                    SelectDisplayProps={{ 'aria-label': t('Goal') }}
                    value={goalId === '' ? '' : String(goalId)}
                    displayEmpty
                    onChange={(event) => setGoalId(Number(event.target.value))}
                  >
                    <MenuItem value="" disabled>{t('Choose one')}</MenuItem>
                    {offered(goals, goalId).map((goal) => <MenuItem value={String(goal.id)} key={goal.id}>{goal.title}</MenuItem>)}
                  </Select>
                </FormControl>
              </label>
              <label>
                {t('Learn it by')}
                <Input type="date" value={targetDate} onChange={(event) => setTargetDate(event.target.value)} required />
              </label>
            </>
          )
        )}

        {!own && <label>
          {t(noteLabel[method])}
          <Textarea value={note} onChange={(event) => setNote(event.target.value)} required={method === 'DELEGATE' || method === 'RESOURCE' || method === 'ACCEPT'} />
        </label>}

        <FormError failure={error} />
        <Box className="dialog-actions" sx={{ display: 'flex', gap: 1 }}>
          <Button type="submit" disabled={saving || !ready}>{saving ? t('Saving…') : t('Save')}</Button>
          <Button variant="secondary" onClick={onClose}>{t('Cancel')}</Button>
        </Box>
      </Box>
    </Modal>
  );
}
