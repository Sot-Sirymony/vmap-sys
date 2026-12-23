import useMediaQuery from '@mui/material/useMediaQuery';

/** V89: the phone (under 600 px), as in V86. */
export const PHONE_QUERY = '(max-width:599.95px)';
/** V89: a phone or a tablet (under 900 px), where the bottom bar replaces the sidebar. */
export const COMPACT_QUERY = '(max-width:899.95px)';
/** V89 (FR-89-26): a phone, a tablet, or any screen whose main pointer is a finger. */
export const TOUCH_QUERY = '(max-width:899.95px), (pointer: coarse)';

export function useIsPhone(): boolean {
  return useMediaQuery(PHONE_QUERY);
}

export function useIsCompact(): boolean {
  return useMediaQuery(COMPACT_QUERY);
}

export function useIsTouchLayout(): boolean {
  return useMediaQuery(TOUCH_QUERY);
}
