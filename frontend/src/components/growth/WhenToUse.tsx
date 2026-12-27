import { useState } from 'react';
import Typography from '@mui/material/Typography';
import { useI18n } from '../../i18n/I18nContext';
import { Disclosure } from '../common/Disclosure';

/** V107 (FR-107-35): for each learning and growth page, when it is for, how long it takes and what comes after. */
export const WHEN_TO_USE = {
  modules: 'Use this when you want to learn the method, one lesson at a time. A lesson takes about ten minutes, and its action step a little more. After one lesson, the next one opens.',
  'profile-assessment': 'Use this at the start, and again after 90 days. It takes about two minutes. After it, go on with your lessons and compare the results over time.',
  strengths: 'Use this when a dream is chosen and you want to know what you still lack for it. It takes about fifteen minutes. After it, find a helper or a next step for each gap.',
  setbacks: 'Use this soon after something did not work. It takes about five minutes. After it, put your next try in your plan.',
  'work-style': 'Use this before you look for partners. It takes about five minutes. After it, look for people who are strong where you are not.',
  assessment: 'Use this when you feel stuck and want to know why. The quick check takes about one minute, the full check about five. After it, work on your focus barrier in Chain Plans.',
  'chain-plans': 'Use this once a week, after a full check. It takes a few minutes: choose one small action for your focus barrier. When the full check opens again, see if the score has changed.',
  'criticism-log': 'Use this when someone criticises you or your work. It takes about three minutes. After it, make the change you planned and tick it here.',
  'passion-check': 'Use this once a week. It takes less than a minute. When your energy for a dream stays low, read again why the dream matters.',
  'character-log': 'Use this when you showed a good quality, or missed a chance to. It takes about two minutes. Read your entries again when you look back on your month.',
  'relationship-log': 'Use this when something was hard between you and another person. It takes about two minutes. After it, take one step to put it right, and mark it resolved when it is.',
  verses: 'Use this when a verse speaks to you and you want to keep it. It takes about two minutes. After it, come back when you need it in that part of your life.',
  journal: 'Use this when a fear holds you back. It takes about five minutes. After it, put the smallest safe test in your plan and write what really happened.',
} as const;

export type WhenToUsePage = keyof typeof WHEN_TO_USE;

export function WhenToUse({ page }: Readonly<{ page: WhenToUsePage }>) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  return (
    <Disclosure label={t('When do I use this?')} open={open} onToggle={setOpen} className="when-to-use">
      <Typography variant="body2" className="field-full">{t(WHEN_TO_USE[page])}</Typography>
    </Disclosure>
  );
}
