import { stageWords } from '../../utils/growthContent';
import type { ReactNode } from 'react';
import Link from '@mui/material/Link';
import { tr } from '../../i18n/translate';
import type { Story, SupportKind } from '../../types/vision';
import { communicationStatusLabels, obstacleStatusLabels, workStatusLabels } from '../../utils/enumLabels';
import { HELP_STATUS_LABELS } from '../../utils/helperCategories';
import { channelLabel } from '../partners/ContactLogCard';
import { showDay, storyLine } from './storyLine';
import { PlaceLink } from '../in-place/PlaceLink';

/**
 * V48 (FR-48-02, FR-48-03): the story of a record. One plain sentence first,
 * then the obstacles, the helpers with their help status, the partners, the
 * messages, the contacts and the next actions, each a link that opens that
 * record. The same panel serves all four records (NFR-48-05).
 */
export function StoryPanel({ story, today, onOpen }: Readonly<{
  story: Story;
  today: string;
  onOpen: (kind: SupportKind, id: number) => void;
}>) {
  const open = (kind: SupportKind, id: number, label: string) => (
    <button type="button" className="link-button" onClick={() => onOpen(kind, id)}>{label}</button>
  );
  const others = (kind: SupportKind, id: number) => !(story.kind === kind && story.id === id);
  const obstacles = story.obstacles.filter((obstacle) => others('obstacle', obstacle.id));
  const partners = story.partners.filter((partner) => others('partner', partner.id));
  const messages = story.messages.filter((message) => others('message', message.id));
  // FR-70-02: a helper's story lists the obstacles it helps with, never the helper itself.
  const helpingWith = story.helpers.filter((helper) => helper.obstacleId);
  const helperTitle = (obstacleId?: number | null) => story.obstacles.length > 1 && obstacleId
    ? story.obstacles.find((obstacle) => obstacle.id === obstacleId)?.title : undefined;

  return (
    <section className="story-panel" aria-label={tr('The story so far')}>
      <h3 className="story-panel__heading">{tr('The story so far')}</h3>
      <p className="story-line">{storyLine(story, today)}</p>

      {story.kind !== 'helper' && obstacles.length > 0 && (
        <StoryList title={tr('Obstacles')}>
          {obstacles.map((obstacle) => (
            <li key={obstacle.id}>{open('obstacle', obstacle.id, obstacle.title)} · {obstacleStatusLabels[obstacle.status]}</li>
          ))}
        </StoryList>
      )}
      {story.kind === 'helper' && helpingWith.length > 0 && (
        <StoryList title={tr('Helping with')}>
          {helpingWith.map((helper) => (
            <li key={helper.obstacleId}>
              {open('obstacle', helper.obstacleId as number, story.obstacles.find((obstacle) => obstacle.id === helper.obstacleId)?.title ?? tr('Obstacle'))}
              {helper.helpStatus ? ` · ${HELP_STATUS_LABELS[helper.helpStatus]}` : ''}
            </li>
          ))}
        </StoryList>
      )}
      {story.kind !== 'helper' && story.helpers.length > 0 && (
        <StoryList title={tr('Who can help')}>
          {story.helpers.map((helper) => {
            const on = helperTitle(helper.obstacleId);
            return (
              <li key={`${helper.helperId}-${helper.obstacleId ?? 0}`}>
                {others('helper', helper.helperId) ? open('helper', helper.helperId, helper.name) : helper.name}
                {helper.helpStatus ? ` · ${HELP_STATUS_LABELS[helper.helpStatus]}` : ''}
                {helper.helpStatus === 'ASKED' && helper.askedOn ? ` ${tr('since {date}', { date: showDay(helper.askedOn) })}` : ''}
                {on ? ` · ${tr('on {title}', { title: on })}` : ''}
              </li>
            );
          })}
        </StoryList>
      )}
      {partners.length > 0 && (
        <StoryList title={tr('People')}>
          {partners.map((partner) => (
            <li key={partner.id}>{open('partner', partner.id, partner.name)} · {stageWords(partner.status)}</li>
          ))}
        </StoryList>
      )}
      {messages.length > 0 && (
        <StoryList title={tr('Messages')}>
          {messages.map((message) => (
            <li key={message.id}>
              {open('message', message.id, message.subject || tr('(No subject)'))}
              {` · ${communicationStatusLabels[message.status]}`}
              {message.sentOn ? ` · ${tr('sent {date}', { date: showDay(message.sentOn) })}` : ''}
              {message.followUpDate && message.status !== 'DRAFT' ? ` · ${tr('follow up {date}', { date: showDay(message.followUpDate) })}` : ''}
            </li>
          ))}
        </StoryList>
      )}
      {story.contacts.length > 0 && (
        <StoryList title={tr('Contacts')}>
          {story.contacts.map((contact) => (
            <li key={contact.id}>
              {showDay(contact.occurredOn)} · {channelLabel(contact.channel)} · {open('partner', contact.partnerId, contact.partnerName)}
              {contact.summary ? `: ${contact.summary}` : ''}
            </li>
          ))}
        </StoryList>
      )}
      {story.actions.length > 0 && (
        <StoryList title={tr('Next actions')}>
          {story.actions.map((action) => (
            <li key={action.id}>
              <Link component={PlaceLink} to={action.kind === 'STEP' ? `/steps?open=${action.recordId}` : `/tasks?open=${action.recordId}`}>
                {action.title}
              </Link>
              {` · ${workStatusLabels[action.status]}`}
              {action.date ? ` · ${showDay(action.date)}` : ''}
            </li>
          ))}
        </StoryList>
      )}
    </section>
  );
}

function StoryList({ title, children }: Readonly<{ title: string; children: ReactNode }>) {
  return (
    <div className="story-panel__group">
      <h4>{title}</h4>
      <ul>{children}</ul>
    </div>
  );
}
