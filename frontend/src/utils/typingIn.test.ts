import { describe, expect, it } from 'vitest';
import { typingIn } from './typingIn';

const input = (type: string) => Object.assign(document.createElement('input'), { type });

describe('typingIn', () => {
  it('is true for fields that take text or a value', () => {
    for (const type of ['text', 'search', 'date', 'number']) expect(typingIn(input(type)), type).toBe(true);
    expect(typingIn(document.createElement('textarea'))).toBe(true);
    expect(typingIn(document.createElement('select'))).toBe(true);
  });

  it('is false for tick boxes, buttons and nothing', () => {
    for (const type of ['checkbox', 'radio', 'button']) expect(typingIn(input(type)), type).toBe(false);
    expect(typingIn(document.createElement('button'))).toBe(false);
    expect(typingIn(null)).toBe(false);
  });
});
