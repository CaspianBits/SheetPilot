import { useEffect, useMemo, useState } from 'react'
import DataTable from '../components/DataTable.jsx'
import DiffBar, { DIFF_KINDS } from '../components/DiffBar.jsx'
import ReportCard from '../components/ReportCard.jsx'
import { IconArrow, IconSwap } from '../components/Icons.jsx'
import MagneticButton from '../components/MagneticButton.jsx'
import ProgressButton from '../components/ProgressButton.jsx'
import SearchExpand from '../components/SearchExpand.jsx'
import { Handoff, SkeletonResult } from '../components/Skeleton.jsx'
import { EmptyState, PageHeader, SectionTitle, Segmented, SelectField, Switch } from '../components/ui.jsx'
import { guessIdColumn } from '../utils/csvUtils.js'
import { sharedColumns } from '../utils/comparator.js'

const PAGE = 40

export default function ComparePage({ files, getData, comparison, comparing, onCompare, onNavigate }) {
  const ready = files.filter((f) => f.status !== 'error')
  return (
    <>
      <PageHeader
        n="04"
        kicker="Reconcile"
        title={
          <>
            What <em>changed</em>?
          </>
        }
        lede="Pick the original file and the updated one, then the column that identifies each record. SheetPilot matches rows by that key and reports every difference."
      />
      {ready.length < 2 ? (
        <EmptyState
          title="Reconciliation needs two files."
          body={`You have ${ready.length} usable file${ready.length === 1 ? '' : 's'}. Import an older and a newer version of the same dataset.`}
          action="Go to import"
          onAction={() => onNavigate('import')}
        />
      ) : (
        <CompareWorkbench ready={ready} getData={getData} comparison={comparison} comparing={comparing} onCompare={onCompare} onNavigate={onNavigate} />
      )}
    </>
  )
}

function CompareWorkbench({ ready, getData, comparison, comparing, onCompare, onNavigate }) {
  const valid = (id) => ready.some((f) => f.id === id)
  const [baseId, setBaseId] = useState(valid(comparison?.baseId) ? comparison.baseId : ready[0].id)
  const [targetId, setTargetId] = useState(valid(comparison?.targetId) ? comparison.targetId : ready[1].id)
  const [useCleaned, setUseCleaned] = useState(comparison?.useCleaned ?? true)
  const [spin, setSpin] = useState(0)

  const base = getData(baseId, useCleaned)
  const target = getData(targetId, useCleaned)
  const shared = useMemo(() => sharedColumns(base?.headers, target?.headers).filter(Boolean), [base, target])
  const [key, setKey] = useState(comparison?.key ?? guessIdColumn(shared))

  useEffect(() => {
    if (!shared.includes(key)) setKey(guessIdColumn(shared))
  }, [shared, key])

  const sameFile = baseId === targetId
  const canRun = !sameFile && key && shared.includes(key)
  const isCurrent =
    comparison &&
    comparison.baseId === baseId &&
    comparison.targetId === targetId &&
    comparison.key === key &&
    comparison.useCleaned === useCleaned

  const fileOptions = ready.map((f) => ({ value: f.id, label: f.name }))

  return (
    <>
      <div className="compare-setup rise" style={{ '--i': 3 }}>
        <div className="compare-pick">
          <SelectField label="Original (older)" value={baseId} onChange={setBaseId} options={fileOptions} />
          <button
            type="button"
            className="swap"
            aria-label="Swap original and updated files"
            style={{ transform: `rotate(${spin * 180}deg)` }}
            onClick={() => {
              setSpin((s) => s + 1)
              setBaseId(targetId)
              setTargetId(baseId)
            }}
          >
            <IconSwap />
          </button>
          <SelectField label="Updated (newer)" value={targetId} onChange={setTargetId} options={fileOptions} />
        </div>
        <div className="compare-opts">
          <SelectField
            label="Match records on"
            value={key}
            onChange={setKey}
            options={shared.length ? shared : [{ value: '', label: 'No shared columns', disabled: true }]}
            hint="Only columns present in both files can be used."
          />
          <Switch
            label="Use cleaned versions"
            description="When cleaning has been applied to a file, compare its cleaned rows."
            checked={useCleaned}
            onChange={setUseCleaned}
          />
          <div className="compare-run">
            <ProgressButton
              variant="accent"
              disabled={!canRun}
              doneLabel="Compared"
              minDuration={750}
              onRun={() => onCompare({ baseId, targetId, key, useCleaned })}
            >
              {isCurrent ? 'Run again' : 'Compare files'} <IconArrow />
            </ProgressButton>
            {sameFile && <p className="field__hint field__hint--warn">Choose two different files.</p>}
            {comparison && !isCurrent && !sameFile && (
              <p className="field__hint">Settings changed since the last comparison.</p>
            )}
          </div>
        </div>
      </div>

      {(comparison || comparing) && (
        <section className="section">
          <Handoff loading={comparing} skeleton={<SkeletonResult />}>
            {comparison && <CompareResult key={comparison.ranAt} comparison={comparison} onNavigate={onNavigate} />}
          </Handoff>
        </section>
      )}
    </>
  )
}

function CompareResult({ comparison, onNavigate }) {
  const { result } = comparison
  const firstNonEmpty = ['modified', 'added', 'removed', 'unchanged'].find((k) => result.summary[k] > 0) ?? 'modified'
  const [filter, setFilter] = useState(firstNonEmpty)
  const [query, setQuery] = useState('')
  const [limit, setLimit] = useState(PAGE)

  const items = useMemo(() => {
    const list = result[filter]
    const q = query.trim().toLowerCase()
    if (!q) return list
    return list.filter((x) => {
      const values = x.row ? Object.values(x.row) : [...Object.values(x.before), ...Object.values(x.after)]
      return x.key.toLowerCase().includes(q) || values.some((v) => String(v).toLowerCase().includes(q))
    })
  }, [result, filter, query])

  const changes = Object.entries(result.columnChangeCounts).sort((a, b) => b[1] - a[1])
  const maxChange = changes[0]?.[1] ?? 1

  return (
    <div>
      <SectionTitle
        title="Result"
        meta={`${comparison.baseName} → ${comparison.targetName} · on ${result.key}`}
      />

      <DiffBar
        summary={result.summary}
        active={filter}
        onSelect={(k) => {
          setFilter(k)
          setLimit(PAGE)
        }}
      />

      {result.warnings.length > 0 && (
        <ul className="notice">
          {result.warnings.map((w) => (
            <li key={w}>{w}</li>
          ))}
        </ul>
      )}

      {changes.length > 0 && (
        <div className="colchart">
          <div className="panel-title">Changes by column</div>
          {changes.map(([col, n], i) => (
            <div key={col} className="colchart__row rise" style={{ '--i': i }}>
              <span className="colchart__name">{col}</span>
              <span className="colchart__track">
                <span className="colchart__fill" style={{ width: `${(n / maxChange) * 100}%`, '--i': i }} />
              </span>
              <span className="colchart__n">{n}</span>
            </div>
          ))}
        </div>
      )}

      <div className="result-bar">
        <Segmented
          label="Show records"
          size="sm"
          value={filter}
          onChange={(v) => {
            setFilter(v)
            setLimit(PAGE)
          }}
          options={DIFF_KINDS.map((k) => ({ value: k.id, label: k.label, count: result.summary[k.id] }))}
        />
        <SearchExpand value={query} onChange={setQuery} placeholder={`Search ${result.key} or values`} label="Search records" />
      </div>

      <div key={filter} className="result-list">
        {items.length === 0 ? (
          <p className="quiet">{query ? 'No records match your search.' : `No ${filter} records.`}</p>
        ) : filter === 'modified' ? (
          items
            .slice(0, limit)
            .map((m, i) => (
              <ReportCard key={m.key} item={m} keyColumn={result.key} columns={result.columns} index={i} defaultOpen={i === 0} />
            ))
        ) : (
          <DataTable
            headers={result.columns}
            rows={items.slice(0, limit).map((x) => x.row)}
            showNumbers={false}
            rowClass={() => `row--${filter}`}
            caption={`${filter} records`}
          />
        )}
        {items.length > limit && (
          <button type="button" className="btn btn--ghost more" onClick={() => setLimit((l) => l + PAGE)}>
            Show {Math.min(PAGE, items.length - limit)} more
          </button>
        )}
      </div>

      <div className="next">
        <MagneticButton className="btn btn--primary" onClick={() => onNavigate('export')}>
          Continue to export <IconArrow />
        </MagneticButton>
      </div>
    </div>
  )
}
