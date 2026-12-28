import { useEffect } from 'react';
import { useReach } from '../api/reach';
import { useBanner } from '../context/BannerContext';
import { tr } from '../i18n/translate';

const REACH_BANNER = 'reach';

/** V118 (FR-118-17): the line at the top while VMS does not answer, and for a moment when it is back. */
export function useReachBanner() {
  const reach = useReach();
  const { showBanner, clearBanner } = useBanner();
  useEffect(() => {
    if (reach === 'here') {
      clearBanner(REACH_BANNER);
    } else if (navigator.onLine) {
      // Without a network the line of the offline banner says enough.
      showBanner(reach === 'away'
        ? { id: REACH_BANNER, tone: 'warning', message: tr('VMS cannot be reached. Changes are not saved until it is back.'), dismissible: false }
        : { id: REACH_BANNER, tone: 'success', message: tr('You are connected again.'), dismissible: false });
    }
  }, [reach, showBanner, clearBanner]);
}
