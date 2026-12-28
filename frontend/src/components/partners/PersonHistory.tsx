import { useState } from 'react';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import { tr } from '../../i18n/translate';
import type { StageHistory } from '../../types/growth';
import type { ContactLog, FollowUpDueRow } from '../../types/vision';
import { communicationStatusLabels } from '../../utils/enumLabels';
import { PARTNER_STAGE_LABELS } from '../../utils/growthContent';
import { Button } from '../common/Button';
import { LoadFailed } from '../common/LoadFailed';
import { StatusBadge } from '../common/StatusBadge';
import { PlaceLink } from '../in-place/PlaceLink';
import { showDay } from '../support/storyLine';
import { channelLabel } from './ContactLogCard';
import { historyEntries, type HistoryEntry, type HistoryFilter, type StoryMessage } from './personPage';

/** FR-109-12: how many entries show before Show more. */
const PAGE = 10;

/** V109 (FR-109-10 to FR-109-12, FR-109-16): what happened with a person, as one list. */
export function PersonHistory({ messages, contacts, stages, contactErrors, errors, readOnly, onOpenMessage, onArchiveContact, onRetry, waiting, onAnswered }: Readonly<{
  messages: StoryMessage[];
  contacts: ContactLog[];
  stages: StageHistory | null;
  /** Why a contact could not be archived, by its id. */
  contactErrors: Record<number, string>;
  /** What could not be loaded. */
  errors: string[];
  readOnly: boolean;
  onOpenMessage: (id: number) => void;
  onArchiveContact: (contact: ContactLog) => void;
  onRetry: () => void;
  /** V106: the requests that still wait for an answer. */
  waiting: FollowUpDueRow[];
  onAnswered: (message: StoryMessage) => void;
}>) {
  const [filter, setFilter] = useState<HistoryFilter>('all');
  const [limit, setLimit] = useState(PAGE);
  const entries = historyEntries(messages, contacts, stages?.changes ?? [], filter);
  const drafts = filter === 'contacts' ? [] : messages.filter((message) => message.status === 'DRAFT');
  const subject = (message: StoryMessage) => (
    <button type="button" className="link-button" onClick={() => onOpenMessage(message.id)}>{message.subject || tr('(No subject)')}</button>
  );

  function row(entry: HistoryEntry) {
    if (entry.kind === 'message') {
      return (
        <>
          <div className="contact-timeline-head">
            <time dateTime={entry.date}>{showDay(entry.date)}</time>
            <strong>{tr('Message')}</strong>
            <Typography variant="body2" color="text.secondary" component="span">{communicationStatusLabels[entry.message.status]}</Typography>
          </div>
          <p className="contact-timeline-summary">{subject(entry.message)}</p>
          {waiting.some((item) => item.messageId === entry.message.id) && (
            <Button type="button" variant="text" onClick={() => onAnswered(entry.message)}>{tr('They answered')}</Button>
          )}
        </>
      );
    }
    if (entry.kind === 'stage') {
      return (
        <div className="contact-timeline-head">
          <time dateTime={entry.date}>{showDay(entry.date)}</time>
          <strong>{tr('Stage')}</strong>
          <span>{tr(PARTNER_STAGE_LABELS[entry.change.fromStage])} → {tr(PARTNER_STAGE_LABELS[entry.change.toStage])}</span>
        </div>
      );
    }
    const contact = entry.contact;
    return (
      <>
        <div className="contact-timeline-head">
          <time dateTime={entry.date}>{showDay(entry.date)}</time>
          <strong>{channelLabel(contact.channel)}</strong>
          {!readOnly && (
            <Button type="button" variant="text" aria-label={tr('Archive the contact of {date}', { date: showDay(entry.date) })}
              onClick={() => onArchiveContact(contact)}>
              {tr('Archive')}
            </Button>
          )}
        </div>
        {contactErrors[contact.id] && <Typography variant="body2" color="error" role="alert">{contactErrors[contact.id]}</Typography>}
        {contact.summary && <p className="contact-timeline-summary">{contact.summary}</p>}
        {contact.points.length > 0 && (
          <ul className="contact-timeline-points" aria-label={tr('Agreed points')}>
            {contact.points.map((point) => (
              <li key={point.id}>
                {point.text}
                {point.taskId ? (
                  <> · <PlaceLink to={`/tasks/${point.taskId}`}>{point.taskTitle}</PlaceLink> {point.taskStatus && <StatusBadge status={point.taskStatus} />}</>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </>
    );
  }

  return (
    <section className="person-section" aria-labelledby="person-history">
      <div className="person-section__head">
        <h2 id="person-history">{tr('What happened')}</h2>
        <ToggleButtonGroup size="small" exclusive value={filter} aria-label={tr('Show in the history')}
          onChange={(_event, next: HistoryFilter | null) => { if (next) { setFilter(next); setLimit(PAGE); } }}>
          <ToggleButton value="all">{tr('All')}</ToggleButton>
          <ToggleButton value="messages">{tr('Messages')}</ToggleButton>
          <ToggleButton value="contacts">{tr('Contacts')}</ToggleButton>
        </ToggleButtonGroup>
      </div>
      {errors.map((error) => <LoadFailed key={error} text={error} onRetry={onRetry} />)}
      {drafts.length > 0 && (
        <ul className="person-drafts" aria-label={tr('Drafts')}>
          {drafts.map((message) => (
            <li key={message.id}><StatusBadge status="DRAFT" /> {subject(message)}</li>
          ))}
        </ul>
      )}
      {/* V106 (FR-106-30): "nothing yet" only when everything answered. */}
      {entries.length === 0 ? errors.length === 0 && (
        <p className="record-empty">{tr('Nothing yet. Write a message or log a contact.')}</p>
      ) : (
        <ol className="contact-timeline" aria-label={tr('What happened')}>
          {entries.slice(0, limit).map((entry) => <li key={entry.key} className="contact-timeline-item">{row(entry)}</li>)}
        </ol>
      )}
      {filter === 'all' && stages && stages.changes.length === 0 && stages.since && (
        <Typography variant="body2" color="text.secondary">
          {tr('No stage changes since {date}.', { date: stages.since.slice(0, 10) })}
        </Typography>
      )}
      {entries.length > limit && (
        <Button type="button" variant="text" onClick={() => setLimit(limit + PAGE)}>{tr('Show more')}</Button>
      )}
    </section>
  );
}
