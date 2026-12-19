import { useState } from 'react'
import FilePicker from '../components/FilePicker.jsx'
import DataTable from '../components/DataTable.jsx'
import Menu from '../components/Menu.jsx'
import MagneticButton from '../components/MagneticButton.jsx'
import VelocitySlider from '../components/VelocitySlider.jsx'
import { Handoff, SkeletonTable } from '../components/Skeleton.jsx'
import { IconArrow } from '../components/Icons.jsx'
import { PageHeader, SectionTitle, Stat, StatusTag } from '../components/ui.jsx'
import { formatBytes } from '../utils/format.js'

export default function ImportPage({ files, activeFile, busy, onAddFiles, onLoadSamples, onSelect, onRemove, onNavigate }) {
  const [previewRows, setPreviewRows] = useState(10)

  const menuFor = (f) =>
    f.status === 'error'
      ? [{ label: 'Hold to remove', hold: true, onSelect: () => onRemove(f.id) }]
      : [
          { label: 'Preview', onSelect: () => onSelect(f.id) },
          {
            label: 'Clean this file',
            onSelect: () => {
              onSelect(f.id)
              onNavigate('clean')
            },
          },
          {
            label: 'Validate',
            onSelect: () => {
              onSelect(f.id)
              onNavigate('validate')
            },
          },
          { separator: true },
          { label: 'Hold to remove', hold: true, onSelect: () => onRemove(f.id) },
        ]

  return (
    <>
      <PageHeader
        n="01"
        kicker="Import"
        title={
          <>
            Bring in your <em>data</em>.
          </>
        }
        lede="Add one or more CSV files. SheetPilot reads them in your browser, checks their structure, and never changes the originals."
      />

      <FilePicker onFiles={onAddFiles} onLoadSamples={onLoadSamples} busy={busy} compact={files.length > 0} />

      {files.length > 0 && (
        <section className="section">
          <SectionTitle title="Files" meta={`${files.length} added`} />
          <ul className="filelist">
            {files.map((f, i) => (
              <li
                key={f.id}
                className={`filerow filerow--${f.status} rise ${f.id === activeFile?.id ? 'is-active' : ''}`}
                style={{ '--i': i }}
              >
                <button
                  type="button"
                  className="filerow__main"
                  onClick={() => onSelect(f.id)}
                  disabled={f.status === 'error'}
                  aria-pressed={f.id === activeFile?.id}
                >
                  <span className="filerow__name">{f.name}</span>
                  <span className="filerow__meta">
                    {f.status === 'error'
                      ? f.error
                      : `${f.rows.length.toLocaleString()} rows · ${f.headers.length} columns · ${formatBytes(f.size)}`}
                  </span>
                </button>
                <StatusTag status={f.status} />
                <Menu label={`Actions for ${f.name}`} className="icon-btn icon-btn--more" items={menuFor(f)}>
                  <span className="dots" aria-hidden="true">
                    <span />
                    <span />
                    <span />
                  </span>
                </Menu>
              </li>
            ))}
          </ul>
        </section>
      )}

      {(busy || activeFile) && (
        <section className="section">
          <SectionTitle title="Preview" meta={activeFile && !busy ? activeFile.name : 'Reading…'} />
          <Handoff
            loading={busy || !activeFile}
            skeleton={
              <>
                <div className="sk-stats">
                  {[0, 1, 2].map((i) => (
                    <span key={i} className="sk" />
                  ))}
                </div>
                <SkeletonTable rows={6} cols={6} />
              </>
            }
          >
            {activeFile && (
              <div key={activeFile.id}>
                <div className="stats stats--3">
                  <Stat label="Rows" value={activeFile.rows.length} index={0} />
                  <Stat label="Columns" value={activeFile.headers.length} index={1} />
                  <Stat
                    label="Structure warnings"
                    value={activeFile.warnings.length}
                    tone={activeFile.warnings.length ? 'warn' : 'plain'}
                    index={2}
                  />
                </div>

                {activeFile.warnings.length > 0 && (
                  <ul className="notice">
                    {activeFile.warnings.map((w) => (
                      <li key={w}>{w}</li>
                    ))}
                  </ul>
                )}

                <div className="preview-bar">
                  <div className="colstrip" aria-label="Columns">
                    {activeFile.headers.map((h, i) => (
                      <span key={`${h}-${i}`} className="col-tag rise" style={{ '--i': i }}>
                        {h || '(blank)'}
                      </span>
                    ))}
                  </div>
                  <VelocitySlider
                    label="Rows to preview"
                    min={5}
                    max={Math.max(5, Math.min(100, activeFile.rows.length))}
                    value={Math.min(previewRows, Math.max(5, Math.min(100, activeFile.rows.length)))}
                    onChange={setPreviewRows}
                  />
                </div>

                <DataTable
                  headers={activeFile.headers}
                  rows={activeFile.rows}
                  limit={previewRows}
                  showWhitespace
                  caption={`First ${previewRows} rows of ${activeFile.name}`}
                />
                <p className="table-note">
                  First {Math.min(previewRows, activeFile.rows.length)} of {activeFile.rows.length.toLocaleString()} rows.
                  Dots mark extra spaces.
                </p>

                <div className="next">
                  <MagneticButton className="btn btn--primary" onClick={() => onNavigate('clean')}>
                    Continue to cleaning <IconArrow />
                  </MagneticButton>
                </div>
              </div>
            )}
          </Handoff>
        </section>
      )}
    </>
  )
}
