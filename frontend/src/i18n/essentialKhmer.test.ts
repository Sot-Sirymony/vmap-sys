import { describe, expect, it } from 'vitest';
import { essentialKhmer } from './essentialKhmer';
import { km } from './km';

/** V100 (NFR-100-07): the texts of the first download stay the same as the reviewed ones. */
describe('essentialKhmer', () => {
  it.each(Object.keys(essentialKhmer))('"%s" is the same as in km.ts', (english) => {
    expect(essentialKhmer[english]).toBe(km[english]);
  });
});
