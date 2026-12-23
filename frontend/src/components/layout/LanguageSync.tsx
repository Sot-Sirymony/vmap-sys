import { useEffect } from 'react';
import { saveAccountLanguage } from '../../api/accountApi';
import { useAuth } from '../../context/AuthContext';
import { useI18n } from '../../i18n/I18nContext';
import { languageToSave, markLanguageSaved } from '../../i18n/languageChoice';

/** V87 (FR-87-01): saves the language chosen in this browser to the account, so reminders use it. Shows nothing. */
export function LanguageSync() {
  const { token, user } = useAuth();
  const { language } = useI18n();
  const userId = user?.id;
  const signedIn = Boolean(token);

  useEffect(() => {
    if (!token || !userId) return;
    const save = languageToSave(userId);
    if (!save) return;
    saveAccountLanguage(token, save.language, save.onlyIfNone)
      .then(() => markLanguageSaved(userId, save.language))
      .catch(() => {
        // The app works in the chosen language anyway; the next visit tries again.
      });
    // A renewed token is not a new visit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signedIn, userId, language]);

  return null;
}
