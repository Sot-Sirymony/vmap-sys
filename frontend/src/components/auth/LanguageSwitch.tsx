import { useState } from 'react';
import { useI18n, type Language } from '../../i18n/I18nContext';
import { translate } from '../../i18n/translate';

const LANGUAGES: { code: Language; name: string }[] = [{ code: 'en', name: 'English' }, { code: 'km', name: 'ខ្មែរ' }];
const NOT_LOADED = 'The Khmer texts could not be loaded. Check your connection and try again.';

/**
 * V114 (FR-114-01, FR-114-02): English and ខ្មែរ, in the same place on every page before sign-in and on Allow Claude.
 * A press changes the open page and keeps what is typed; password and code fields empty themselves (AuthField).
 */
export function LanguageSwitch() {
  const { language, changeHere, t } = useI18n();
  const [failed, setFailed] = useState(false);

  async function choose(next: Language) {
    setFailed(false);
    if (next !== language) setFailed(!(await changeHere(next)));
  }

  return (
    <>
      <div className="language-switch" role="group" aria-label={t('Language')}>
        {LANGUAGES.map(({ code, name }) => (
          <button key={code} type="button" lang={code} aria-pressed={language === code} onClick={() => void choose(code)}>
            {name}
          </button>
        ))}
      </div>
      {failed && <p className="language-switch-problem" role="alert" lang="km">{translate('km', NOT_LOADED)}</p>}
    </>
  );
}
