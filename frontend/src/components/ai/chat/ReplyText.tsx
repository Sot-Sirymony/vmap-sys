import { Fragment, useMemo } from 'react';
import { AlarmClock, CalendarClock, CircleCheck, Focus, Hourglass, type LucideIcon, Play } from 'lucide-react';
import { ICON_SIZE } from '../../../design/sizes';
import { tr } from '../../../i18n/translate';
import { ObstaclesIcon, TodayIcon } from '../../common/concept-icons';
import { LinkedText } from '../assistant/LinkedText';
import { parseReply, type ReplyGroup, type ReplyItem, type ReplyList, type ReplySpan } from './replyFormat';

/** D-132-4: the icon and the state colour of each group; the colours are those of the states in the app. */
const GROUP_LOOK: Record<ReplyGroup, { icon: LucideIcon; tone: string }> = {
  focus: { icon: Focus, tone: 'moving' },
  stuck: { icon: ObstaclesIcon, tone: 'blocked' },
  waiting: { icon: Hourglass, tone: 'waiting' },
  late: { icon: AlarmClock, tone: 'declined' },
  due: { icon: TodayIcon, tone: 'moving' },
  progress: { icon: Play, tone: 'moving' },
  coming: { icon: CalendarClock, tone: 'idle' },
  done: { icon: CircleCheck, tone: 'done' },
};

type Links = Record<string, string>;

function Spans({ spans, links }: Readonly<{ spans: ReplySpan[]; links: Links }>) {
  return (
    <>
      {spans.map((span, index) => {
        const text = <LinkedText text={span.text} links={links} />;
        return span.bold ? <strong key={index}>{text}</strong> : <Fragment key={index}>{text}</Fragment>;
      })}
    </>
  );
}

/** The top items, each with the nested items under it. */
function nest(items: ReplyItem[]): { item: ReplyItem; under: ReplyItem[] }[] {
  const tops: { item: ReplyItem; under: ReplyItem[] }[] = [];
  items.forEach((item) => {
    const top = tops.at(-1);
    if (item.level === 1 && top) {
      top.under.push(item);
    } else {
      tops.push({ item, under: [] });
    }
  });
  return tops;
}

function ListBlock({ list, links }: Readonly<{ list: ReplyList; links: Links }>) {
  const items = nest(list.items).map(({ item, under }, index) => (
    <li key={index}>
      <Spans spans={item.spans} links={links} />
      {under.length > 0 && <ul>{under.map((sub, at) => <li key={at}><Spans spans={sub.spans} links={links} /></li>)}</ul>}
    </li>
  ));
  const more = list.more > 0 ? <li className="ai-reply-more">{tr('and {count} more', { count: list.more })}</li> : null;
  return list.ordered ? <ol start={list.start}>{items}{more}</ol> : <ul>{items}{more}</ul>;
}

/** V132 (FR-132-14, FR-132-15, NFR-132-01): a reply drawn as elements; nothing in the text is ever read as HTML. */
export function ReplyText({ text, links, writing = false }: Readonly<{ text: string; links: Links; writing?: boolean }>) {
  const blocks = useMemo(() => parseReply(text, writing), [text, writing]);
  return (
    <div className="ai-reply-text">
      {blocks.map((block, index) => {
        if (block.kind === 'text') {
          return (
            <p key={index}>
              {block.lines.map((line, at) => <Fragment key={at}>{at > 0 && <br />}<Spans spans={line} links={links} /></Fragment>)}
            </p>
          );
        }
        if (block.kind === 'list') return <ListBlock key={index} list={block} links={links} />;
        const look = block.group ? GROUP_LOOK[block.group] : null;
        const Icon = look?.icon;
        const title = (
          <h4 className="ai-reply-title" data-tone={look?.tone}>
            {Icon && <Icon size={ICON_SIZE.control} aria-hidden="true" />}
            <span><Spans spans={block.spans} links={links} /></span>
            {block.kind === 'card' && block.count !== null && <span className="ai-reply-count">{block.count}</span>}
          </h4>
        );
        if (block.kind === 'heading') return <Fragment key={index}>{title}</Fragment>;
        return (
          <div key={index} className="ai-reply-card">
            {title}
            {block.list && <ListBlock list={block.list} links={links} />}
          </div>
        );
      })}
    </div>
  );
}
