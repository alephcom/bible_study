import { useState, useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import {
  THEMES,
  TEXT_SCALES,
  DEFAULT_TEXT_STEP,
  loadReaderSettings,
  saveReaderSettings,
  applyReaderSettings,
  watchSystemTheme,
} from '../../utils/readerSettings'
import './ReaderControls.css'

function ReaderControls() {
  const { t } = useTranslation()
  const [settings, setSettings] = useState(loadReaderSettings)
  const [open, setOpen] = useState(false)
  const containerRef = useRef(null)

  // Apply on every change, and follow the OS scheme while the theme is "auto"
  useEffect(() => {
    applyReaderSettings(settings)
    if (settings.theme !== 'auto') return undefined
    return watchSystemTheme(() => applyReaderSettings(settings))
  }, [settings])

  // Close on outside click or Escape
  useEffect(() => {
    if (!open) return undefined

    const handlePointer = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false)
      }
    }
    const handleKey = (e) => {
      if (e.key === 'Escape') setOpen(false)
    }

    document.addEventListener('pointerdown', handlePointer)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('pointerdown', handlePointer)
      document.removeEventListener('keydown', handleKey)
    }
  }, [open])

  const update = (changes) => {
    setSettings(current => {
      const next = { ...current, ...changes }
      saveReaderSettings(next)
      return next
    })
  }

  const themeLabels = {
    auto: t('reader.themeAuto'),
    light: t('reader.themeLight'),
    sepia: t('reader.themeSepia'),
    dark: t('reader.themeDark'),
  }

  const scalePercent = Math.round(TEXT_SCALES[settings.textStep] * 100)

  return (
    <div className="reader-controls" ref={containerRef}>
      <button
        type="button"
        className={`reader-controls-toggle ${open ? 'open' : ''}`}
        onClick={() => setOpen(o => !o)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={t('reader.settings')}
        title={t('reader.settings')}
      >
        <span className="reader-controls-toggle-small" aria-hidden="true">A</span>
        <span className="reader-controls-toggle-large" aria-hidden="true">A</span>
      </button>

      {open && (
        <div className="reader-controls-panel" role="dialog" aria-label={t('reader.settings')}>
          <div className="reader-controls-group">
            <span className="reader-controls-label">{t('reader.textSize')}</span>
            <div className="reader-controls-stepper">
              <button
                type="button"
                className="reader-controls-step reader-controls-step-small"
                onClick={() => update({ textStep: settings.textStep - 1 })}
                disabled={settings.textStep <= 0}
                aria-label={t('reader.decrease')}
                title={t('reader.decrease')}
              >
                A
              </button>
              <button
                type="button"
                className="reader-controls-step-value"
                onClick={() => update({ textStep: DEFAULT_TEXT_STEP })}
                aria-live="polite"
              >
                {scalePercent}%
              </button>
              <button
                type="button"
                className="reader-controls-step reader-controls-step-large"
                onClick={() => update({ textStep: settings.textStep + 1 })}
                disabled={settings.textStep >= TEXT_SCALES.length - 1}
                aria-label={t('reader.increase')}
                title={t('reader.increase')}
              >
                A
              </button>
            </div>
          </div>

          <div className="reader-controls-group">
            <span className="reader-controls-label">{t('reader.layout')}</span>
            <div className="reader-controls-segment" role="radiogroup" aria-label={t('reader.layout')}>
              <button
                type="button"
                role="radio"
                aria-checked={settings.verseLayout === 'paragraph'}
                className={settings.verseLayout === 'paragraph' ? 'active' : ''}
                onClick={() => update({ verseLayout: 'paragraph' })}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 10h16M4 14h16M4 18h10" /></svg>
                {t('reader.paragraph')}
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={settings.verseLayout === 'lines'}
                className={settings.verseLayout === 'lines' ? 'active' : ''}
                onClick={() => update({ verseLayout: 'lines' })}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01" /></svg>
                {t('reader.verseByVerse')}
              </button>
            </div>
          </div>

          <div className="reader-controls-group">
            <span className="reader-controls-label">{t('reader.theme')}</span>
            <div className="reader-controls-themes" role="radiogroup" aria-label={t('reader.theme')}>
              {THEMES.map(theme => (
                <button
                  key={theme}
                  type="button"
                  role="radio"
                  aria-checked={settings.theme === theme}
                  className={`reader-controls-theme ${settings.theme === theme ? 'active' : ''}`}
                  onClick={() => update({ theme })}
                >
                  <span className={`reader-controls-swatch swatch-${theme}`} aria-hidden="true">Aa</span>
                  <span>{themeLabels[theme]}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default ReaderControls
