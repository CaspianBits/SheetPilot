// Practical email check: something@domain.tld with no spaces.
// It is deliberately simple and explainable rather than RFC-complete.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export function isValidEmail(value) {
  return EMAIL_PATTERN.test(String(value ?? '').trim())
}

export function isMissing(value) {
  return value == null || String(value).trim() === ''
}

/**
 * Validates every row.
 *
 * Returns:
 *   issues   one entry per problem: { index, row, column, type, value, message }
 *   flagged  { [rowIndex]: [columns with a problem] }
 *   summary  counts for the overview
 */
export function validateRows(rows, { requiredColumns = [], emailColumns = [] } = {}) {
  const issues = []
  const flagged = {}

  const add = (index, column, type, value, message) => {
    issues.push({ index, row: index + 1, column, type, value: value ?? '', message })
    if (!flagged[index]) flagged[index] = []
    if (!flagged[index].includes(column)) flagged[index].push(column)
  }

  rows.forEach((row, index) => {
    for (const column of requiredColumns) {
      if (isMissing(row[column])) add(index, column, 'missing', row[column], `${column} is required`)
    }
    for (const column of emailColumns) {
      const value = row[column]
      if (!isMissing(value) && !isValidEmail(value)) {
        add(index, column, 'invalid_email', value, 'Not a valid email address')
      }
    }
  })

  const rowsWithIssues = Object.keys(flagged).length
  return {
    issues,
    flagged,
    summary: {
      rowsChecked: rows.length,
      rowsWithIssues,
      cleanRows: rows.length - rowsWithIssues,
      missing: issues.filter((i) => i.type === 'missing').length,
      invalidEmail: issues.filter((i) => i.type === 'invalid_email').length,
      total: issues.length,
    },
  }
}
