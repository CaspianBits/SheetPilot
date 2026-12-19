/** Union of two header lists, keeping the original order. */
export function mergeColumns(a = [], b = []) {
  const out = [...a]
  for (const h of b) if (!out.includes(h)) out.push(h)
  return out
}

/** Headers present in both lists: the only safe choices for a match key. */
export function sharedColumns(a = [], b = []) {
  return a.filter((h) => b.includes(h))
}

/**
 * Builds a Map of key -> row. Rows without a key are skipped, and when a key
 * repeats, the first row wins. Both cases are reported as warnings.
 */
function indexByKey(rows, key, label, warnings) {
  const map = new Map()
  let missing = 0
  let duplicates = 0

  for (const row of rows) {
    const k = String(row[key] ?? '').trim()
    if (!k) {
      missing += 1
      continue
    }
    if (map.has(k)) {
      duplicates += 1
      continue
    }
    map.set(k, row)
  }

  if (missing) warnings.push(`${missing} row(s) in the ${label} file have no ${key} and were skipped.`)
  if (duplicates) {
    warnings.push(`${duplicates} repeated ${key} value(s) in the ${label} file. The first occurrence was used.`)
  }
  return map
}

/**
 * Compares an original dataset with an updated one, matching rows on `key`.
 *
 * Lookups go through a Map, so the comparison is O(n + m) rather than
 * comparing every row with every other row.
 */
export function compareDatasets(baseRows, targetRows, key, options = {}) {
  const baseHeaders = options.baseHeaders ?? Object.keys(baseRows[0] ?? {})
  const targetHeaders = options.targetHeaders ?? Object.keys(targetRows[0] ?? {})
  const columns = mergeColumns(baseHeaders, targetHeaders)
  const warnings = []

  if (!key) throw new Error('A key column is required to compare datasets.')

  const base = indexByKey(baseRows, key, 'original', warnings)
  const target = indexByKey(targetRows, key, 'updated', warnings)

  const added = []
  const removed = []
  const modified = []
  const unchanged = []
  const columnChangeCounts = {}

  for (const [k, before] of base) {
    if (!target.has(k)) {
      removed.push({ key: k, row: before })
      continue
    }
    const after = target.get(k)
    const changedColumns = columns.filter((c) => c !== key && (before[c] ?? '') !== (after[c] ?? ''))

    if (changedColumns.length) {
      modified.push({ key: k, before, after, changedColumns })
      for (const c of changedColumns) columnChangeCounts[c] = (columnChangeCounts[c] ?? 0) + 1
    } else {
      unchanged.push({ key: k, row: after })
    }
  }

  for (const [k, row] of target) {
    if (!base.has(k)) added.push({ key: k, row })
  }

  return {
    key,
    columns,
    addedColumns: targetHeaders.filter((h) => !baseHeaders.includes(h)),
    removedColumns: baseHeaders.filter((h) => !targetHeaders.includes(h)),
    added,
    removed,
    modified,
    unchanged,
    columnChangeCounts,
    warnings,
    summary: {
      added: added.length,
      removed: removed.length,
      modified: modified.length,
      unchanged: unchanged.length,
      total: added.length + removed.length + modified.length + unchanged.length,
    },
  }
}
