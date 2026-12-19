import { describe, it, expect } from 'vitest'
import { toCsv, reconciliationTable, reconciliationCsv, toMarkdownReport } from '../src/utils/exporter.js'
import { compareDatasets } from '../src/utils/comparator.js'

const result = compareDatasets(
  [
    { ID: '1', Name: 'Ali', Plan: 'Pro' },
    { ID: '2', Name: 'Sara', Plan: 'Basic' },
    { ID: '3', Name: 'Ahmed', Plan: 'Pro' },
  ],
  [
    { ID: '1', Name: 'Ali', Plan: 'Team' },
    { ID: '2', Name: 'Sara', Plan: 'Basic' },
    { ID: '4', Name: 'Hina | K', Plan: 'Pro' },
  ],
  'ID',
)

describe('toCsv', () => {
  it('writes headers and quotes values that need it', () => {
    const csv = toCsv([{ a: '1', b: 'x,y' }], ['a', 'b'])
    expect(csv).toBe('a,b\r\n1,"x,y"')
  })
})

describe('reconciliationTable', () => {
  it('flattens results with old/new pairs', () => {
    const t = reconciliationTable(result)
    expect(t.headers).toEqual(['status', 'ID', 'changed_columns', 'old_Name', 'new_Name', 'old_Plan', 'new_Plan'])
    expect(t.rows.map((r) => r.status)).toEqual(['added', 'removed', 'modified'])
    expect(t.rows[2]).toMatchObject({ changed_columns: 'Plan', old_Plan: 'Pro', new_Plan: 'Team' })
  })

  it('optionally includes unchanged records', () => {
    expect(reconciliationTable(result, { includeUnchanged: true }).rows).toHaveLength(4)
  })

  it('produces CSV text', () => {
    expect(reconciliationCsv(result).split('\r\n')).toHaveLength(4)
  })
})

describe('toMarkdownReport', () => {
  const md = toMarkdownReport(result, {
    baseName: 'nov.csv',
    targetName: 'dec.csv',
    generatedAt: new Date(2026, 11, 19, 9, 5),
  })

  it('includes the summary and file names', () => {
    expect(md).toContain('# SheetPilot reconciliation report')
    expect(md).toContain('**Original file:** nov.csv')
    expect(md).toContain('| Added | 1 |')
    expect(md).toContain('2026-12-19 09:05')
  })

  it('lists modified values and escapes pipes', () => {
    expect(md).toContain('| Plan | Pro | Team |')
    expect(md).toContain('Hina \\| K')
  })

  it('leaves unchanged records out unless asked', () => {
    expect(md).not.toContain('Unchanged records')
    expect(toMarkdownReport(result, { includeUnchanged: true })).toContain('## Unchanged records (1)')
  })
})
