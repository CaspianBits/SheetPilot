import { useCallback, useEffect, useRef, useState } from 'react'
import Sidebar from './components/Sidebar.jsx'
import { ToastProvider, useToast } from './components/Toast.jsx'
import ImportPage from './pages/ImportPage.jsx'
import CleanPage from './pages/CleanPage.jsx'
import ValidatePage from './pages/ValidatePage.jsx'
import ComparePage from './pages/ComparePage.jsx'
import ExportPage from './pages/ExportPage.jsx'
import { useTheme } from './hooks/useTheme.js'
import { wait } from './hooks/useMediaQuery.js'
import { checkFileMeta, parseCsvText } from './utils/csvUtils.js'
import { compareDatasets } from './utils/comparator.js'

export const STEPS = [
  { id: 'import', n: '01', label: 'Import', hint: 'Upload and preview' },
  { id: 'clean', n: '02', label: 'Clean', hint: 'Trim, normalise, dedupe' },
  { id: 'validate', n: '03', label: 'Validate', hint: 'Missing and invalid values' },
  { id: 'compare', n: '04', label: 'Reconcile', hint: 'Compare two versions' },
  { id: 'export', n: '05', label: 'Export', hint: 'CSV and Markdown' },
]

const SAMPLES = ['customers-november.csv', 'customers-december.csv']

let nextFileId = 1

/** Reads and parses one File. Never throws: problems become an 'error' entry. */
async function readFile(file) {
  const base = { id: `f${nextFileId++}`, name: file.name, size: file.size }
  const meta = checkFileMeta(file)
  if (!meta.ok) return { ...base, status: 'error', error: meta.reason, headers: [], rows: [], warnings: [] }

  try {
    const parsed = parseCsvText(await file.text())
    if (!parsed.ok) {
      return { ...base, status: 'error', error: parsed.error, headers: [], rows: [], warnings: parsed.warnings }
    }
    return {
      ...base,
      status: parsed.warnings.length ? 'warning' : 'ready',
      error: null,
      headers: parsed.headers,
      rows: parsed.rows,
      warnings: parsed.warnings,
    }
  } catch {
    return { ...base, status: 'error', error: 'This file could not be read.', headers: [], rows: [], warnings: [] }
  }
}

function Workspace() {
  const toast = useToast()
  const [theme, toggleTheme] = useTheme()
  const [page, setPage] = useState('import')
  const [files, setFiles] = useState([])
  const [activeId, setActiveId] = useState(null)
  const [cleanResults, setCleanResults] = useState({})
  const [comparison, setComparison] = useState(null)
  const [busy, setBusy] = useState(false)
  const [comparing, setComparing] = useState(false)
  const [direction, setDirection] = useState('fwd')
  const [validated, setValidated] = useState(false)
  const [exported, setExported] = useState(false)
  const mainRef = useRef(null)
  const pageRef = useRef('import')

  const activeFile = files.find((f) => f.id === activeId && f.status !== 'error') ?? null

  const navigate = useCallback((id) => {
    const from = STEPS.findIndex((s) => s.id === pageRef.current)
    const to = STEPS.findIndex((s) => s.id === id)
    setDirection(to >= from ? 'fwd' : 'back')
    pageRef.current = id
    setPage(id)
    mainRef.current?.scrollTo({ top: 0 })
    window.scrollTo({ top: 0 })
  }, [])

  const addFiles = useCallback(
    async (fileList) => {
      const list = Array.from(fileList)
      if (!list.length) return
      setBusy(true)
      // A short minimum keeps the skeleton from flashing on small files.
      const [loaded] = await Promise.all([Promise.all(list.map(readFile)), wait(550)])
      setBusy(false)
      setFiles((prev) => [...prev, ...loaded])

      const good = loaded.filter((f) => f.status !== 'error')
      const bad = loaded.length - good.length
      if (good.length) setActiveId(good[0].id)
      if (good.length) toast(`Imported ${good.length} file${good.length > 1 ? 's' : ''}`, 'success')
      if (bad) toast(`${bad} file${bad > 1 ? 's were' : ' was'} rejected`, 'error')
    },
    [toast],
  )

  const loadSamples = useCallback(async () => {
    try {
      const loaded = await Promise.all(
        SAMPLES.map(async (name) => {
          const res = await fetch(`${import.meta.env.BASE_URL}samples/${name}`)
          const text = await res.text()
          return new File([text], name, { type: 'text/csv' })
        }),
      )
      addFiles(loaded)
    } catch {
      toast('Sample files could not be loaded', 'error')
    }
  }, [addFiles, toast])

  const removeFile = useCallback(
    (id) => {
      setFiles((prev) => {
        const rest = prev.filter((f) => f.id !== id)
        if (id === activeId) setActiveId(rest.find((f) => f.status !== 'error')?.id ?? null)
        return rest
      })
      setCleanResults(({ [id]: _removed, ...rest }) => rest)
      setComparison((c) => (c && (c.baseId === id || c.targetId === id) ? null : c))
    },
    [activeId],
  )

  const applyCleaning = useCallback(
    (id, options, result) => {
      setCleanResults((prev) => ({ ...prev, [id]: { ...result, options, ranAt: Date.now() } }))
      const s = result.stats
      toast(`Cleaned: ${s.duplicatesRemoved} duplicates removed, ${s.trimmedCells + s.normalizedEmails} cells fixed`, 'success')
    },
    [toast],
  )

  const getData = useCallback(
    (id, preferCleaned = true) => {
      const file = files.find((f) => f.id === id)
      if (!file) return null
      const cleaned = cleanResults[id]
      if (preferCleaned && cleaned) return { file, headers: cleaned.headers, rows: cleaned.rows, cleaned: true }
      return { file, headers: file.headers, rows: file.rows, cleaned: false }
    },
    [files, cleanResults],
  )

  const runCompare = useCallback(
    async ({ baseId, targetId, key, useCleaned }) => {
      setComparing(true)
      await wait(650)
      const base = getData(baseId, useCleaned)
      const target = getData(targetId, useCleaned)
      const result = compareDatasets(base.rows, target.rows, key, {
        baseHeaders: base.headers,
        targetHeaders: target.headers,
      })
      setComparison({
        baseId,
        targetId,
        key,
        useCleaned,
        baseName: base.file.name,
        targetName: target.file.name,
        result,
        ranAt: Date.now(),
      })
      setComparing(false)
      const s = result.summary
      toast(`${s.added} added, ${s.removed} removed, ${s.modified} modified`, 'success')
    },
    [getData, toast],
  )

  const markValidated = useCallback(() => setValidated(true), [])
  const markExported = useCallback(() => setExported(true), [])

  // Spotlight: a soft light follows the cursor across cards (mouse only).
  useEffect(() => {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return undefined
    const SELECTOR = '.drop, .rc, .export, .collapse, .legend, .stats, .table-wrap, .filerow'
    const onMove = (e) => {
      const el = e.target.closest?.(SELECTOR)
      if (!el) return
      const r = el.getBoundingClientRect()
      el.style.setProperty('--sx', `${e.clientX - r.left}px`)
      el.style.setProperty('--sy', `${e.clientY - r.top}px`)
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [])

  // Keyboard shortcuts: Alt + 1..5 jumps between steps.
  useEffect(() => {
    const onKey = (e) => {
      if (!e.altKey) return
      const step = STEPS[Number(e.key) - 1]
      if (step) {
        e.preventDefault()
        navigate(step.id)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [navigate])

  const done = {
    import: files.some((f) => f.status !== 'error'),
    clean: Object.keys(cleanResults).length > 0,
    validate: validated,
    compare: Boolean(comparison),
    export: exported,
  }

  let content
  if (page === 'import') {
    content = (
      <ImportPage
        files={files}
        activeFile={activeFile}
        busy={busy}
        onAddFiles={addFiles}
        onLoadSamples={loadSamples}
        onSelect={setActiveId}
        onRemove={removeFile}
        onNavigate={navigate}
      />
    )
  } else if (page === 'clean') {
    content = (
      <CleanPage
        activeFile={activeFile}
        result={activeFile ? cleanResults[activeFile.id] : null}
        onApply={applyCleaning}
        onNavigate={navigate}
      />
    )
  } else if (page === 'validate') {
    content = (
      <ValidatePage
        activeFile={activeFile}
        cleaned={activeFile ? cleanResults[activeFile.id] ?? null : null}
        onNavigate={navigate}
        onVisited={markValidated}
      />
    )
  } else if (page === 'compare') {
    content = (
      <ComparePage
        files={files}
        getData={getData}
        comparison={comparison}
        comparing={comparing}
        onCompare={runCompare}
        onNavigate={navigate}
      />
    )
  } else {
    content = (
      <ExportPage
        files={files}
        cleanResults={cleanResults}
        comparison={comparison}
        activeId={activeId}
        onExported={markExported}
        onNavigate={navigate}
      />
    )
  }

  return (
    <div className="app">
      <div className="backdrop" aria-hidden="true">
        <span className="blob blob--1" />
        <span className="blob blob--2" />
        <span className="blob blob--3" />
        <span className="grain" />
      </div>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <Sidebar
        steps={STEPS}
        page={page}
        onNavigate={navigate}
        done={done}
        files={files}
        activeId={activeId}
        onSelectFile={setActiveId}
        theme={theme}
        onToggleTheme={toggleTheme}
      />
      <main className="main" id="main" ref={mainRef}>
        <div className={`page page--${direction}`} key={page}>
          {content}
        </div>
      </main>
    </div>
  )
}

export default function App() {
  return (
    <ToastProvider>
      <Workspace />
    </ToastProvider>
  )
}
