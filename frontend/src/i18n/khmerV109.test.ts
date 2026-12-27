import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { interfaceText } from './khmerV71.test';
import { km } from './km';

/** V109 (BRD V109.0.0, NFR-109-07): every screen V109 changed has a Khmer entry for every string. */
const CHANGED = [
  'components/common/BoardCapNote.tsx',
  'components/partners/ContactLogCard.tsx',
  'components/partners/PersonHistory.tsx',
  'components/partners/personPage.ts',
  'components/communication/CommunicationListHelpers.tsx',
  'components/communication/CommunicationHelpers.tsx',
  'components/communication/FollowUpsDueTab.tsx',
  'components/forms/HelperForm.tsx',
  'components/partners/PartnerFormFields.tsx',
  'components/support/LinkPartnerControl.tsx',
  'components/support/StoryPanel.tsx',
  'components/support/SupportRecordView.tsx',
  'components/who-can-help/AddWhoCanHelpDialog.tsx',
  'components/who-can-help/personHelpStatus.ts',
  'pages/WhoCanHelpPage.tsx',
  'pages/PartnerDetailPage.tsx',
  'pages/CommunicationBuilderPage.tsx',
  'pages/HelpersPage.tsx',
  'pages/PartnersPage.tsx',
];

describe('V109 Khmer entries (NFR-109-07)', () => {
  it.each(CHANGED)('%s has a Khmer entry for every string', (file) => {
    const source = readFileSync(resolve(__dirname, '..', file), 'utf8');
    expect(interfaceText(source).filter((text) => !(text in km))).toEqual([]);
  });

  // FR-109-29, BO-109-5: the pages in scope say person and resource. Khmer: មនុស្ស and ធនធាន.
  it.each(CHANGED)('%s says neither partner nor helper, in either language', (file) => {
    const texts = interfaceText(readFileSync(resolve(__dirname, '..', file), 'utf8'));
    const bare = (text: string) => text.replace(/\{\w+\}/g, '');
    expect(texts.filter((text) => /\b(partner|helper)s?\b/i.test(bare(text)))).toEqual([]);
    expect(texts.filter((text) => /ដៃគូ|អ្នកជួយ/.test(km[text as keyof typeof km] ?? ''))).toEqual([]);
  });

  it('lists every V109 draft for the Khmer reviewer', () => {
    const block = readFileSync(resolve(__dirname, 'km.ts'), 'utf8').split('// V109 ').slice(1).map((part) => part.split('\n  // V')[0]).join('\n');
    const csv = readFileSync(resolve(__dirname, '../../../docs/km-review-v109.csv'), 'utf8');
    const keys = [...block.matchAll(/^ {2}'(.+?)': '/gm)].map((match) => match[1].replaceAll("\\'", "'"));
    expect(keys.length).toBeGreaterThan(5);
    expect(keys.filter((key) => !csv.includes(`"${key.replaceAll('"', '""')}"`))).toEqual([]);
  });
});
