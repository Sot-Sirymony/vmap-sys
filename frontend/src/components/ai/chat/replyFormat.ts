/**
 * V132 (FR-132-14, FR-132-15, FR-132-18): reads the few formats a reply may use: paragraphs, bold, bullet and numbered
 * lists, short headings and groups. Everything else stays plain text. CoachingGuidelines.REPLY_FORMAT names the same
 * formats to Claude. The result is data, drawn as elements by ReplyText, never as HTML (NFR-132-01).
 */
export type ReplySpan = { text: string; bold: boolean };
export type ReplyItem = { spans: ReplySpan[]; level: 0 | 1 };
export type ReplyGroup = 'focus' | 'stuck' | 'waiting' | 'late' | 'due' | 'progress' | 'coming' | 'done';

export type ReplyBlock =
  | { kind: 'text'; lines: ReplySpan[][] }
  | { kind: 'heading'; spans: ReplySpan[]; group: ReplyGroup | null }
  | ReplyList
  /** A heading with its list. `count` is the app's own (FR-132-15), and null for a card without a mark or not yet complete. */
  | { kind: 'card'; spans: ReplySpan[]; group: ReplyGroup | null; list: ReplyList | null; count: number | null };

export type ReplyList = { kind: 'list'; ordered: boolean; start: number; items: ReplyItem[]; more: number };

const GROUPS: readonly string[] = ['focus', 'stuck', 'waiting', 'late', 'due', 'progress', 'coming', 'done'];

type Line =
  | { is: 'blank' }
  | { is: 'heading'; text: string; group: ReplyGroup | null }
  | { is: 'item'; text: string; ordered: boolean; number: number; nested: boolean }
  | { is: 'text'; text: string; indented: boolean };

/** Bold in one line. A mark without its other half is text (FR-132-14); while the reply is written, it is bold so far. */
export function readSpans(line: string, writing = false): ReplySpan[] {
  const spans: ReplySpan[] = [];
  const add = (text: string, bold: boolean) => {
    const last = spans.at(-1);
    if (last && last.bold === bold) {
      last.text += text;
    } else if (text) {
      spans.push({ text, bold });
    }
  };
  let from = 0;
  for (;;) {
    const open = line.indexOf('**', from);
    if (open < 0) break;
    const close = line.indexOf('**', open + 2);
    const inside = close < 0 ? line.slice(open + 2) : line.slice(open + 2, close);
    if (close < 0 && !writing) break;
    if (close < 0) {
      add(line.slice(from, open), false);
      add(inside, true);
      return spans;
    }
    if (!inside.trim()) {
      // "****" or "** **": nothing to make bold, so it stays as it was written.
      add(line.slice(from, close + 2), false);
    } else {
      add(line.slice(from, open), false);
      add(inside, true);
    }
    from = close + 2;
  }
  add(line.slice(from), false);
  return spans;
}

function groupOf(text: string): { group: ReplyGroup | null; text: string } {
  const mark = /^\[([a-z]+)\]/i.exec(text);
  const name = mark?.[1].toLowerCase();
  if (!mark || !name || !GROUPS.includes(name)) {
    return { group: null, text };
  }
  return { group: name as ReplyGroup, text: withoutNumber(text.slice(mark[0].length).trim()) };
}

/** FR-132-15: "Late (3):" is "Late"; the number shown is the one the app counts. */
function withoutNumber(text: string): string {
  const bare = text.replace(/:$/, '').trimEnd();
  const number = /\(?[\d០-៩]+\)?$/.exec(bare);
  const kept = number ? bare.slice(0, number.index).trimEnd() : bare;
  return kept.replace(/[:–—-]$/, '').trimEnd() || bare;
}

function readLine(raw: string): Line {
  const text = raw.trim();
  if (!text) return { is: 'blank' };
  const heading = /^#{1,6}\s+(\S.*)$/.exec(text);
  if (heading) {
    return { is: 'heading', ...groupOf(heading[1]) };
  }
  const indent = raw.length - raw.trimStart().length;
  const bullet = /^[-*•]\s+(\S.*)$/.exec(text);
  if (bullet) return { is: 'item', text: bullet[1], ordered: false, number: 0, nested: indent >= 2 };
  const numbered = /^(\d{1,3})[.)]\s+(\S.*)$/.exec(text);
  if (numbered) return { is: 'item', text: numbered[2], ordered: true, number: Number(numbered[1]), nested: indent >= 2 };
  return { is: 'text', text, indented: indent >= 2 };
}

/** A line that is bold as a whole, as earlier replies wrote their headings (FR-132-17). */
function boldTitle(text: string): string | null {
  const bare = text.endsWith(':') ? text.slice(0, -1) : text;
  if (bare.length < 5 || !bare.startsWith('**') || !bare.endsWith('**')) return null;
  const inside = bare.slice(2, -2);
  return inside.trim() && !inside.includes('**') ? inside : null;
}

const KHMER_ZERO = '០'.charCodeAt(0);

/** FR-132-20: how many items a line like "[+4]" or "and 4 more" stands for; 0 for any other line. */
function leftOut(text: string): number {
  const latin = text.replace(/[០-៩]/g, (digit) => String(digit.charCodeAt(0) - KHMER_ZERO));
  const match = /^\[\+(\d{1,4})\]/.exec(latin) ?? /^(?:(?:…|\.{3})\s*)?and (\d{1,4}) more\b.{0,40}$/i.exec(latin);
  return match ? Number(match[1]) : 0;
}

/** FR-132-18: the last line without marks that do not mean anything yet, so none flashes up. */
function withoutHalfMark(text: string): string {
  const cut = text.lastIndexOf('\n') + 1;
  let end = text.length;
  while (end > cut && text[end - 1] === '*') end -= 1;
  const last = text.slice(cut, end);
  const waits = /^\s*(?:#{1,6}\s*(?:\[[a-z]*\]?\s*)?|[-•]\s*(?:\[\+?[\d០-៩]*\]?)?|\d{1,3}[.)]?\s*)$/i.test(last);
  return waits ? text.slice(0, cut) : text.slice(0, end);
}

export function parseReply(content: string, writing = false): ReplyBlock[] {
  const text = (writing ? withoutHalfMark(content) : content).replace(/\r\n?/g, '\n');
  const lines = text.split('\n').map(readLine);
  const blocks: ReplyBlock[] = [];
  let open: ReplyBlock | null = null;
  let blankBefore = false;

  const push = (block: ReplyBlock) => {
    blocks.push(block);
    open = block;
  };

  lines.forEach((line, index) => {
    const spans = 'text' in line ? readSpans(line.text, writing && index === lines.length - 1) : [];
    if (line.is === 'blank') {
      blankBefore = true;
      return;
    }
    if (line.is === 'heading') {
      push({ kind: 'heading', spans, group: line.group });
    } else if (line.is === 'item') {
      addItem(line, spans);
    } else {
      addText(line, spans, index);
    }
    blankBefore = false;
  });

  function addItem(line: Extract<Line, { is: 'item' }>, spans: ReplySpan[]) {
    if (open?.kind !== 'list' || (open.ordered !== line.ordered && !line.nested)) {
      push({ kind: 'list', ordered: line.ordered, start: line.number || 1, items: [], more: 0 });
    }
    const list = open as unknown as ReplyList;
    const more = line.ordered ? 0 : leftOut(line.text);
    if (more > 0) {
      list.more += more;
    } else {
      list.items.push({ spans, level: line.nested && list.items.length > 0 ? 1 : 0 });
    }
  }

  function addText(line: Extract<Line, { is: 'text' }>, spans: ReplySpan[], index: number) {
    const title = boldTitle(line.text);
    const next = lines.slice(index + 1).find((after) => after.is !== 'blank');
    if (title && next?.is === 'item') {
      push({ kind: 'heading', spans: [{ text: title, bold: false }], group: null });
    } else if (open?.kind === 'list' && line.indented && !blankBefore && open.items.length > 0) {
      // The rest of an item, on its own line.
      open.items[open.items.length - 1].spans.push({ text: ' ', bold: false }, ...spans);
    } else if (open?.kind === 'text' && !blankBefore) {
      open.lines.push(spans);
    } else {
      push({ kind: 'text', lines: [spans] });
    }
  }

  return joinCards(blocks, writing);
}

/** FR-132-15: a heading and the list after it are one card. */
function joinCards(blocks: ReplyBlock[], writing: boolean): ReplyBlock[] {
  const joined: ReplyBlock[] = [];
  for (let index = 0; index < blocks.length; index += 1) {
    const block = blocks[index];
    const next = blocks[index + 1];
    if (block.kind !== 'heading') {
      joined.push(block);
    } else if (next?.kind === 'list') {
      const complete = !writing || index + 2 < blocks.length;
      joined.push({ kind: 'card', spans: block.spans, group: block.group, list: next, count: block.group && complete ? countOf(next) : null });
      index += 1;
    } else if (writing && !next && block.group) {
      // Its list is about to come: the card stands already, so the heading does not jump.
      joined.push({ kind: 'card', spans: block.spans, group: block.group, list: null, count: null });
    } else {
      joined.push(block);
    }
  }
  return joined;
}

function countOf(list: ReplyList): number {
  return list.items.filter((item) => item.level === 0).length + list.more;
}

const plain = (spans: ReplySpan[]) => spans.map((span) => span.text).join('');

/** FR-132-23: the reply for the clipboard, without formatting marks. `andMore` writes the line for the items left out. */
export function replyAsText(content: string, andMore: (count: number) => string): string {
  const listText = (list: ReplyList) => {
    let number = list.start - 1;
    const rows = list.items.map((item) => {
      if (item.level === 1) return `  - ${plain(item.spans)}`;
      number += 1;
      return `${list.ordered ? `${number}.` : '-'} ${plain(item.spans)}`;
    });
    return [...rows, ...(list.more > 0 ? [`- ${andMore(list.more)}`] : [])].join('\n');
  };
  return parseReply(content).map((block) => {
    if (block.kind === 'text') return block.lines.map(plain).join('\n');
    if (block.kind === 'heading') return plain(block.spans);
    if (block.kind === 'list') return listText(block);
    const title = plain(block.spans) + (block.count === null ? '' : ` (${block.count})`);
    return block.list ? `${title}\n${listText(block.list)}` : title;
  }).join('\n\n');
}
