/**
 * Reader display preferences: theme, text size and verse layout.
 * Applied as attributes / custom properties on <html> so plain CSS can react,
 * and stored in localStorage (same mechanism the language detector uses).
 */

const STORAGE_KEY = 'reader-settings'

export const THEMES = ['auto', 'light', 'sepia', 'dark']
export const TEXT_SCALES = [0.85, 0.925, 1, 1.125, 1.25, 1.4]
export const DEFAULT_TEXT_STEP = 2
export const VERSE_LAYOUTS = ['paragraph', 'lines']

export const DEFAULT_SETTINGS = {
  theme: 'auto',
  textStep: DEFAULT_TEXT_STEP,
  verseLayout: 'paragraph',
}

const THEME_COLORS = {
  light: '#8a2c3b',
  sepia: '#eadfc8',
  dark: '#151210',
}

const sanitize = (raw) => {
  const settings = { ...DEFAULT_SETTINGS }
  if (!raw || typeof raw !== 'object') return settings
  if (THEMES.includes(raw.theme)) settings.theme = raw.theme
  if (Number.isInteger(raw.textStep) && raw.textStep >= 0 && raw.textStep < TEXT_SCALES.length) {
    settings.textStep = raw.textStep
  }
  if (VERSE_LAYOUTS.includes(raw.verseLayout)) settings.verseLayout = raw.verseLayout
  return settings
}

export const loadReaderSettings = () => {
  try {
    return sanitize(JSON.parse(window.localStorage.getItem(STORAGE_KEY)))
  } catch (e) {
    return { ...DEFAULT_SETTINGS }
  }
}

export const saveReaderSettings = (settings) => {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
  } catch (e) {
    // Storage unavailable (private mode etc.): settings just last for this visit
  }
}

const prefersDark = () =>
  typeof window.matchMedia === 'function' && window.matchMedia('(prefers-color-scheme: dark)').matches

/** Resolve "auto" to the theme that is actually shown */
export const resolveTheme = (theme) => {
  if (theme === 'auto') return prefersDark() ? 'dark' : 'light'
  return theme
}

export const applyReaderSettings = (settings) => {
  const root = document.documentElement
  const theme = resolveTheme(settings.theme)

  root.dataset.theme = theme
  root.dataset.verseLayout = settings.verseLayout
  root.style.setProperty('--reader-scale', String(TEXT_SCALES[settings.textStep]))

  document.querySelectorAll('meta[name="theme-color"]').forEach(meta => {
    meta.removeAttribute('media')
    meta.setAttribute('content', THEME_COLORS[theme])
  })
}

/** Re-apply when the OS colour scheme changes. Returns an unsubscribe function. */
export const watchSystemTheme = (onChange) => {
  if (typeof window.matchMedia !== 'function') return () => {}
  const query = window.matchMedia('(prefers-color-scheme: dark)')
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}
