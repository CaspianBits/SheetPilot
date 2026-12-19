import { useMemo, useState } from 'react'
import DataTable from '../components/DataTable.jsx'
import { IconArrow } from '../components/Icons.jsx'
import MagneticButton from '../components/MagneticButton.jsx'
import ProgressButton from '../components/ProgressButton.jsx'
import { Collapsible } from '../components/Skeleton.jsx'
import { EmptyState, PageHeader, SectionTitle, Segmented, SelectField, Stat, Switch } from '../components/ui.jsx'
import { cleanData, detectEmailColumns, guessIdColumn } from '../utils/csvUtils.js'

const OPTION_KEYS = ['trim', 'normalizeEmails', 'removeDuplicates', 'idColumn']
const sameOptions = (a, b) => a && b && OPTION_KEYS.every((k) => a[k] === b[k])

export default function CleanPage({ activeFile, result, onApply, onNavigate }) {
  return (
    <>
      <PageHeader
        n="02"
        kicker="Clean"
        title={
          <>
            Tidy it <em>up</em>.
          </>
        }
        lede="Trim stray whitespace, normalise email addresses and drop duplicate records. The preview updates as you change options; apply it to use the cleaned version in later steps."
      />
      {activeFile ? (
        <CleanWorkbench key={activeFile.id} file={activeFile} result={result} onApply={onApply} onNavigate={onNavigate} />
      ) : (
        <EmptyState
          title="Nothing to clean yet."
          body="Import a CSV file first. Cleaning works on the file selected in the sidebar."
          action="Go to import"
          onAction={() => onNavigate('import')}
        />
      )}
    </>
  )
}

function CleanWorkbench({ file, result, onApply, onNavigate }) {
  const emailColumns = useMemo(() => detectEmailColumns(file.headers), [file.headers])
  const [options, setOptions] = useState(
    () =>
      result?.options ?? {
        trim: true,
        normalizeEmails: true,
        removeDuplicates: true,
        idColumn: guessIdColumn(file.headers),
      },
  )
  const [view, setView] = useState('cleaned')
  const set = (key) => (value) => setOptions((o) => ({ ...o, [key]: value }))

  // Live preview: cheap enough to recompute on every option change.
  const preview = useMemo(
    () => cleanData(file.rows, file.headers, { ...options, emailColumns }),
    [file, options, emailColumns],
  )
  const applied = sameOptions(result?.options, options)

  const changeBySource = useMemo(() => {
    const m = new Map()
    preview.changes.forEach((c) => m.set(c.sourceIndex, c.changedColumns))
    return m
  }, [preview])
  const removedSet = useMemo(() => new Set(preview.removed.map((r) => r.sourceIndex)), [preview])
  const removedRows = useMemo(() => preview.removed.map((r) => file.rows[r.sourceIndex]), [preview, file.rows])

  const s = preview.stats

  return (
    <div className="bench">
      <aside className="bench__controls rise" style={{ '--i': 3 }}>
        <Collapsible
          title="Cleaning options"
          summary={`${[options.trim, options.normalizeEmails && emailColumns.length > 0, options.removeDuplicates].filter(Boolean).length} on`}
        >
        <div className="panel-title">Options</div>
        <Switch
          label="Trim whitespace"
          description="Remove spaces at the ends of cells and collapse double spaces."
          checked={options.trim}
          onChange={set('trim')}
        />
        <Switch
          label="Normalise emails"
          description={
            emailColumns.length
              ? `Lowercase and trim ${emailColumns.join(', ')}.`
              : 'No email column detected in this file.'
          }
          checked={options.normalizeEmails && emailColumns.length > 0}
          disabled={emailColumns.length === 0}
          onChange={set('normalizeEmails')}
        />
        <Switch
          label="Remove duplicates"
          description="Keep the first record for each ID and drop the rest."
          checked={options.removeDuplicates}
          onChange={set('removeDuplicates')}
        />
        <SelectField
          label="Duplicate key"
          value={options.idColumn}
          onChange={set('idColumn')}
          disabled={!options.removeDuplicates}
          options={[{ value: '', label: 'Entire row (exact match)' }, ...file.headers.filter(Boolean)]}
          hint="Rows with an empty key are always kept."
        />

        </Collapsible>
        <div className="bench__apply">
          <ProgressButton
            variant="accent"
            block
            disabled={applied}
            className={applied ? 'is-applied' : ''}
            doneLabel="Applied"
            minDuration={700}
            onRun={() => onApply(file.id, { ...options, emailColumns }, preview)}
          >
            {applied ? 'Cleaning applied' : result ? 'Apply new options' : 'Apply cleaning'}
          </ProgressButton>
          <p className="field__hint">
            {applied ? 'Validation, reconciliation and export now use the cleaned rows.' : 'The original file stays untouched.'}
          </p>
        </div>
      </aside>

      <div className="bench__main">
        <div className="stats">
          <Stat label="Rows in" value={s.rowsIn} index={0} />
          <Stat label="Rows out" value={s.rowsOut} index={1} />
          <Stat label="Cells trimmed" value={s.trimmedCells} tone={s.trimmedCells ? 'accent' : 'plain'} index={2} />
          <Stat label="Emails normalised" value={s.normalizedEmails} tone={s.normalizedEmails ? 'accent' : 'plain'} index={3} />
          <Stat label="Duplicates removed" value={s.duplicatesRemoved} tone={s.duplicatesRemoved ? 'accent' : 'plain'} index={4} />
        </div>

        <SectionTitle title={applied ? 'Cleaned data' : 'Preview'} meta={applied ? 'Applied' : 'Not applied yet'}>
          <Segmented
            label="Table view"
            size="sm"
            value={view}
            onChange={setView}
            options={[
              { value: 'cleaned', label: 'Cleaned', count: preview.rows.length },
              { value: 'original', label: 'Original', count: file.rows.length },
              { value: 'removed', label: 'Removed', count: preview.removed.length },
            ]}
          />
        </SectionTitle>

        {view === 'cleaned' && (
          <DataTable
            key={`c-${JSON.stringify(options)}`}
            headers={preview.headers}
            rows={preview.rows}
            numberFor={(i) => preview.changes[i].sourceIndex + 1}
            cellClass={(_, i, h) => (preview.changes[i].changedColumns.includes(h) ? 'cell--changed' : '')}
            caption="Cleaned rows"
          />
        )}
        {view === 'original' && (
          <DataTable
            key="o"
            headers={file.headers}
            rows={file.rows}
            showWhitespace
            rowClass={(_, i) => (removedSet.has(i) ? 'row--removed' : '')}
            cellClass={(_, i, h) => (changeBySource.get(i)?.includes(h) ? 'cell--dirty' : '')}
            caption="Original rows"
          />
        )}
        {view === 'removed' && (
          <DataTable
            key="r"
            headers={file.headers}
            rows={removedRows}
            numberFor={(i) => preview.removed[i].sourceIndex + 1}
            caption="Removed duplicate rows"
          />
        )}

        <p className="table-note">
          {view === 'cleaned' && 'Highlighted cells were changed. Row numbers refer to the original file.'}
          {view === 'original' && 'Shaded cells will change. Struck-through rows are duplicates.'}
          {view === 'removed' && 'Each of these repeats a key that appears earlier in the file.'}
        </p>

        <div className="next">
          <MagneticButton className="btn btn--primary" onClick={() => onNavigate('validate')}>
            Continue to validation <IconArrow />
          </MagneticButton>
        </div>
      </div>
    </div>
  )
}
