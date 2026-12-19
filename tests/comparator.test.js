import { describe, it, expect } from 'vitest'
import { compareDatasets, mergeColumns, sharedColumns } from '../src/utils/comparator.js'

const before = [
  { ID: '101', Name: 'Ali', Plan: 'Pro' },
  { ID: '102', Name: 'Sara', Plan: 'Basic' },
  { ID: '103', Name: 'Ahmed', Plan: 'Pro' },
]
const after = [
  { ID: '101', Name: 'Ali', Plan: 'Team' },
  { ID: '102', Name: 'Sara', Plan: 'Basic' },
  { ID: '104', Name: 'Hina', Plan: 'Pro' },
]

describe('column helpers', () => {
  it('merges headers keeping order', () => {
    expect(mergeColumns(['a', 'b'], ['b', 'c'])).toEqual(['a', 'b', 'c'])
  })
  it('finds shared headers', () => {
    expect(sharedColumns(['a', 'b'], ['b', 'c'])).toEqual(['b'])
  })
})

describe('compareDatasets', () => {
  const r = compareDatasets(before, after, 'ID')

  it('classifies records', () => {
    expect(r.summary).toEqual({ added: 1, removed: 1, modified: 1, unchanged: 1, total: 4 })
    expect(r.added[0].key).toBe('104')
    expect(r.removed[0].key).toBe('103')
    expect(r.unchanged[0].key).toBe('102')
  })

  it('reports which columns changed', () => {
    expect(r.modified[0]).toMatchObject({ key: '101', changedColumns: ['Plan'] })
    expect(r.modified[0].before.Plan).toBe('Pro')
    expect(r.modified[0].after.Plan).toBe('Team')
    expect(r.columnChangeCounts).toEqual({ Plan: 1 })
  })

  it('treats a new column as a change', () => {
    const x = compareDatasets([{ ID: '1', A: 'x' }], [{ ID: '1', A: 'x', B: 'y' }], 'ID')
    expect(x.addedColumns).toEqual(['B'])
    expect(x.modified[0].changedColumns).toEqual(['B'])
  })

  it('warns about missing and repeated keys', () => {
    const x = compareDatasets(
      [{ ID: '' }, { ID: '1' }, { ID: '1' }],
      [{ ID: '1' }],
      'ID',
    )
    expect(x.warnings).toHaveLength(2)
    expect(x.summary.unchanged).toBe(1)
  })

  it('requires a key', () => {
    expect(() => compareDatasets(before, after, '')).toThrow()
  })
})
