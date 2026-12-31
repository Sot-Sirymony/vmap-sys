import { Ban, CalendarDays, CircleAlert, CircleCheck, CircleDashed, ClockAlert, LayoutGrid, MessageCircleQuestionMark, MessagesSquare, SquareCheckBig, TriangleAlert, UserRoundSearch } from 'lucide-react';
import { DreamsIcon, PartnersIcon, RequestsIcon } from './concept-icons';

/** V143 (BRD 143, 6.3): the icon of each tag above a list. The total of a page has the page's concept icon. */
export const SUMMARY_ICONS = {
  /** D-143-5: the grid of the sample, on this button only. */
  visionAreas: LayoutGrid,
  withoutDreams: DreamsIcon,
  active: CircleCheck,
  overdue: ClockAlert,
  blocked: Ban,
  completed: SquareCheckBig,
  open: CircleAlert,
  noTasks: CircleAlert,
  unplaced: CircleDashed,
  toAsk: MessageCircleQuestionMark,
  identified: UserRoundSearch,
  critical: TriangleAlert,
  asked: RequestsIcon,
  helping: PartnersIcon,
  inTalks: MessagesSquare,
  dueThisWeek: CalendarDays,
} as const;
