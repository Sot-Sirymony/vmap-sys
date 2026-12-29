import { describe, expect, it } from 'vitest';
import { parseReply, readSpans, replyAsText } from './replyFormat';

const more = (count: number) => `and ${count} more`;
const words = (content: string, writing = false) => JSON.stringify(parseReply(content, writing));

describe('the formats of a reply (V132, FR-132-14)', () => {
  it('reads paragraphs, bold, bullets, numbers and headings', () => {
    expect(parseReply('Hi **Dara**.\nSecond line.\n\nNew paragraph.')).toEqual([
      { kind: 'text', lines: [[{ text: 'Hi ', bold: false }, { text: 'Dara', bold: true }, { text: '.', bold: false }], [{ text: 'Second line.', bold: false }]] },
      { kind: 'text', lines: [[{ text: 'New paragraph.', bold: false }]] },
    ]);
    expect(parseReply('- one\n* two\n  - inside\n\n3. three\n4) four')).toEqual([
      expect.objectContaining({ kind: 'list', ordered: false, items: [
        expect.objectContaining({ level: 0 }), expect.objectContaining({ level: 0 }), expect.objectContaining({ level: 1 }),
      ] }),
      expect.objectContaining({ kind: 'list', ordered: true, start: 3, items: [expect.anything(), expect.anything()] }),
    ]);
    expect(parseReply('## Next\nText')[0]).toEqual({ kind: 'heading', spans: [{ text: 'Next', bold: false }], group: null });
  });

  it('keeps the rest of an item that goes on in a new line', () => {
    expect(replyAsText('- Call the bank\n  about the loan\n- Rest', more)).toBe('- Call the bank about the loan\n- Rest');
  });

  it('shows anything else, and a mark that is not closed, as plain text', () => {
    expect(readSpans('5 ** 3 is 125')).toEqual([{ text: '5 ** 3 is 125', bold: false }]);
    expect(readSpans('a **** b')).toEqual([{ text: 'a **** b', bold: false }]);
    expect(readSpans('**one** and **two')).toEqual([{ text: 'one', bold: true }, { text: ' and **two', bold: false }]);
    for (const text of ['<b>x</b>', '[a link](https://example.com)', '![x](y.png)', '| a | b |', '`code`', '#tag', '-5 degrees', '[late] alone']) {
      expect(replyAsText(text, more)).toBe(text);
    }
    expect(parseReply('')).toEqual([]);
  });
});

describe('groups and their number (FR-132-15, FR-132-20)', () => {
  it('counts the lines itself and never shows the number in the heading', () => {
    for (const heading of ['### [late] Late', '### [late] Late (2):', '## [LATE] Late: 2', '### [late] Late – 2']) {
      const [card] = parseReply(`${heading}\n- A\n- B\n- C`);
      expect(card, heading).toEqual(expect.objectContaining({ kind: 'card', group: 'late', count: 3, spans: [{ text: 'Late', bold: false }] }));
    }
  });

  it('adds the items left out, in either way of writing them', () => {
    for (const line of ['- [+4]', '- [+4] more, not listed here', '- and 4 more', '- …and 4 more tasks', '- [+៤]']) {
      const [card] = parseReply(`### [stuck] ជាប់គាំង\n- A\n  - detail\n${line}`);
      expect(card, line).toEqual(expect.objectContaining({ group: 'stuck', count: 5, list: expect.objectContaining({ more: 4 }) }));
    }
    expect(parseReply('- Buy bread and 4 more things')[0]).toEqual(expect.objectContaining({ more: 0 }));
  });

  it('makes a card without a number when the mark is missing or unknown', () => {
    expect(parseReply('### Ideas\n- A')[0]).toEqual(expect.objectContaining({ kind: 'card', group: null, count: null }));
    expect(parseReply('### [new] Ideas\n- A')[0]).toEqual(expect.objectContaining({ group: null, spans: [{ text: '[new] Ideas', bold: false }] }));
    // How earlier replies wrote a heading (FR-132-17).
    expect(parseReply('**Overdue (2)**\n\n- A\n- B')[0]).toEqual(expect.objectContaining({ kind: 'card', spans: [{ text: 'Overdue (2)', bold: false }] }));
  });

  it('keeps a heading that is only a number', () => {
    expect(parseReply('### [late] 2027\n- A')[0]).toEqual(expect.objectContaining({ spans: [{ text: '2027', bold: false }] }));
  });
});

describe('while a reply arrives (FR-132-18)', () => {
  const reply = 'Hi **Dara**.\n\n### [late] Late\n- **T-1** Call\n- [+4]\n\n1. First\n2. Then';

  it('never shows half a mark, at any point', () => {
    for (let end = 1; end <= reply.length; end += 1) {
      const shown = parseReply(reply.slice(0, end), true);
      expect(JSON.stringify(shown), reply.slice(0, end)).not.toMatch(/\*|#|\[(?:late|\+)/);
    }
  });

  it('only adds to what stands: no part changes its kind', () => {
    let before: string[] = [];
    for (let end = 1; end <= reply.length; end += 1) {
      const kinds = parseReply(reply.slice(0, end), true).map((block) => block.kind);
      expect(kinds.slice(0, before.length), reply.slice(0, end)).toEqual(before);
      before = kinds;
    }
    expect(before).toEqual(['text', 'card', 'list']);
  });

  it('gives a number only once the list is complete', () => {
    expect(words('### [late] Late\n- A', true)).toContain('"count":null');
    expect(words('### [late] Late\n- A\n\nDone.', true)).toContain('"count":1');
    expect(words('### [late] Late\n- A')).toContain('"count":1');
  });
});

describe('a copied reply (FR-132-23, AC-132-09)', () => {
  it('has no formatting marks', () => {
    expect(replyAsText('Hi **Dara**.\n\n### [late] Late (9)\n- **T-1** Call\n  - today\n- [+4]\n\n## Next\n\nText\n\n1. One\n2. Two', more))
      .toBe('Hi Dara.\n\nLate (5)\n- T-1 Call\n  - today\n- and 4 more\n\nNext\n\nText\n\n1. One\n2. Two');
  });
});
