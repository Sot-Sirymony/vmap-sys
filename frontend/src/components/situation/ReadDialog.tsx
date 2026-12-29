import { useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { getSituationFileText, preparePastedText, readSituationText, saveSituationPart } from '../../api/situationApi';
import { useDialogAction } from '../../hooks/useDialogAction';
import { useI18n } from '../../i18n/I18nContext';
import type { CurrentSituation, SituationFact, SituationFile, SituationFileKind, SituationText } from '../../types/situation';
import { AiStateLine } from '../ai/AiStateLine';
import { useAiState } from '../ai/aiState';
import { Button } from '../common/Button';
import { FormError } from '../common/FormError';
import { Loading } from '../common/Loading';
import { Modal } from '../common/Modal';
import { Textarea } from '../common/Textarea';
import { FactRow } from './FactRow';
import { partOf, presentValue, withFact } from './partValues';

type ReadDialogProps = {
  token: string;
  kind: SituationFileKind;
  /** The Word file to read, or null to paste a text. */
  file: SituationFile | null;
  situation: CurrentSituation;
  onSaved: (situation: CurrentSituation) => void;
  onClose: () => void;
};

const MAX_SENT = 12_000;
const MAX_PASTED = 60_000;

/** V134 (FR-134-13, FR-134-14): the person sees the exact text, shortens it, sends it, and takes each fact or leaves it. */
export function ReadDialog({ token, kind, file, situation, onSaved, onClose }: Readonly<ReadDialogProps>) {
  const { t, language } = useI18n();
  const ai = useAiState(token);
  const action = useDialogAction();
  const { run } = action;
  const [pasted, setPasted] = useState('');
  const [prepared, setPrepared] = useState<SituationText | null>(null);
  const [facts, setFacts] = useState<SituationFact[] | null>(null);
  const [used, setUsed] = useState<ReadonlySet<number>>(new Set());

  const fileId = file?.id;
  useEffect(() => {
    if (fileId) void run(async () => setPrepared(await getSituationFileText(token, fileId)), t('The text of this file could not be read.'));
  }, [fileId, token, run, t]);

  const prepare = () => run(async () => setPrepared(await preparePastedText(token, pasted)), t('The text could not be prepared.'));

  async function send() {
    if (!prepared) return;
    await run(async () => setFacts((await readSituationText(token, kind, prepared.text, language)).facts), t('AI could not read the text.'));
    void ai.refresh();
  }

  async function take(fact: SituationFact, index: number) {
    const done = await run(async () => onSaved(await saveSituationPart(token, partOf(fact), withFact(fact, kind, situation))), t('This fact could not be saved.'));
    if (done) setUsed((current) => new Set(current).add(index));
  }

  return (
    <Modal title={facts ? t('What AI found') : t('Read it for me')} onClose={onClose} locked={action.locked} fullScreenOnPhone>
      <Stack spacing={2}>
        {!prepared && file && !action.failure && <Loading />}
        {!prepared && !file && (
          <>
            <label>
              {t('Paste the text of your document')}
              <Textarea rows={10} value={pasted} maxLength={MAX_PASTED} onChange={(event) => setPasted(event.target.value)} />
            </label>
            <FormError failure={action.failure} slow={action.slow} />
            <Box><Button disabled={!pasted.trim()} busy={action.running} onClick={() => void prepare()}>{t('Continue')}</Button></Box>
          </>
        )}
        {!prepared && file && <FormError failure={action.failure} slow={action.slow} />}
        {prepared && !facts && (
          <>
            <Alert severity="info">
              {t('This is exactly what will be sent to AI. Emails, phone numbers and web addresses were taken out. Remove anything else you do not want to send, such as your name and street.')}
            </Alert>
            {prepared.shortened && <Alert severity="warning">{t('The text was longer than what can be sent, so its end was cut off.')}</Alert>}
            <Textarea aria-label={t('Text to send')} rows={10} value={prepared.text} maxLength={MAX_SENT}
              onChange={(event) => setPrepared({ ...prepared, text: event.target.value })} />
            <AiStateLine token={token} state={ai} hideable={false} />
            <FormError failure={action.failure} slow={action.slow} />
            <Box><Button disabled={!ai.ready || !prepared.text.trim()} busy={action.running} onClick={() => void send()}>{t('Send to AI')}</Button></Box>
          </>
        )}
        {facts && (
          <>
            <Typography variant="body2" color="text.secondary">
              {facts.length > 0 ? t('Nothing is saved until you press Use this. Correct a fact first if it is wrong.')
                : t('AI found no new facts in this text. You can still fill in the page yourself.')}
            </Typography>
            <FormError failure={action.failure} slow={action.slow} />
            {facts.map((fact, index) => (
              <FactRow key={`${fact.kind}-${fact.title}`} fact={fact} present={presentValue(fact, situation)} used={used.has(index)}
                busy={action.running} onUse={(edited) => void take(edited, index)}
                onLeave={() => {
                  setFacts(facts.filter((_fact, at) => at !== index));
                  setUsed(new Set([...used].map((at) => (at > index ? at - 1 : at))));
                }} />
            ))}
            <Box><Button variant="secondary" disabled={action.locked} onClick={onClose}>{t('Done')}</Button></Box>
          </>
        )}
      </Stack>
    </Modal>
  );
}
