import { useTranslation } from 'react-i18next'
import { highlightSearchTerms } from '../../utils/formatters'
import { formatBibleModule } from '../../utils/bibleInfo'
import './PassageDisplay.css'

function PassageDisplay({ results, highlight = false, searchTerms = null, bibleInfo = null }) {
  const { t } = useTranslation()
  // Debug: Log the results structure to help troubleshoot
  if (process.env.NODE_ENV === 'development') {
    console.log('PassageDisplay received results:', results)
  }

  if (!results) {
    return (
      <div className="passage-display empty">
        <p>{t('passageDisplay.empty')}</p>
      </div>
    )
  }

  // Handle case where results is an array directly (from Passage formatter)
  if (Array.isArray(results)) {
    if (results.length === 0) {
      return (
        <div className="passage-display empty">
          <p>{t('passageDisplay.empty')}</p>
        </div>
      )
    }
    
    // Extract Bible modules from the nested structure
    const bibleModules = extractBibleModules(results)
    const isParallel = bibleModules.length > 1

    if (isParallel) {
      return (
        <ParallelPassage
          columns={bibleModules.map(module => ({
            module,
            name: bibleInfo?.[module] || formatBibleModule(module),
            verses: extractVerses(results, module),
          }))}
          highlight={highlight}
          searchTerms={searchTerms}
        />
      )
    }

    const module = bibleModules[0]

    return (
      <div className={`passage-display single ${highlight ? 'mode-results' : 'mode-reading'}`}>
        <div className="passage-display-bible">
          <PassageList
            passages={results}
            module={module}
            highlight={highlight}
            searchTerms={searchTerms}
          />
        </div>
      </div>
    )
  }

  // Handle case where results is an object keyed by Bible module (legacy format)
  const bibleModules = Object.keys(results)
  if (bibleModules.length === 0) {
    return (
      <div className="passage-display empty">
        <p>{t('passageDisplay.empty')}</p>
      </div>
    )
  }

  if (bibleModules.length > 1) {
    return (
      <ParallelPassage
        columns={bibleModules.map(module => ({
          module,
          name: bibleInfo?.[module] || formatBibleModule(module),
          verses: extractVerses(Array.isArray(results[module]) ? results[module] : [], module),
        }))}
        highlight={highlight}
        searchTerms={searchTerms}
      />
    )
  }

  const module = bibleModules[0]
  const passagesArray = Array.isArray(results[module]) ? results[module] : []

  return (
    <div className={`passage-display single ${highlight ? 'mode-results' : 'mode-reading'}`}>
      <div className="passage-display-bible">
        <PassageList
          passages={passagesArray}
          module={module}
          highlight={highlight}
          searchTerms={searchTerms}
        />
      </div>
    </div>
  )
}

/**
 * Extract all Bible modules from the passage structure
 */
function extractBibleModules(passages) {
  const modules = new Set()
  
  passages.forEach(passage => {
    if (passage.verses && typeof passage.verses === 'object') {
      Object.keys(passage.verses).forEach(module => {
        modules.add(module)
      })
    }
  })
  
  return Array.from(modules)
}

/**
 * Flatten the nested passage structure into a sorted list of verses
 * for a single Bible module
 */
function extractVerses(passages, module) {
  const extractedVerses = []

  if (!Array.isArray(passages)) {
    return extractedVerses
  }

  passages.forEach(passage => {
    if (!passage.verses || !passage.verses[module]) {
      return
    }

    const moduleVerses = passage.verses[module]
    const bookName = passage.book_name || passage.book_short || 'Unknown'
    // "3:16" (as opposed to "3") means only part of the chapter was asked for
    const partial = typeof passage.chapter_verse === 'string' && passage.chapter_verse.includes(':')

    // Iterate through chapters
    Object.keys(moduleVerses).forEach(chapterNum => {
      const chapterVerses = moduleVerses[chapterNum]

      // Iterate through verses in this chapter
      Object.keys(chapterVerses).forEach(verseNum => {
        const verse = chapterVerses[verseNum]
        extractedVerses.push({
          ...verse,
          book_name: bookName,
          chapter: parseInt(chapterNum, 10),
          verse: parseInt(verseNum, 10),
          partial,
        })
      })
    })
  })

  // Sort verses by book, chapter, and verse number
  extractedVerses.sort((a, b) => {
    if (a.book !== b.book) return a.book - b.book
    if (a.chapter !== b.chapter) return a.chapter - b.chapter
    return a.verse - b.verse
  })

  return extractedVerses
}

/**
 * Heading for a chapter group: just the chapter number for a whole chapter,
 * or chapter and verses ("3:16", "3:16–18") when only part of it is shown
 */
function chapterLabel(chapter, verseNumbers, partial) {
  if (!partial || verseNumbers.length === 0) {
    return String(chapter)
  }

  const first = verseNumbers[0]
  const last = verseNumbers[verseNumbers.length - 1]
  if (first === last) {
    return `${chapter}:${first}`
  }

  const contiguous = verseNumbers.length === last - first + 1
  if (!contiguous && verseNumbers.length <= 4) {
    return `${chapter}:${verseNumbers.join(', ')}`
  }
  return `${chapter}:${first}\u2013${last}`
}

/**
 * Line up the verses of several translations so that each row holds the
 * same verse in every translation (a verse missing from one translation
 * leaves an empty cell rather than shifting the rest out of step)
 */
function alignVerses(columns) {
  const chapters = new Map()

  columns.forEach(({ module, verses }) => {
    verses.forEach(verse => {
      if (!verse || !verse.text) {
        return
      }

      const chapterKey = `${verse.book_name}-${verse.chapter}`
      if (!chapters.has(chapterKey)) {
        chapters.set(chapterKey, {
          key: chapterKey,
          book: verse.book_name,
          bookOrder: verse.book || 0,
          chapter: verse.chapter,
          partial: false,
          rows: new Map(),
        })
      }

      if (verse.partial) {
        chapters.get(chapterKey).partial = true
      }

      const rows = chapters.get(chapterKey).rows
      if (!rows.has(verse.verse)) {
        rows.set(verse.verse, { number: verse.verse, cells: {} })
      }
      rows.get(verse.verse).cells[module] = verse
    })
  })

  return Array.from(chapters.values())
    .sort((a, b) => a.bookOrder - b.bookOrder || a.chapter - b.chapter)
    .map(chapter => ({
      ...chapter,
      rows: Array.from(chapter.rows.values()).sort((a, b) => a.number - b.number),
    }))
}

/**
 * Side-by-side translations with every verse aligned across the columns
 */
function ParallelPassage({ columns, highlight, searchTerms }) {
  const { t } = useTranslation()
  const chapters = alignVerses(columns)

  if (chapters.length === 0) {
    return (
      <div className="passage-display empty">
        <p>{t('passageDisplay.empty')}</p>
      </div>
    )
  }

  return (
    <div
      className={`passage-display parallel ${highlight ? 'mode-results' : 'mode-reading'}`}
      style={{ '--parallel-columns': columns.length }}
    >
      <div className="passage-display-bible">
        <div className="parallel-versions" aria-hidden="true">
          {columns.map(({ module, name }) => (
            <div key={module} className="parallel-version">
              <span className="bible-version-title" title={name}>{name}</span>
            </div>
          ))}
        </div>

        {chapters.map(({ key, book, chapter, partial, rows }) => (
          <div key={key} className="passage-chapter">
            <h3 className="passage-header">
              <span className="passage-header-book">{book}</span>{' '}
              <span className="passage-header-chapter">
                {highlight ? chapter : chapterLabel(chapter, rows.map(row => row.number), partial)}
              </span>
            </h3>
            <div className="passage-verses parallel-verses">
              {rows.map(row => (
                <div key={row.number} className="parallel-row">
                  {columns.map(({ module, name }) => {
                    const verse = row.cells[module]
                    return (
                      <div key={module} className={`parallel-cell ${verse ? '' : 'missing'}`}>
                        <span className="parallel-cell-version">{formatBibleModule(module)}</span>
                        <span className="visually-hidden">{name}: </span>
                        {verse ? (
                          <span className="parallel-cell-text" dir="auto">
                            <VerseDisplay
                              verse={verse}
                              highlight={highlight}
                              searchTerms={searchTerms}
                            />
                          </span>
                        ) : (
                          <span className="parallel-cell-empty" aria-hidden="true">—</span>
                        )}
                      </div>
                    )
                  })}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function PassageList({ passages, module, highlight, searchTerms }) {
  const { t } = useTranslation()
  if (!passages || !Array.isArray(passages) || passages.length === 0) {
    return (
      <div className="passage-list">
        <p className="passage-empty">{t('passageDisplay.empty')}</p>
      </div>
    )
  }

  const extractedVerses = extractVerses(passages, module)

  // Group by book and chapter for display
  const grouped = groupVersesByBookAndChapter(extractedVerses)

  if (Object.keys(grouped).length === 0) {
    return (
      <div className="passage-list">
        <p className="passage-empty">{t('passageDisplay.noVerses')}</p>
      </div>
    )
  }

  return (
    <div className="passage-list">
      {Object.keys(grouped).map(key => {
        const { book, chapter, verses } = grouped[key]
        return (
          <div key={key} className="passage-chapter">
            <h3 className="passage-header">
              <span className="passage-header-book">{book}</span>{' '}
              <span className="passage-header-chapter">
                {highlight ? chapter : chapterLabel(chapter, verses.map(v => v.verse), verses.some(v => v.partial))}
              </span>
            </h3>
            <div className="passage-verses" dir="auto">
              {verses.map((verse, index) => (
                <VerseDisplay
                  key={`${verse.chapter}-${verse.verse}-${index}`}
                  verse={verse}
                  highlight={highlight}
                  searchTerms={searchTerms}
                />
              ))}
            </div>
          </div>
        )
      })}
    </div>
  )
}

function VerseDisplay({ verse, highlight, searchTerms }) {
  const verseNumber = verse.verse || ''
  const verseText = verse.text || ''
  
  // Apply highlighting if needed
  let displayText = verseText
  if (highlight && searchTerms && verseText) {
    displayText = highlightSearchTerms(verseText, searchTerms, 'mark')
  }

  if (!verseText) {
    return null
  }

  return (
    <span className="passage-verse">
      <sup className="verse-number">{verseNumber}</sup>
      <span
        className="verse-text"
        dangerouslySetInnerHTML={{ __html: displayText }}
      />{' '}
    </span>
  )
}

/**
 * Group verses by book and chapter for organized display
 */
function groupVersesByBookAndChapter(verses) {
  const grouped = {}

  verses.forEach(verse => {
    if (!verse || typeof verse !== 'object') {
      return
    }

    const book = verse.book_name || 'Unknown'
    const chapter = verse.chapter || ''
    const key = `${book}-${chapter}`

    if (!grouped[key]) {
      grouped[key] = {
        book,
        chapter,
        verses: [],
      }
    }

    grouped[key].verses.push(verse)
  })

  // Sort verses within each group
  Object.keys(grouped).forEach(key => {
    grouped[key].verses.sort((a, b) => {
      return a.verse - b.verse
    })
  })

  return grouped
}

export default PassageDisplay
