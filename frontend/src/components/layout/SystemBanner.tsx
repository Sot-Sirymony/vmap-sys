import { CircleAlert, CircleCheck, TriangleAlert, X } from 'lucide-react';
import { useBanner } from '../../context/BannerContext';
import { ICON_SIZE } from '../../design/sizes';
import { tr } from '../../i18n/translate';

const TONE_ICONS = { warning: TriangleAlert, error: CircleAlert, success: CircleCheck } as const;

/** The banner itself, rendered once at the top of the app layout. */
export function SystemBanner() {
  const { banner, clearBanner } = useBanner();
  if (!banner) {
    return null;
  }
  const Icon = TONE_ICONS[banner.tone];
  return (
    <div className={`system-banner system-banner--${banner.tone}`} role={banner.tone === 'error' ? 'alert' : 'status'}>
      <Icon size={ICON_SIZE.control} aria-hidden />
      <span className="system-banner-message">{banner.message}</span>
      {banner.action && (
        <button type="button" className="system-banner-action" onClick={banner.action.onClick}>{banner.action.label}</button>
      )}
      {banner.dismissible !== false && (
        <button type="button" className="system-banner-close" aria-label={tr('Dismiss')} onClick={() => clearBanner(banner.id)}>
          <X size={ICON_SIZE.inline} aria-hidden />
        </button>
      )}
    </div>
  );
}
