import { useEffect, useMemo, useState } from 'react'
import DataTable from '../components/DataTable.jsx'
import { IconArrow } from '../components/Icons.jsx'
import MagneticButton from '../components/MagneticButton.jsx'
import SearchExpand from '../components/SearchExpand.jsx'
import { Collapsible } from '../components/Skeleton.jsx'
import { ChipGroup, EmptyState, PageHeader, SectionTitle, Segmented, Stat } from '../components/ui.jsx'
import { detectEmailColumns, guessIdColumn } from '../utils/csvUtils.js'
import { validateRows } from '../utils/validators.js'

export default function ValidatePage({ activeFile, cleaned, onNavigate, onVisited }) {
  useEffect(() => {
    if (activeFile) onVisited()
  }, [activeFile, onVisited])

  return (
    <>
      <PageHeader
        n="03"
        kicker="Validate"
        title={
          <>
            Find what&rsquo;s <em>wrong</em>.
          </>
        }
        lede="Choose which columns must be filled in and which hold email addresses. Problems appear as you go; click one to jump to its row."
      />
      {activeFile ? (
        <ValidateWorkbench key={activeFile.id} file={activeFile} cleaned={cleaned} onNavigate={onNavigate} />
      ) : (
        <EmptyState
          title="Nothing to validate yet."
          body="Import a CSV file first, then come back to check it."
          action="Go to import"
          onAction={() => onNavigate('import')}
        />
      )}
    </>
  )
}

const FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'missing', label: 'Missing' },
  { value: 'invalid_email', label: 'Invalid email' },
]

function ValidateWorkbench({ file, cleaned, onNavigate }) {
  const [source, setSource] = useState(cleaned ? 'cleaned' : 'original')
  const data = source === 'cleaned' && cleaned ? cleaned : file
  const headers = file.headers.filter(Boolean)

  const [required, setRequired] = useState(() => {
    const id = guessIdColumn(headers)
    return [...new Set([id, ...detectEmailColumns(headers)].filter(Boolean))]
  })
  const [emailColumns, setEmailColumns] = useState(() => detectEmailColumns(headers))
  const [filter, setFilter] = useState('all')
  const [focus, setFocus] = useState(null)
  const [query, setQuery] = useState('')

  const report = useMemo(
    () => validateRows(data.rows, { requiredColumns: required, emailColumns }),
    [data.rows, required, emailColumns],
  )
  const { summary } = report

  const flaggedIndexes = useMemo(
    () =>
      Object.keys(report.flagged)
        .map(Number)
        .sort((a, b) => a - b),
    [report],
  )
  const position = useMemo(() => new Map(flaggedIndexes.map((ix, pos) => [ix, pos])), [flaggedIndexes])
  const flaggedRows = flaggedIndexes.map((i) => data.rows[i])

  const q = query.trim().toLowerCase()
  const issues = report.issues.filter(
    (i) =>
      (filter === 'all' || i.type === filter) &&
      (!q || `${i.row} ${i.column} ${i.value}`.toLowerCase().includes(q)),
  )
  const health = summary.rowsChecked ? Math.round((summary.cleanRows / summary.rowsChecked) * 100) : 100
  const healthTone = health >= 95 ? 'good' : health >= 75 ? 'fair' : 'poor'

  return (
    <div className="bench">
      <aside className="bench__controls rise" style={{ '--i': 3 }}>
        <Collapsible title="Validation rules" summary={`${required.length} required · ${emailColumns.length} email`}>
        <div className="panel-title">Rules</div>
        <div className="field">
          <span className="field__label">Check</span>
          <Segmented
            label="Data source"
            size="sm"
            value={source}
            onChange={setSource}
            options={[
              { value: 'original', label: 'Original' },
              { value: 'cleaned', label: 'Cleaned', disabled: !cleaned },
            ]}
          />
          {!cleaned && <p className="field__hint">Apply cleaning first to validate the cleaned rows.</p>}
        </div>
        <ChipGroup
          label="Required columns"
          hint="A blank or whitespace-only value is reported as missing."
          options={headers}
          selected={required}
          onChange={setRequired}
        />
        <ChipGroup
          label="Email columns"
          hint="Filled values must look like name@domain.tld."
          options={headers}
          selected={emailColumns}
          onChange={setEmailColumns}
        />
        </Collapsible>
      </aside>

      <div className="bench__main">
        <div className={`health health--${healthTone}`}>
          <div className="health__pct">
            {health}
            <span>%</span>
          </div>
          <div className="health__side">
            <div className="health__label">of rows pass every rule</div>
            <div className="health__bar">
              <span style={{ width: `${health}%` }} />
            </div>
          </div>
        </div>

        <div className="stats">
          <Stat label="Rows checked" value={summary.rowsChecked} index={0} />
          <Stat label="Rows with issues" value={summary.rowsWithIssues} tone={summary.rowsWithIssues ? 'danger' : 'plain'} index={1} />
          <Stat label="Missing values" value={summary.missing} tone={summary.missing ? 'warn' : 'plain'} index={2} />
          <Stat label="Invalid emails" value={summary.invalidEmail} tone={summary.invalidEmail ? 'warn' : 'plain'} index={3} />
        </div>

        {summary.total === 0 ? (
          <div className="allclear rise">
            <span className="allclear__mark" aria-hidden="true" />
            <div>
              <h3>No problems found.</h3>
              <p>Every row passes the rules you selected.</p>
            </div>
          </div>
        ) : (
          <>
            <SectionTitle title="Issues" meta={`${issues.length} shown`}>
              <SearchExpand value={query} onChange={setQuery} placeholder="Row, column or value" label="Search issues" />
              <Segmented
                label="Filter issues"
                size="sm"
                value={filter}
                onChange={setFilter}
                options={FILTERS.map((f) => ({
                  ...f,
                  count: f.value === 'all' ? summary.total : f.value === 'missing' ? summary.missing : summary.invalidEmail,
                }))}
              />
            </SectionTitle>

            <div className="table-wrap" style={{ maxHeight: 300 }}>
              <table className="table table--issues">
                <thead>
                  <tr>
                    <th scope="col">Row</th>
                    <th scope="col">Column</th>
                    <th scope="col">Problem</th>
                    <th scope="col">Value</th>
                  </tr>
                </thead>
                <tbody>
                  {issues.slice(0, 300).map((issue, i) => (
                    <tr
                      key={`${issue.index}-${issue.column}-${issue.type}`}
                      className={`is-clickable ${i < 20 ? 'row-in' : ''}`}
                      style={i < 20 ? { '--i': i } : undefined}
                      tabIndex={0}
                      onClick={() => setFocus({ index: position.get(issue.index), t: Date.now() })}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') setFocus({ index: position.get(issue.index), t: Date.now() })
                      }}
                    >
                      <td className="mono">{issue.row}</td>
                      <td className="mono">{issue.column}</td>
                      <td>
                        <span className={`issue issue--${issue.type}`}>
                          {issue.type === 'missing' ? 'Missing' : 'Invalid email'}
                        </span>
                      </td>
                      <td className="mono">{issue.value || <span className="cell-empty">empty</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <SectionTitle title="Flagged rows" meta={`${flaggedRows.length} rows`} />
            <DataTable
              headers={data.headers}
              rows={flaggedRows}
              focus={focus}
              numberFor={(i) => flaggedIndexes[i] + 1}
              cellClass={(_, i, h) => (report.flagged[flaggedIndexes[i]]?.includes(h) ? 'cell--issue' : '')}
              maxHeight={380}
              caption="Rows with at least one problem"
            />
          </>
        )}

        <div className="next">
          <MagneticButton className="btn btn--primary" onClick={() => onNavigate('compare')}>
            Continue to reconciliation <IconArrow />
          </MagneticButton>
        </div>
      </div>
    </div>
  )
}
