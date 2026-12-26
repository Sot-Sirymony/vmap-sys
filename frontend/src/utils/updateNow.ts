import { tr } from '../i18n/translate';
import { reloadNow } from './release';
import { hasUnsavedWork } from './unsavedWork';

/** The Update button (FR-100-10): asks first when a form is open or text is not saved. */
export function updateNow() {
  if (!hasUnsavedWork() || window.confirm(tr('Text you have not saved will be lost. Update now?'))) {
    reloadNow();
  }
}
