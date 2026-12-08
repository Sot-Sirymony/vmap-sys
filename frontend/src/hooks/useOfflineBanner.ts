import { useEffect } from 'react';
import { useBanner } from '../context/BannerContext';
import { tr } from '../i18n/translate';

const OFFLINE_BANNER = 'offline';

/** BRD 41 §5.3: the first system banner — the device has lost its connection. */
export function useOfflineBanner() {
  const { showBanner, clearBanner } = useBanner();
  useEffect(() => {
    const update = () => {
      if (navigator.onLine === false) {
        showBanner({
          id: OFFLINE_BANNER,
          tone: 'warning',
          message: tr('You are offline. Changes will not be saved until the connection is back.'),
          dismissible: false,
        });
      } else {
        clearBanner(OFFLINE_BANNER);
      }
    };
    update();
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, [showBanner, clearBanner]);
}
