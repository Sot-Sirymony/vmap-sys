import type { ReactNode } from 'react';
import LinearProgress from '@mui/material/LinearProgress';
import { tr } from '../../i18n/translate';
import { Button } from '../common/Button';
import { summaryOf } from './todayModel';
import { scrollToPart } from '../../utils/scroll';

export type HeroCounts = { toDo: number; late: number; done: number; stuck: number; waiting: number };

const scrollTo = (id: string) => () => scrollToPart(document.getElementById(id));

/**
 * BRD 102.2 (FR-102.2-13 to -15): Orbit's head of Today. It takes the place of
 * the title row and the day summary, with the same figures: each count scrolls
 * to its group. Stuck shows only when something is stuck, as in the summary.
 */
export function TodayHero({ title, date, actions, counts, onTomorrow, onCloseDay }: Readonly<{
  title: string;
  date: string;
  actions?: ReactNode;
  /** Null until the plan has loaded, and for a new person. */
  counts: HeroCounts | null;
  onTomorrow: () => void;
  /** Given in the evening while the day is open. */
  onCloseDay?: () => void;
}>) {
  const rows = counts ? [
    { key: 'toDo', value: counts.toDo, label: tr('to do'), target: 'today-due' },
    { key: 'late', value: counts.late, label: tr('late'), target: 'today-late' },
    { key: 'done', value: counts.done, label: tr('done today'), target: 'today-done' },
    ...(counts.stuck > 0 ? [{ key: 'stuck', value: counts.stuck, label: tr('stuck'), target: 'today-stuck' }] : []),
    { key: 'waiting', value: counts.waiting, label: tr('waiting'), target: 'today-waiting' },
  ] : [];
  const { percent, total } = counts ? summaryOf(counts.late, counts.toDo, counts.done) : { percent: 0, total: 0 };
  return (
    <div className="today-hero" data-testid="today-hero">
      <div className="today-hero__top">
        <div>
          <h1>{title}</h1>
          <p className="today-hero__date">{date}</p>
        </div>
        {actions}
      </div>
      <div className="today-hero__bottom">
        {counts && (
          <ul className="today-hero__counts" aria-live="polite">
            {rows.map((row) => (
              <li key={row.key}>
                <button type="button" className="today-hero__count" onClick={scrollTo(row.target)} disabled={row.value === 0}>
                  <span aria-hidden="true" className={`today-hero__dot today-hero__dot--${row.key}`} />
                  <strong>{row.value}</strong> {row.label}
                </button>
              </li>
            ))}
          </ul>
        )}
        {counts && (
          <div className="today-hero__buttons">
            <Button variant="text" onClick={onTomorrow}>{tr('Tomorrow')}</Button>
            {onCloseDay && <Button variant="text" onClick={onCloseDay}>{tr('Close the day')}</Button>}
          </div>
        )}
      </div>
      {total > 0 && (
        <LinearProgress className="today-hero__progress" variant="determinate" value={percent}
          aria-label={tr('{percent}% of today done', { percent })} />
      )}
    </div>
  );
}
