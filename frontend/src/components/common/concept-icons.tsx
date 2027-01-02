import { forwardRef } from 'react';
import type { LucideIcon, LucideProps } from 'lucide-react';

/**
 * V77 / V77.1 (D-77.1-3, FR-77.1-07): the concept icons, one drawing per idea
 * of the method, used on every screen that shows that idea (sidebar, page
 * headers, cards, the plan tree, Today, the command palette). Drawn as in the
 * approved mocks: 24px grid, 2px round strokes, currentColor. Shaped like
 * lucide icons, so they take the same props. Generic actions (close, edit,
 * more, add, chevrons) stay lucide. The map: docs/uxui-icons.md.
 */
function circle(x: number, y: number, r: number) {
  return `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
}

export function conceptIcon(name: string, d: string): LucideIcon {
  const Icon = forwardRef<SVGSVGElement, LucideProps>(({ size = 24, strokeWidth = 2, color = 'currentColor', ...rest }, ref) => (
    <svg ref={ref} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth}
      strokeLinecap="round" strokeLinejoin="round" focusable="false" data-icon={name} aria-hidden {...rest}>
      <path d={d} />
    </svg>
  ));
  Icon.displayName = `ConceptIcon(${name})`;
  return Icon as LucideIcon;
}

export const TodayIcon = conceptIcon('calendar', 'M3 5h18v16H3zM3 10h18M8 3v4M16 3v4');
export const TasksIcon = conceptIcon('check', 'M4 4h16v16H4zM8 12l3 3 5-6');
export const DashboardIcon = conceptIcon('layout', 'M3 3h8v8H3zM13 3h8v5h-8zM13 10h8v11h-8zM3 13h8v8H3z');
export const CoachIcon = conceptIcon('bot', 'M5 8h14v11H5zM12 4v4M9 13h.01M15 13h.01M2 13h3M19 13h3');
export const VisionAreasIcon = conceptIcon('compass', `${circle(12, 12, 9)}M15.5 8.5l-2 5-5 2 2-5z`);
export const DreamsIcon = conceptIcon('moon', 'M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z');
export const GoalsIcon = conceptIcon('target', circle(12, 12, 9) + circle(12, 12, 5) + circle(12, 12, 1));
export const StepsIcon = conceptIcon('steps', 'M4 20h4v-4h4v-4h4V8h4');
export const VisionMapIcon = conceptIcon('network', 'M10 3h4v4h-4zM3 17h4v4H3zM17 17h4v4h-4zM12 7v5M5 17v-5h14v5');
export const BuildPlanIcon = conceptIcon('hammer', 'M14 4l6 6-3 3-6-6zM11 7l-8 8 3 3 8-8');
export const ChecklistIcon = conceptIcon('list', 'M10 6h11M10 12h11M10 18h11M3 6l1 1 2-2M3 12l1 1 2-2M3 18l1 1 2-2');
export const ObstaclesIcon = conceptIcon('cone', 'M9 4h6l4 16H5zM7 12h10M3 20h18');
export const HelpersIcon = conceptIcon('lifebuoy', `${circle(12, 12, 9)}${circle(12, 12, 4)}M6 6l3 3M15 15l3 3M18 6l-3 3M9 15l-3 3`);
export const PartnersIcon = conceptIcon('handshake', 'M3 11l4-4 5 3 5-3 4 4-9 8zM9 13l3 2');
export const RequestsIcon = conceptIcon('send', 'M22 2L11 13M22 2l-7 20-4-9-9-4z');
export const WeeklyReviewIcon = conceptIcon('clipboard', 'M8 4h8v3H8zM6 5H5v16h14V5h-1M9 12h6M9 16h4');
export const MonthlyReviewIcon = conceptIcon('calrange', 'M3 5h18v16H3zM3 10h18M7 14h10M7 18h6');
export const StreamlineIcon = conceptIcon('scissors', `${circle(6, 6, 3)}${circle(6, 18, 3)}M8.5 7.5L20 17M8.5 16.5L20 7`);
export const InsightsIcon = conceptIcon('bulb', 'M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5V16h8v-2.5A6 6 0 0 0 12 3z');
export const JournalIcon = conceptIcon('book', 'M4 4h6a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4zM20 4h-6a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h6z');
export const DailyLogIcon = conceptIcon('sunrise', 'M3 18h18M7 18a5 5 0 0 1 10 0M12 4v5M9 7l3-3 3 3M4 12l1.5 1M20 12l-1.5 1');
export const VersesIcon = conceptIcon('bookmark', 'M6 3h12v18l-6-4-6 4z');
export const CharacterIcon = conceptIcon('heart', 'M12 20s-8-5-8-11a4 4 0 0 1 8-1a4 4 0 0 1 8 1c0 6-8 11-8 11z');
export const RelationshipIcon = conceptIcon('users', `${circle(8, 8, 3)}M2 20c0-3 3-5 6-5s6 2 6 5M15 5a3 3 0 0 1 0 6M17 15c3 0 5 2 5 5`);
export const ProfileIcon = conceptIcon('usercheck', `${circle(8, 8, 3)}M2 20c0-3 3-5 6-5s6 2 6 5M15 12l2 2 4-4`);
export const SessionPathIcon = conceptIcon('grad', 'M2 9l10-5 10 5-10 5zM6 11v5c3 2 9 2 12 0v-5');
export const StrengthsIcon = conceptIcon('scale', 'M12 3v18M7 21h10M5 7h14M5 7l-3 7h6zM19 7l-3 7h6z');
export const SetbacksIcon = conceptIcon('rotate', 'M3 12a9 9 0 1 0 3-6.7M3 4v5h5');
export const WorkStyleIcon = conceptIcon('finger', 'M12 3a8 8 0 0 0-8 8v2M20 11a8 8 0 0 0-4-7M8 11a4 4 0 0 1 8 0v3M12 11v9M8 15v3M16 16v3');
export const ChainAssessmentIcon = conceptIcon('gauge', 'M3 15a9 9 0 0 1 18 0M12 15l4-5');
export const ChainPlansIcon = conceptIcon('link', 'M9 15l6-6M10 6l1-1a4 4 0 0 1 6 6l-1 1M14 18l-1 1a4 4 0 0 1-6-6l1-1');
export const CriticismIcon = conceptIcon('msg', 'M4 4h16v12H8l-4 4zM12 8v3M12 13h.01');
export const PassionIcon = conceptIcon('flame', 'M12 3c3 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-5 3-6c0 2 1 3 2 3c0-3-1-5 1-8z');
// V134: a card with a person on it.
export const MySituationIcon = conceptIcon('idcard', `M3 5h18v14H3z${circle(9, 11, 2)}M6 16c0-2 1-3 3-3s3 1 3 3M15 10h3M15 14h3`);
export const MyPlanIcon = conceptIcon('map', 'M9 4l6 2 6-2v16l-6 2-6-2-6 2V6zM9 4v16M15 6v16');
export const SearchIcon = conceptIcon('search', 'M4 11a7 7 0 1 0 14 0a7 7 0 1 0-14 0M20 20l-4-4');
export const ChevronIcon = conceptIcon('chevron', 'M6 9l6 6 6-6');
export const CustomiseIcon = conceptIcon('sliders', 'M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1M15 4v4M9 10v4M17 16v4');
export const MoreIcon = conceptIcon('menu', 'M4 6h16M4 12h16M4 18h16');
