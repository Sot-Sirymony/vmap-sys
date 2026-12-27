import { describe, expect, it } from 'vitest';
import { findCommands } from './searchRank';

const found = (typed: string) => findCommands([
  { label: 'Daily Log', words: ['diligence'] },
  { label: 'My Tasks' },
  { label: 'Requests', names: ['សំណើ'], words: ['follow-up', 'a task for others'] },
  { label: 'Tasks', words: ['to do'] },
  { label: 'Assistant', words: ['ai'] },
  { label: 'Multitasking' },
], typed).map(({ command, word }) => (word ? `${command.label} · ${word}` : command.label));

describe('findCommands (FR-117-08)', () => {
  it('puts names that begin with the text first, then words of names, then common words, then the rest', () => {
    expect(found('task')).toEqual(['Tasks', 'My Tasks', 'Requests · a task for others', 'Multitasking']);
  });

  it('counts letters inside a word only from three letters on', () => {
    expect(found('ai')).toEqual(['Assistant · ai']);
    expect(found('as')).toEqual(['Assistant']);
    expect(found('ail')).toEqual(['Daily Log']);
  });

  it('reads a dash as a space, small and capital letters alike, and both languages', () => {
    expect(found('Follow up')).toEqual(['Requests · follow-up']);
    expect(found('FOLLOW-UP')).toEqual(['Requests · follow-up']);
    expect(found('សំណើ')).toEqual(['Requests · សំណើ']);
    expect(found(' - ')).toEqual([]);
  });
});
