import { describe, it, expect } from 'vitest'
import {
  checkFileMeta,
  parseCsvText,
  cleanWhitespace,
  normalizeEmail,
  detectEmailColumns,
  guessIdColumn,
  cleanData,
} from '../src/utils/csvUtils.js'

describe('checkFileMeta', () => {
  it('accepts a non-empty .csv file', () => {
    expect(checkFileMeta({ name: 'data.CSV', size: 120 }).ok).toBe(true)
  })
  it('rejects other file types', () => {
    const r = checkFileMeta({ name: 'data.xlsx', size: 120 })
    expect(r.ok).toBe(false)
    expect(r.reason).toMatch(/Unsupported/)
  })
  it('rejects empty files', () => {
    expect(checkFileMeta({ name: 'data.csv', size: 0 }).ok).toBe(false)
  })
})

describe('parseCsvText', () => {
  it('reads headers and rows as strings', () => {
    const r = parseCsvText('ID,Name\n1,Ali\n2,Sara\n')
    expect(r.ok).toBe(true)
    expect(r.headers).toEqual(['ID', 'Name'])
    expect(r.rows).toEqual([
      { ID: '1', Name: 'Ali' },
      { ID: '2', Name: 'Sara' },
    ])
  })

  it('strips a byte-order mark and trims header names', () => {
    const r = parseCsvText('\uFEFF ID , Name \n1,Ali')
    expect(r.headers).toEqual(['ID', 'Name'])
  })

  it('fails on empty text', () => {
    expect(parseCsvText('   \n ').ok).toBe(false)
  })

  it('fails when there is a header but no data', () => {
    const r = parseCsvText('ID,Name\n')
    expect(r.ok).toBe(false)
    expect(r.error).toMatch(/no data rows/)
  })

  it('warns about rows with the wrong number of fields and fills gaps', () => {
    const r = parseCsvText('ID,Name,Email\n1,Ali\n2,Sara,s@x.com')
    expect(r.ok).toBe(true)
    expect(r.warnings.join(' ')).toMatch(/different number of fields/)
    expect(r.rows[0]).toEqual({ ID: '1', Name: 'Ali', Email: '' })
  })
})

describe('small cleaning helpers', () => {
  it('cleanWhitespace trims and collapses spaces', () => {
    expect(cleanWhitespace('  Fatima   Noor ')).toBe('Fatima Noor')
  })
  it('normalizeEmail lowercases and trims', () => {
    expect(normalizeEmail(' ALI@GMAIL.COM ')).toBe('ali@gmail.com')
  })
  it('detects email columns by name', () => {
    expect(detectEmailColumns(['ID', 'Email', 'work_e-mail', 'Name'])).toEqual(['Email', 'work_e-mail'])
  })
  it('guesses the ID column', () => {
    expect(guessIdColumn(['Name', 'customer_id'])).toBe('customer_id')
    expect(guessIdColumn(['ID', 'Name'])).toBe('ID')
    expect(guessIdColumn(['Name', 'Paid'])).toBe('Name')
  })
})

describe('cleanData', () => {
  const headers = ['ID', 'Name', 'Email']
  const rows = [
    { ID: '101', Name: ' Ali ', Email: 'ALI@GMAIL.COM' },
    { ID: '102', Name: 'Sara', Email: 'sara@gmail.com' },
    { ID: '102', Name: 'Sara', Email: 'sara@gmail.com' },
    { ID: '103', Name: 'Ahmed', Email: 'ahmed@gmail.com' },
  ]

  it('trims, normalises emails and removes duplicates by ID', () => {
    const r = cleanData(rows, headers, { idColumn: 'ID' })
    expect(r.rows).toHaveLength(3)
    expect(r.rows[0]).toEqual({ ID: '101', Name: 'Ali', Email: 'ali@gmail.com' })
    expect(r.stats).toEqual({
      rowsIn: 4,
      rowsOut: 3,
      trimmedCells: 1,
      normalizedEmails: 1,
      duplicatesRemoved: 1,
    })
  })

  it('keeps the first occurrence and records where rows came from', () => {
    const r = cleanData(rows, headers, { idColumn: 'ID' })
    expect(r.removed).toEqual([{ sourceIndex: 2, key: '102' }])
    expect(r.changes.map((c) => c.sourceIndex)).toEqual([0, 1, 3])
    expect(r.changes[0].changedColumns).toEqual(['Name', 'Email'])
  })

  it('never mutates the original rows', () => {
    const copy = JSON.parse(JSON.stringify(rows))
    cleanData(rows, headers, { idColumn: 'ID' })
    expect(rows).toEqual(copy)
  })

  it('can dedupe on the entire row', () => {
    const r = cleanData(
      [
        { ID: '1', Name: 'A' },
        { ID: '1', Name: 'B' },
        { ID: '1', Name: 'A' },
      ],
      ['ID', 'Name'],
      { idColumn: '' },
    )
    expect(r.rows).toHaveLength(2)
  })

  it('keeps rows whose ID is empty', () => {
    const r = cleanData(
      [
        { ID: '', Name: 'A' },
        { ID: '', Name: 'B' },
      ],
      ['ID', 'Name'],
      { idColumn: 'ID' },
    )
    expect(r.rows).toHaveLength(2)
  })

  it('respects switched-off options', () => {
    const r = cleanData(rows, headers, { trim: false, normalizeEmails: false, removeDuplicates: false })
    expect(r.rows).toEqual(rows)
    expect(r.stats.duplicatesRemoved).toBe(0)
  })
})
