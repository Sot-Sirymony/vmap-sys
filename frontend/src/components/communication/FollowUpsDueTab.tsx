import { useCallback, useEffect, useState } from 'react';
import { Link as RouterLink } from 'react-router';
import Alert from '@mui/material/Alert';
import MuiButton from '@mui/material/Button';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import { getAiStatus } from '../../api/aiApi';
import { communicationHelp } from '../../api/communicationHelpApi';
import { createFollowUpDraft } from '../../api/communicationApi';
import { listFollowUpsDue, snoozeFollowUp, wakeFollowUp } from '../../api/followUpsDueApi';
import { useToast } from '../../context/ToastContext';
import { useI18n } from '../../i18n/I18nContext';
import { tr } from '../../i18n/translate';
import type { CommunicationMessage, FollowUpDueRow, SupportKind } from '../../types/vision';
import { localDateIso, personNow } from '../../utils/localDate';
import { followUpTemplate } from '../../utils/messageTemplates';
import { aiOnFor } from '../ai/aiFocus';
import { Button } from '../common/Button';
import { EmptyState } from '../common/EmptyState';
import { Input } from '../common/Input';
import { LoadFailed } from '../common/LoadFailed';
import { Loading } from '../common/Loading';
import { showDay } from '../support/storyLine';
import { useAnswerDialog } from '../support/useAnswerDialog';
import { FollowUpDialog, type FollowUpOf } from './FollowUpDialog';

/** What a new follow-up to a helper or partner starts from (no earlier message to answer). */
export type NewFollowUp = { partnerId?: string; relatedObstacleId?: string; relatedHelperId?: string; subject: string };

function addDays(days: number): string {
  const date = personNow();
  date.setDate(date.getDate() + days);
  return localDateIso(date);
}

function sinceText(row: FollowUpDueRow): string {
  if (row.type === 'PARTNER') {
    return row.since ? tr('Waiting since {date}', { date: showDay(row.since) }) : '';
  }
  const asked = row.askedOn ? tr('Asked on {date}', { date: showDay(row.askedOn) }) : '';
  if (!row.dueOn) {
    return asked;
  }
  const due = row.dueOn === localDateIso() ? tr('Follow up today') : tr('Follow-up was due {date}', { date: showDay(row.dueOn) });
  return [asked, due].filter(Boolean).join(' · ');
}

/** V106 (FR-106-01): where an answer to this row is saved; a Waiting partner has no request. */
function answerTarget(row: FollowUpDueRow) {
  if (row.messageId) {
    return { messageId: row.messageId };
  }
  return row.type === 'HELPER_LINK' && row.obstacleId && row.helperId ? { obstacleId: row.obstacleId, helperId: row.helperId } : null;
}

function recordOf(row: FollowUpDueRow): { kind: SupportKind; id: number } | null {
  if (row.type === 'MESSAGE') {
    return { kind: 'message', id: row.recordId };
  }
  if (row.type === 'HELPER_LINK') {
    return row.helperId ? { kind: 'helper', id: row.helperId } : null;
  }
  return { kind: 'partner', id: row.recordId };
}

/** Snooze for 3 or 7 days, or until a chosen date (FR-48-13). */
function SnoozeButton({ onSnooze, label }: Readonly<{ onSnooze: (until: string) => void; label: string }>) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [picking, setPicking] = useState(false);
  const [date, setDate] = useState(addDays(14));
  const choose = (until: string) => {
    setAnchor(null);
    setPicking(false);
    onSnooze(until);
  };
  return (
    <>
      <Button variant="text" aria-haspopup="menu" aria-label={label} onClick={(event) => setAnchor(event.currentTarget)}>{tr('Snooze')}</Button>
      <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={() => { setAnchor(null); setPicking(false); }}>
        <MenuItem onClick={() => choose(addDays(3))}>{tr('3 days')}</MenuItem>
        <MenuItem onClick={() => choose(addDays(7))}>{tr('7 days')}</MenuItem>
        {!picking && <MenuItem onClick={() => setPicking(true)}>{tr('Choose a date')}</MenuItem>}
        {picking && (
          <li className="snooze-date">
            <Input type="date" aria-label={tr('Snooze until')} value={date} min={addDays(1)}
              onChange={(event) => setDate(event.target.value)} onKeyDown={(event) => event.stopPropagation()} />
            <Button variant="secondary" disabled={!date} onClick={() => choose(date)}>{tr('Snooze')}</Button>
          </li>
        )}
      </Menu>
    </>
  );
}

/**
 * V48 (FR-48-13): the Follow-ups due tab on Communication. Sent messages
 * past their follow-up date, helpers asked a week or more ago, and waiting
 * partners with no next action; each with Write follow-up, Log contact and
 * Snooze. Snoozing changes no status.
 */
export function FollowUpsDueTab({ token, reloadKey, onOpenRecord, onOpenMessage, onWriteNew, onChanged }: Readonly<{
  token: string;
  reloadKey?: unknown;
  onOpenRecord: (kind: SupportKind, id: number) => void;
  /** The new follow-up draft, saved by the server and ready to edit. */
  onOpenMessage: (message: CommunicationMessage) => void;
  onWriteNew: (draft: NewFollowUp) => void;
  onChanged: () => void;
}>) {
  const { showToast } = useToast();
  const { language } = useI18n();
  const [rows, setRows] = useState<FollowUpDueRow[] | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [aiOn, setAiOn] = useState(false);
  const [following, setFollowing] = useState<FollowUpOf | null>(null);

  // V106 (FR-106-30): a list that could not be loaded is not an empty list.
  const [failed, setFailed] = useState('');
  const load = useCallback(() => {
    listFollowUpsDue(token).then((found) => {
      setRows(found);
      setFailed('');
    }).catch((caught) => {
      setRows([]);
      setFailed(caught instanceof Error ? caught.message : tr('Could not load the follow-ups.'));
    });
  }, [token]);

  useEffect(load, [load, reloadKey]);
  useEffect(() => {
    getAiStatus(token).then((status) => setAiOn(aiOnFor(status, 'COMMUNICATION'))).catch(() => setAiOn(false));
  }, [token]);

  const keyOf = (row: FollowUpDueRow) => `${row.type}:${row.recordId}`;
  const answering = useAnswerDialog(token, () => {
    load();
    onChanged();
  });

  async function writeFollowUp(row: FollowUpDueRow) {
    setError('');
    if (row.type !== 'MESSAGE') {
      onWriteNew({
        partnerId: row.partnerId ? String(row.partnerId) : undefined,
        relatedObstacleId: row.obstacleId ? String(row.obstacleId) : undefined,
        relatedHelperId: row.helperId ? String(row.helperId) : undefined,
        subject: tr('Following up on {subject}', { subject: row.about ?? '' }),
      });
      return;
    }
    setBusy(keyOf(row));
    try {
      // AH-FR-49: Claude writes the follow-up when AI is on; the program's template otherwise.
      let draft = { messageBody: followUpTemplate(row.who ?? '', row.about ?? '', '') } as { subject?: string; messageBody?: string };
      if (aiOn) {
        const answer = await communicationHelp(token, language, { mode: 'FOLLOW_UP', messageId: row.recordId }).catch(() => null);
        if (answer?.message) {
          draft = { subject: answer.message.subject, messageBody: answer.message.messageBody };
        }
      }
      // V106 (FR-106-14): the text opens; nothing is saved until it is saved, copied or marked as sent.
      setFollowing({
        messageId: row.recordId, who: row.who ?? '', email: row.partnerEmail, about: row.about ?? '',
        subject: draft.subject || tr('Following up on {subject}', { subject: row.about ?? '' }), messageBody: draft.messageBody ?? '',
      });
    } finally {
      setBusy(null);
    }
  }

  async function snooze(row: FollowUpDueRow, until: string) {
    setError('');
    try {
      await snoozeFollowUp(token, row.type, row.recordId, until);
      load();
      onChanged();
      showToast(tr('Snoozed until {date}.', { date: showDay(until) }), {
        action: {
          label: tr('Undo'),
          onClick: () => {
            void wakeFollowUp(token, row.type, row.recordId).then(() => {
              load();
              onChanged();
            });
          },
        },
      });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : tr('Could not snooze.'));
    }
  }

  if (rows === null) {
    return <Loading variant="table" />;
  }
  return (
    <section aria-label={tr('Follow-ups due')} className="follow-ups-due">
      <p className="muted">{tr('One line for each request that is due, and waiting partners with no next action.')}</p>
      {error && <Alert severity="error" sx={{ mb: 1 }}>{error}</Alert>}
      {failed ? (
        <LoadFailed text={failed} onRetry={() => { setRows(null); setFailed(''); load(); }} />
      ) : rows.length === 0 ? (
        <EmptyState>{tr('Nothing to follow up today.')}</EmptyState>
      ) : (
        <ul className="follow-ups-due__list">
          {rows.map((row) => {
            const record = recordOf(row);
            const who = row.who || tr('(no name)');
            return (
              <li key={keyOf(row)} className="support-card follow-ups-due__row">
                <div className="support-card__head">
                  {record
                    ? <button type="button" className="link-button support-card__title" onClick={() => onOpenRecord(record.kind, record.id)}>{who}</button>
                    : <strong>{who}</strong>}
                  <span className="muted">{sinceText(row)}</span>
                </div>
                {(row.obstacleTitle || row.about) && <p className="support-card__story">{row.obstacleTitle || row.about}</p>}
                <div className="support-card__actions">
                  {answerTarget(row) && (
                    <Button variant="secondary" aria-label={tr('{name} answered', { name: who })}
                      onClick={() => answering.answer({
                        target: answerTarget(row)!, who, about: row.obstacleTitle || row.about,
                        partnerId: row.partnerId, obstacleId: row.obstacleId,
                      })}>
                      {tr('They answered')}
                    </Button>
                  )}
                  <Button variant="secondary" disabled={busy !== null} onClick={() => void writeFollowUp(row)}>
                    {busy === keyOf(row) ? tr('Writing…') : tr('Write follow-up')}
                  </Button>
                  {row.partnerId && (
                    <MuiButton size="small" component={RouterLink} to={`/partners/${row.partnerId}?log=1`}>{tr('Log contact')}</MuiButton>
                  )}
                  <SnoozeButton label={tr('Snooze {name}', { name: who })} onSnooze={(until) => void snooze(row, until)} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {answering.dialog}
      {following && (
        <FollowUpDialog token={token} of={following} onClose={() => setFollowing(null)} onOpenMessage={onOpenMessage}
          onChanged={() => { load(); onChanged(); }} />
      )}
    </section>
  );
}
