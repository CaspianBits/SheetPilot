import { useMemo, useState } from 'react'
import { IconCheck, IconCopy, IconDownload } from '../components/Icons.jsx'
import ProgressButton from '../components/ProgressButton.jsx'
import { PageHeader, Segmented, SelectField, Switch } from '../components/ui.jsx'
import { useToast } from '../components/Toast.jsx'
import { reconciliationCsv, reconciliationTable, toCsv, toMarkdownReport } from '../utils/exporter.js'
import { downloadText, stripExtension } from '../utils/format.js'

function MarkdownPreview({ text }) {
  return (
    <pre className="md-preview" tabIndex={0} aria-label="Markdown report preview">
      {text.split('\n').map((line, i) => {
        const cls = /^#/.test(line) ? 'md-h' : /^\|/.test(line) ? 'md-t' : /^- /.test(line) ? 'md-li' : 'md-p'
        return (
          <span key={i} className={cls}>
            {line || ' '}
            {'\n'}
          </span>
        )
      })}
    </pre>
  )
}

export default function ExportPage({ files, cleanResults, comparison, activeId, onExported, onNavigate }) {
  const toast = useToast()
  const cleanedFiles = files.filter((f) => cleanResults[f.id])
  const [cleanId, setCleanId] = useState(
    cleanResults[activeId] ? activeId : cleanedFiles[0]?.id ?? '',
  )
  const [includeUnchanged, setIncludeUnchanged] = useState(false)
  const [mdView, setMdView] = useState('preview')
  const [copied, setCopied] = useState(false)

  const cleanFile = cleanedFiles.find((f) => f.id === cleanId)
  const cleaned = cleanFile ? cleanResults[cleanFile.id] : null

  const markdown = useMemo(
    () =>
      comparison
        ? toMarkdownReport(comparison.result, {
            baseName: comparison.baseName,
            targetName: comparison.targetName,
            includeUnchanged,
            generatedAt: new Date(comparison.ranAt),
          })
        : '',
    [comparison, includeUnchanged],
  )
  const reconRows = comparison ? reconciliationTable(comparison.result, { includeUnchanged }).rows.length : 0
  const reportBase = comparison
    ? `${stripExtension(comparison.baseName)}-vs-${stripExtension(comparison.targetName)}`
    : 'reconciliation'

  const exportCleaned = () => {
    downloadText(`${stripExtension(cleanFile.name)}.cleaned.csv`, '\uFEFF' + toCsv(cleaned.rows, cleaned.headers))
    onExported()
  }
  const exportRecon = () => {
    downloadText(`${reportBase}.reconciliation.csv`, '\uFEFF' + reconciliationCsv(comparison.result, { includeUnchanged }))
    onExported()
  }
  const exportMarkdown = () => {
    downloadText(`${reportBase}.report.md`, markdown, 'text/markdown;charset=utf-8')
    onExported()
  }
  const copyMarkdown = async () => {
    try {
      await navigator.clipboard.writeText(markdown)
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    } catch {
      toast('Copy is blocked by the browser. Use Download instead.', 'error')
    }
  }

  return (
    <>
      <PageHeader
        n="05"
        kicker="Export"
        title={
          <>
            Take it <em>with you</em>.
          </>
        }
        lede="Download the cleaned data, a row-by-row reconciliation, or a readable report. Files are generated in the browser and saved straight to your computer."
      />

      <ol className="exports">
        <li className="export rise" style={{ '--i': 3 }}>
          <div className="export__n">A</div>
          <div className="export__body">
            <h3>Cleaned CSV</h3>
            <p>The rows after trimming, email normalisation and duplicate removal.</p>
            {cleanedFiles.length === 0 ? (
              <p className="quiet">
                No cleaned files yet.{' '}
                <button type="button" className="link" onClick={() => onNavigate('clean')}>
                  Apply cleaning
                </button>{' '}
                to a file first.
              </p>
            ) : (
              <div className="export__controls">
                {cleanedFiles.length > 1 && (
                  <SelectField
                    label="File"
                    value={cleanId}
                    onChange={setCleanId}
                    options={cleanedFiles.map((f) => ({ value: f.id, label: f.name }))}
                  />
                )}
                <p className="export__file">
                  {stripExtension(cleanFile.name)}.cleaned.csv
                  <span>
                    {cleaned.rows.length.toLocaleString()} rows · {cleaned.headers.length} columns
                  </span>
                </p>
              </div>
            )}
          </div>
          <div className="export__action">
            <ProgressButton onRun={exportCleaned} disabled={!cleaned} icon={<IconDownload />} doneLabel="Saved" block>
              Download CSV
            </ProgressButton>
          </div>
        </li>

        <li className="export rise" style={{ '--i': 4 }}>
          <div className="export__n">B</div>
          <div className="export__body">
            <h3>Reconciliation CSV</h3>
            <p>One row per record with its status, the changed columns, and old and new values side by side.</p>
            {comparison ? (
              <div className="export__controls">
                <Switch
                  label="Include unchanged records"
                  description="Applies to the CSV and the Markdown report."
                  checked={includeUnchanged}
                  onChange={setIncludeUnchanged}
                />
                <p className="export__file">
                  {reportBase}.reconciliation.csv
                  <span>{reconRows.toLocaleString()} rows</span>
                </p>
              </div>
            ) : (
              <p className="quiet">
                No comparison yet.{' '}
                <button type="button" className="link" onClick={() => onNavigate('compare')}>
                  Compare two files
                </button>{' '}
                first.
              </p>
            )}
          </div>
          <div className="export__action">
            <ProgressButton onRun={exportRecon} disabled={!comparison} icon={<IconDownload />} doneLabel="Saved" block>
              Download CSV
            </ProgressButton>
          </div>
        </li>

        <li className="export rise" style={{ '--i': 5 }}>
          <div className="export__n">C</div>
          <div className="export__body">
            <h3>Markdown report</h3>
            <p>A summary you can paste into a pull request, a ticket or documentation.</p>
            {comparison ? (
              <>
                <div className="export__controls export__controls--row">
                  <Segmented
                    label="Report view"
                    size="sm"
                    value={mdView}
                    onChange={setMdView}
                    options={[
                      { value: 'preview', label: 'Preview' },
                      { value: 'hidden', label: 'Hide' },
                    ]}
                  />
                  <button type="button" className={`btn btn--ghost btn--sm copy ${copied ? 'is-copied' : ''}`} onClick={copyMarkdown}>
                    <span className="copy__icons" aria-hidden="true">
                      <IconCopy />
                      <IconCheck />
                    </span>
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                </div>
                {mdView === 'preview' && <MarkdownPreview text={markdown} />}
              </>
            ) : (
              <p className="quiet">The report is generated from a comparison.</p>
            )}
          </div>
          <div className="export__action">
            <ProgressButton onRun={exportMarkdown} disabled={!comparison} icon={<IconDownload />} doneLabel="Saved" block>
              Download .md
            </ProgressButton>
          </div>
        </li>
      </ol>
    </>
  )
}
