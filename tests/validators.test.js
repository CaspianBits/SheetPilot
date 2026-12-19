import { describe, it, expect } from 'vitest'
import { isValidEmail, isMissing, validateRows } from '../src/utils/validators.js'

describe('isValidEmail', () => {
  it.each(['ali@gmail.com', 'a.b+c@sub.domain.pk', ' sara@x.io '])('accepts %s', (v) => {
    expect(isValidEmail(v)).toBe(true)
  })
  it.each(['ahmed@gmail', 'zain abbas@gmail.com', 'no-at-sign.com', '@x.com', ''])('rejects %s', (v) => {
    expect(isValidEmail(v)).toBe(false)
  })
})

describe('isMissing', () => {
  it('treats blank and whitespace-only values as missing', () => {
    expect(isMissing('')).toBe(true)
    expect(isMissing('   ')).toBe(true)
    expect(isMissing(undefined)).toBe(true)
    expect(isMissing('0')).toBe(false)
  })
})

describe('validateRows', () => {
  const rows = [
    { ID: '1', Name: 'Ali', Email: 'ali@gmail.com' },
    { ID: '2', Name: '', Email: 'bad-email' },
    { ID: '', Name: 'Omar', Email: '' },
  ]

  it('finds missing values and invalid emails', () => {
    const r = validateRows(rows, { requiredColumns: ['ID', 'Name'], emailColumns: ['Email'] })
    expect(r.summary).toEqual({
      rowsChecked: 3,
      rowsWithIssues: 2,
      cleanRows: 1,
      missing: 2,
      invalidEmail: 1,
      total: 3,
    })
    expect(r.flagged).toEqual({ 1: ['Name', 'Email'], 2: ['ID'] })
  })

  it('does not report an empty optional email as invalid', () => {
    const r = validateRows(rows, { emailColumns: ['Email'] })
    expect(r.issues.map((i) => i.row)).toEqual([2])
  })

  it('reports human row numbers starting at 1', () => {
    const r = validateRows(rows, { requiredColumns: ['ID'] })
    expect(r.issues[0]).toMatchObject({ index: 2, row: 3, column: 'ID', type: 'missing' })
  })
})
