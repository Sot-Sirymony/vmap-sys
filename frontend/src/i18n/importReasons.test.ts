import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { km } from './km';

/** V108 (FR-108-34): the server writes the reasons, so this reads them there. Each has a Khmer text with the same values. */
const source = readFileSync(resolve(__dirname, '../../../backend/src/main/java/com/visionmapping/excel/ImportReasons.java'), 'utf8');
const reasons = [...source.matchAll(/static final String \w+ = "((?:[^"\\]|\\.)*)";/g)].map((match) => match[1].replaceAll('\\"', '"'));
const valuesIn = (text: string) => [...text.matchAll(/\{\w+\}/g)].map(([name]) => name).sort();

describe('the reasons of the Excel import in Khmer', () => {
  it('finds them', () => expect(reasons.length).toBeGreaterThan(20));

  it.each(reasons)('%s', (reason) => {
    expect(km).toHaveProperty([reason]);
    expect(valuesIn((km as Record<string, string>)[reason])).toEqual(valuesIn(reason));
  });
});
