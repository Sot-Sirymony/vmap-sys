import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

/**
 * BRD 41 §5.3 — banners: full-width notices pinned to the top of the page for
 * system-level matters only (offline, maintenance, AI budget used up, account
 * warnings). One at a time: the most recent wins. Not for form errors.
 */
export type Banner = {
  id: string;
  tone: 'warning' | 'error' | 'success';
  message: string;
  action?: { label: string; onClick: () => void };
  /** Whether the person may close it. Offline, for example, closes itself. */
  dismissible?: boolean;
};

type BannerContextValue = {
  banner: Banner | null;
  showBanner: (banner: Banner) => void;
  clearBanner: (id: string) => void;
};

const BannerContext = createContext<BannerContextValue>({ banner: null, showBanner: () => undefined, clearBanner: () => undefined });

export function BannerProvider({ children }: { children: ReactNode }) {
  const [banner, setBanner] = useState<Banner | null>(null);
  const showBanner = useCallback((next: Banner) => setBanner(next), []);
  const clearBanner = useCallback((id: string) => setBanner((current) => (current?.id === id ? null : current)), []);
  const value = useMemo(() => ({ banner, showBanner, clearBanner }), [banner, showBanner, clearBanner]);
  return <BannerContext.Provider value={value}>{children}</BannerContext.Provider>;
}

export function useBanner() {
  return useContext(BannerContext);
}
