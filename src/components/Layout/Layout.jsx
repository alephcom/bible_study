import { useTranslation } from 'react-i18next'
import CookieConsent from '../CookieConsent/CookieConsent'
import ReaderControls from '../ReaderControls/ReaderControls'
import LanguageSwitcher from '../LanguageSwitcher/LanguageSwitcher'
import './Layout.css'

function Logo() {
  return (
    <svg className="layout-logo" viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="14" fill="currentColor" />
      <path
        d="M32 18c-4-3-10-4-16-3v30c6-1 12 0 16 3 4-3 10-4 16-3V15c-6-1-12 0-16 3z"
        fill="none"
        stroke="var(--text-on-primary)"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <path d="M32 18v30" stroke="var(--text-on-primary)" strokeWidth="3.5" />
      <path d="M40 8v14l3-2.5 3 2.5V8" fill="var(--gold)" />
    </svg>
  )
}

function Layout({ children }) {
  const { t } = useTranslation()

  return (
    <div className="layout">
      <header className="layout-header">
        <div className="layout-header-inner">
          <a href="/" className="layout-brand">
            <Logo />
            <span className="layout-title">{t('app.title')}</span>
          </a>
          <LanguageSwitcher />
          <ReaderControls />
        </div>
      </header>
      <main className="layout-main">
        {children}
      </main>
      <footer className="layout-footer">
        <p>
          <span>{t('app.footer.poweredBy')}</span>
          <span className="layout-footer-sep" aria-hidden="true">·</span>
          <a
            href="https://github.com/alephcom/bible_study"
            target="_blank"
            rel="noopener noreferrer"
            className="footer-link"
          >
            {t('app.footer.githubRepo')}
          </a>
        </p>
      </footer>
      <CookieConsent />
    </div>
  )
}

export default Layout
