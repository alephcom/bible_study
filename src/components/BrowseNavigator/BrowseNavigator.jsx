import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { cleanLabel } from '../../utils/formatters'
import './BrowseNavigator.css'

/**
 * Book and chapter navigation for the Browse tab.
 * The book and chapter buttons open a grid picker (books grouped by
 * testament, then chapter numbers) in place of long dropdown lists.
 */
function BrowseNavigator({
  books,
  selectedBook,
  selectedChapter,
  loading = false,
  onSelect,
  onPreviousBook,
  onNextBook,
  onPreviousChapter,
  onNextChapter,
}) {
  const { t } = useTranslation()
  const [mode, setMode] = useState(null) // null | 'book' | 'chapter'
  const [pendingBook, setPendingBook] = useState(null)

  const oldTestament = books.filter(b => b.id <= 39)
  const newTestament = books.filter(b => b.id > 39 && b.id <= 66)

  const currentBookIndex = selectedBook ? books.findIndex(b => b.id === selectedBook.id) : -1
  const isFirstBook = currentBookIndex === 0
  const isLastBook = currentBookIndex === books.length - 1
  const unavailable = loading || books.length === 0

  // Escape closes the picker
  useEffect(() => {
    if (!mode) return undefined
    const handleKey = (e) => {
      if (e.key === 'Escape') setMode(null)
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [mode])

  const toggle = (nextMode) => {
    if (mode === nextMode) {
      setMode(null)
      return
    }
    setPendingBook(nextMode === 'chapter' ? selectedBook : null)
    setMode(nextMode)
  }

  const chooseBook = (book) => {
    if (book.chapters <= 1) {
      onSelect(book, 1)
      setMode(null)
      return
    }
    setPendingBook(book)
    setMode('chapter')
  }

  const chooseChapter = (chapter) => {
    onSelect(pendingBook, chapter)
    setMode(null)
  }

  const renderBooks = (label, list) => list.length > 0 && (
    <section className="browse-picker-section">
      <h3 className="browse-picker-heading">{label}</h3>
      <div className="browse-picker-books">
        {list.map(book => (
          <button
            key={book.id}
            type="button"
            className={`browse-picker-book ${selectedBook?.id === book.id ? 'current' : ''}`}
            aria-current={selectedBook?.id === book.id ? 'true' : undefined}
            onClick={() => chooseBook(book)}
            dir="auto"
          >
            {book.name}
          </button>
        ))}
      </div>
    </section>
  )

  return (
    <>
      <div className="browse-selectors">
        <div className="browser-selector-group">
          <span className="browser-selector-label" id="browse-book-label">{cleanLabel(t('browse.book'))}</span>
          <div className="book-navigation">
            <button
              type="button"
              onClick={onPreviousBook}
              disabled={unavailable || isFirstBook}
              className="book-nav-button"
              title={t('browse.previousBook')}
              aria-label={t('browse.previousBook')}
            >
              <span className="nav-arrow" aria-hidden="true">«</span>
            </button>
            <button
              type="button"
              className={`browser-select ${mode === 'book' ? 'open' : ''}`}
              onClick={() => toggle('book')}
              disabled={unavailable}
              aria-expanded={mode === 'book'}
              aria-labelledby="browse-book-label browse-book-value"
            >
              <span id="browse-book-value" dir="auto">{selectedBook?.name || t('browse.selectBook')}</span>
            </button>
            <button
              type="button"
              onClick={onNextBook}
              disabled={unavailable || isLastBook}
              className="book-nav-button"
              title={t('browse.nextBook')}
              aria-label={t('browse.nextBook')}
            >
              <span className="nav-arrow" aria-hidden="true">»</span>
            </button>
          </div>
        </div>

        {selectedBook && (
          <div className="browser-selector-group">
            <span className="browser-selector-label" id="browse-chapter-label">{cleanLabel(t('browse.chapter'))}</span>
            <div className="chapter-navigation">
              <button
                type="button"
                onClick={onPreviousChapter}
                disabled={selectedChapter <= 1 && isFirstBook}
                className="chapter-nav-button"
                title={t('browse.previousChapter')}
                aria-label={t('browse.previousChapter')}
              >
                <span className="nav-arrow" aria-hidden="true">‹</span>
              </button>
              <button
                type="button"
                className={`browser-select ${mode === 'chapter' ? 'open' : ''}`}
                onClick={() => toggle('chapter')}
                aria-expanded={mode === 'chapter'}
                aria-labelledby="browse-chapter-label browse-chapter-value"
              >
                <span id="browse-chapter-value">{selectedChapter}</span>
              </button>
              <button
                type="button"
                onClick={onNextChapter}
                disabled={selectedChapter >= selectedBook.chapters && isLastBook}
                className="chapter-nav-button"
                title={t('browse.nextChapter')}
                aria-label={t('browse.nextChapter')}
              >
                <span className="nav-arrow" aria-hidden="true">›</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {mode === 'book' && (
        <div className="browse-picker">
          {renderBooks(t('browse.oldTestament'), oldTestament)}
          {renderBooks(t('browse.newTestament'), newTestament)}
        </div>
      )}

      {mode === 'chapter' && pendingBook && (
        <div className="browse-picker">
          <section className="browse-picker-section">
            <h3 className="browse-picker-heading">
              <button type="button" className="browse-picker-back" onClick={() => setMode('book')}>
                <span className="nav-arrow" aria-hidden="true">‹</span> {pendingBook.name}
              </button>
            </h3>
            <div className="browse-picker-chapters">
              {Array.from({ length: pendingBook.chapters }, (_, i) => i + 1).map(chapter => {
                const current = selectedBook?.id === pendingBook.id && selectedChapter === chapter
                return (
                  <button
                    key={chapter}
                    type="button"
                    className={`browse-picker-chapter ${current ? 'current' : ''}`}
                    aria-current={current ? 'true' : undefined}
                    onClick={() => chooseChapter(chapter)}
                  >
                    {chapter}
                  </button>
                )
              })}
            </div>
          </section>
        </div>
      )}
    </>
  )
}

export default BrowseNavigator
