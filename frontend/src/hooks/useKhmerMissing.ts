import { useEffect } from 'react';
import { useToast } from '../context/ToastContext';
import { loadKhmerTexts } from '../i18n/khmerTexts';
import { khmerCouldNotLoad, translate } from '../i18n/translate';
import { updateNow } from '../utils/updateNow';

/**
 * V100 (FR-100-14): says, in the language that was chosen, that the app opened
 * in English because the Khmer texts could not be loaded. Try again loads them
 * and opens the page again in Khmer; the choice itself was never changed.
 */
export function useKhmerMissing() {
  const { showToast } = useToast();
  useEffect(() => {
    if (!khmerCouldNotLoad()) return;
    const say = () => showToast(translate('km', 'The Khmer texts could not be loaded, so Vision Map opened in English.'), {
      kind: 'warning',
      action: { label: translate('km', 'Try again'), onClick: () => { loadKhmerTexts().then(updateNow, say); } },
    });
    say();
  }, [showToast]);
}
