import Papa from 'papaparse'

export const MAX_FILE_BYTES = 25 * 1024 * 1024

const plural = (n, one, many) => (n === 1 ? one : many)

/**
 * Checks we can make before reading a file's contents:
 * the extension, an empty file, and a size limit.
 */
export function checkFileMeta(file) {
  const name = file && file.name ? file.name : ''
  if (!/\.csv$/i.test(name)) {
    return { ok: false, reason: 'Unsupported file type. Only .csv files can be imported.' }
  }
  if (!file.size) return { ok: false, reason: 'This file is empty.' }
  if (file.size > MAX_FILE_BYTES) return { ok: false, reason: 'This file is larger than 25 MB.' }
  return { ok: true, reason: null }
}

/**
 * Parses CSV text into { headers, rows }.
 * Every row becomes a plain object with a string value for every header,
 * so the rest of the app never has to deal with undefined cells.
 */
export function parseCsvText(text) {
  const fail = (error, warnings = []) => ({ ok: false, headers: [], rows: [], warnings, error })

  if (typeof text !== 'string' || text.trim() === '') return fail('This file has no content.')

  const result = Papa.parse(text.replace(/^\uFEFF/, ''), {
    header: true,
    skipEmptyLines: 'greedy',
    transformHeader: (h) => h.trim(),
  })

  const headers = result.meta.fields || []
  if (headers.length === 0 || headers.every((h) => h === '')) {
    return fail('No header row was found.')
  }

  const warnings = []

  const blank = headers.filter((h) => h === '').length
  if (blank) warnings.push(`${blank} ${plural(blank, 'column has', 'columns have')} no header name.`)

  const mismatchedRows = new Set()
  let quoteProblems = 0
  for (const err of result.errors) {
    if (err.type === 'FieldMismatch') mismatchedRows.add(err.row)
    else if (err.type === 'Quotes') quoteProblems += 1
  }
  if (mismatchedRows.size) {
    const n = mismatchedRows.size
    warnings.push(`${n} ${plural(n, 'row has', 'rows have')} a different number of fields than the header.`)
  }
  if (quoteProblems) {
    warnings.push(`${quoteProblems} unclosed or misplaced ${plural(quoteProblems, 'quote', 'quotes')}.`)
  }

  const rows = result.data.map((raw) => {
    const row = {}
    for (const h of headers) row[h] = raw[h] == null ? '' : String(raw[h])
    return row
  })

  if (rows.length === 0) return fail('The file has a header row but no data rows.', warnings)

  return { ok: true, headers, rows, warnings, error: null }
}

/** Trims the ends of a value and collapses runs of whitespace into one space. */
export function cleanWhitespace(value) {
  return String(value ?? '').replace(/\s+/g, ' ').trim()
}

export function normalizeEmail(value) {
  return String(value ?? '').trim().toLowerCase()
}

/** Columns whose name looks like an email column (Email, e-mail, work_email…). */
export function detectEmailColumns(headers) {
  return headers.filter((h) => /e-?mail/i.test(h))
}

/** Best guess at the unique ID column, falling back to the first column. */
export function guessIdColumn(headers) {
  if (!headers || headers.length === 0) return ''
  const match = headers.find((h) => /^id$/i.test(h.trim()) || /[_\s-]id$/i.test(h) || /[a-z]Id$/.test(h))
  return match ?? headers[0]
}

/**
 * Cleans a dataset without touching the original rows.
 *
 * options:
 *   trim             trim and collapse whitespace in every cell
 *   normalizeEmails  lowercase and trim the email columns
 *   removeDuplicates drop repeated records, keeping the first one
 *   idColumn         column used to find duplicates ('' = compare the entire row)
 *   emailColumns     which columns are emails (defaults to detection by name)
 *
 * Returns the cleaned rows plus, for every kept row, where it came from
 * and which of its cells changed. That is what lets the UI highlight edits.
 */
export function cleanData(rows, headers, options = {}) {
  const {
    trim = true,
    normalizeEmails = true,
    removeDuplicates = true,
    idColumn = '',
    emailColumns = detectEmailColumns(headers),
  } = options

  const stats = {
    rowsIn: rows.length,
    rowsOut: 0,
    trimmedCells: 0,
    normalizedEmails: 0,
    duplicatesRemoved: 0,
  }

  const seen = new Set()
  const out = []
  const changes = []
  const removed = []

  rows.forEach((row, sourceIndex) => {
    const next = {}
    const changedColumns = []

    for (const h of headers) {
      const original = row[h] ?? ''
      let value = original

      if (trim) {
        const trimmed = cleanWhitespace(value)
        if (trimmed !== value) {
          stats.trimmedCells += 1
          value = trimmed
        }
      }

      if (normalizeEmails && emailColumns.includes(h)) {
        const email = normalizeEmail(value)
        if (email !== value) {
          stats.normalizedEmails += 1
          value = email
        }
      }

      next[h] = value
      if (value !== original) changedColumns.push(h)
    }

    if (removeDuplicates) {
      const key = idColumn ? next[idColumn] : headers.map((h) => next[h]).join('\u241F')
      // A row with an empty ID can't be matched to anything, so it is kept.
      if (key !== '' && key !== undefined) {
        if (seen.has(key)) {
          stats.duplicatesRemoved += 1
          removed.push({ sourceIndex, key })
          return
        }
        seen.add(key)
      }
    }

    out.push(next)
    changes.push({ sourceIndex, changedColumns })
  })

  stats.rowsOut = out.length
  return { headers: [...headers], rows: out, changes, removed, stats }
}
