import { useTranslation } from 'react-i18next'
import { LANGUAGES } from '../../i18n/config'
import './LanguageSwitcher.css'

/**
 * Compact language menu: a globe-and-code pill with the native <select>
 * laid invisibly over it, so it stays small in the header while keeping
 * the platform's own picker and keyboard behaviour.
 */
function LanguageSwitcher() {
  const { t, i18n } = useTranslation()
  const current = i18n.resolvedLanguage || 'en'

  return (
    <label className="language-switcher" title={t('app.language')}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
      </svg>
      <span className="language-switcher-code" aria-hidden="true">{current}</span>
      <select
        value={current}
        onChange={(e) => i18n.changeLanguage(e.target.value)}
        aria-label={t('app.language')}
      >
        {LANGUAGES.map(([code, name]) => (
          <option key={code} value={code} lang={code}>{name}</option>
        ))}
      </select>
    </label>
  )
}

export default LanguageSwitcher
