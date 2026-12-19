import Papa from 'papaparse'

/** Serialises rows to CSV text in the given column order. */
export function toCsv(rows, headers) {
  return Papa.unparse({
    fields: headers,
    data: rows.map((r) => headers.map((h) => r[h] ?? '')),
  })
}

/**
 * Flattens a reconciliation result into one table:
 * status, key, changed_columns, then old_/new_ pairs for every other column.
 */
export function reconciliationTable(result, { includeUnchanged = false } = {}) {
  const fields = result.columns.filter((c) => c !== result.key)
  const headers = ['status', result.key, 'changed_columns', ...fields.flatMap((c) => [`old_${c}`, `new_${c}`])]
  const rows = []

  const push = (status, key, before, after, changed = []) => {
    const r = { status, [result.key]: key, changed_columns: changed.join('; ') }
    for (const c of fields) {
      r[`old_${c}`] = before ? before[c] ?? '' : ''
      r[`new_${c}`] = after ? after[c] ?? '' : ''
    }
    rows.push(r)
  }

  result.added.forEach((x) => push('added', x.key, null, x.row))
  result.removed.forEach((x) => push('removed', x.key, x.row, null))
  result.modified.forEach((x) => push('modified', x.key, x.before, x.after, x.changedColumns))
  if (includeUnchanged) result.unchanged.forEach((x) => push('unchanged', x.key, x.row, x.row))

  return { headers, rows }
}

export function reconciliationCsv(result, options) {
  const { headers, rows } = reconciliationTable(result, options)
  return toCsv(rows, headers)
}

const esc = (v) => String(v ?? '').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ')

const pad = (n) => String(n).padStart(2, '0')
export function formatDateTime(d) {
  const date = d instanceof Date ? d : new Date(d)
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

/** A readable Markdown report of a reconciliation. */
export function toMarkdownReport(result, options = {}) {
  const {
    baseName = 'original.csv',
    targetName = 'updated.csv',
    includeUnchanged = false,
    generatedAt = new Date(),
  } = options

  const s = result.summary
  const L = []

  L.push('# SheetPilot reconciliation report', '')
  L.push(`- **Original file:** ${baseName}`)
  L.push(`- **Updated file:** ${targetName}`)
  L.push(`- **Matched on:** \`${result.key}\``)
  L.push(`- **Generated:** ${formatDateTime(generatedAt)}`, '')

  L.push('## Summary', '', '| Status | Records |', '| --- | ---: |')
  L.push(`| Added | ${s.added} |`, `| Removed | ${s.removed} |`, `| Modified | ${s.modified} |`)
  L.push(`| Unchanged | ${s.unchanged} |`, `| **Total** | **${s.total}** |`, '')

  const changed = Object.entries(result.columnChangeCounts).sort((a, b) => b[1] - a[1])
  if (changed.length) {
    L.push('## Columns changed', '', '| Column | Records changed |', '| --- | ---: |')
    changed.forEach(([c, n]) => L.push(`| ${esc(c)} | ${n} |`))
    L.push('')
  }

  const fields = result.columns
  const section = (title, items) => {
    L.push(`## ${title} (${items.length})`, '')
    if (!items.length) {
      L.push('_None._', '')
      return
    }
    L.push(`| ${fields.map(esc).join(' | ')} |`, `| ${fields.map(() => '---').join(' | ')} |`)
    items.forEach((x) => L.push(`| ${fields.map((c) => esc(x.row[c])).join(' | ')} |`))
    L.push('')
  }

  section('Added records', result.added)
  section('Removed records', result.removed)

  L.push(`## Modified records (${result.modified.length})`, '')
  if (!result.modified.length) L.push('_None._', '')
  result.modified.forEach((m) => {
    L.push(`### ${esc(result.key)} ${esc(m.key)}`, '', '| Column | Before | After |', '| --- | --- | --- |')
    m.changedColumns.forEach((c) => L.push(`| ${esc(c)} | ${esc(m.before[c]) || '—'} | ${esc(m.after[c]) || '—'} |`))
    L.push('')
  })

  if (includeUnchanged) section('Unchanged records', result.unchanged)

  if (result.warnings.length) {
    L.push('## Warnings', '')
    result.warnings.forEach((w) => L.push(`- ${w}`))
    L.push('')
  }

  return L.join('\n')
}
