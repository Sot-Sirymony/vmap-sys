import type { ReactNode } from 'react';
import { AlarmClock, Ban, CircleCheck, CircleDashed, Hourglass } from 'lucide-react';
import LinearProgress from '@mui/material/LinearProgress';
import { tr } from '../../i18n/translate';
import { Button } from '../common/Button';
import { summaryOf, type DayFilter } from './todayModel';
import { ICON_SIZE } from '../../design/sizes';

export type HeroCounts = Record<DayFilter, number>;

const INDICATORS = [
  { key: 'toDo', label: 'to do', Icon: CircleDashed },
  { key: 'late', label: 'late', Icon: AlarmClock },
  { key: 'done', label: 'done today', Icon: CircleCheck },
  { key: 'stuck', label: 'stuck', Icon: Ban },
  { key: 'waiting', label: 'waiting', Icon: Hourglass },
] as const;

/**
 * BRD 131 (FR-131-08 to -10), from BRD 102.2: the head of Today. The title,
 * date, Customise Today, Tomorrow and the five indicators, which always show,
 * a zero as 0. A press shows only that group; a second press shows all. The
 * navy banner is the Modern and Orbit styles' (D-131-2); the others have the
 * same parts without it.
 */
export function TodayHero({ banner, scene, title, date, actions, counts, filter, onFilter, onTomorrow, onCloseDay }: Readonly<{
  banner: boolean;
  /** BRD V146 (FR-146-23, D-146-10): on the open landscape a greeting is the heading, with the page's name above it and the time after the date. */
  scene?: { greeting: string; time: string };
  title: string;
  date: string;
  actions?: ReactNode;
  /** Null until the plan has loaded, and for a new person. */
  counts: HeroCounts | null;
  filter: DayFilter | null;
  onFilter: (filter: DayFilter | null) => void;
  onTomorrow: () => void;
  /** Given in the evening while the day is open. */
  onCloseDay?: () => void;
}>) {
  const { percent, total } = counts ? summaryOf(counts.late, counts.toDo, counts.done) : { percent: 0, total: 0 };
  return (
    <div className={`today-hero${banner ? '' : ' today-hero--plain'}${scene ? ' today-hero--scene' : ''}`} data-testid="today-hero">
      <div className="today-hero__top">
        <div className="today-hero__words">
          {scene && <p className="today-hero__page">{title}</p>}
          <h1>{scene ? scene.greeting : title}</h1>
          <p className="today-hero__date">{scene ? `${date} · ${scene.time}` : date}</p>
        </div>
        <div className="today-hero__buttons">
          {counts && <Button variant="text" onClick={onTomorrow}>{tr('Tomorrow')}</Button>}
          {counts && onCloseDay && <Button variant="text" onClick={onCloseDay}>{tr('Close the day')}</Button>}
          {actions}
        </div>
      </div>
      <div className="today-hero__bottom">
        {counts && (
          <ul className="today-hero__counts" data-testid="day-summary" aria-live="polite">
            {INDICATORS.map(({ key, label, Icon }) => (
              <li key={key}>
                <button type="button" className="today-hero__count" aria-pressed={filter === key}
                  onClick={() => onFilter(filter === key ? null : key)}>
                  <span aria-hidden="true" className={`today-hero__icon today-hero__icon--${key}`}><Icon size={ICON_SIZE.nav} /></span>
                  <strong>{counts[key]}</strong> {tr(label)}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {total > 0 && (
        <LinearProgress className="today-hero__progress" variant="determinate" value={percent}
          aria-label={tr('{percent}% of today done', { percent })} />
      )}
    </div>
  );
}
