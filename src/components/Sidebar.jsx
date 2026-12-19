import { useLayoutEffect, useRef, useState } from 'react'
import ThemeToggle from './ThemeToggle.jsx'
import Menu from './Menu.jsx'
import { haptic } from '../hooks/useMediaQuery.js'

/**
 * Desktop: a persistent sidebar with a vertical step list.
 * Phone: the same markup becomes a top bar plus a floating bottom tab bar.
 *
 * In both, one pill glides between steps. Its leading edge moves first and the
 * trailing edge catches up, so it stretches toward the step you tapped.
 */
export default function Sidebar({ steps, page, onNavigate, done, files, activeId, onSelectFile, theme, onToggleTheme }) {
  const navRef = useRef(null)
  const prev = useRef(null)
  const [ind, setInd] = useState(null)

  useLayoutEffect(() => {
    const measure = () => {
      const nav = navRef.current
      const el = nav?.querySelector(`[data-step="${page}"]`)
      if (!el) return
      const box = {
        left: el.offsetLeft,
        top: el.offsetTop,
        right: nav.clientWidth - (el.offsetLeft + el.offsetWidth),
        bottom: nav.clientHeight - (el.offsetTop + el.offsetHeight),
      }
      let dir = 'none'
      if (prev.current) {
        const dx = box.left - prev.current.left
        const dy = box.top - prev.current.top
        if (Math.abs(dx) > Math.abs(dy)) dir = dx > 0 ? 'right' : 'left'
        else if (dy !== 0) dir = dy > 0 ? 'down' : 'up'
      }
      prev.current = box
      setInd({ ...box, dir })
    }
    measure()
    const ro = new ResizeObserver(measure)
    if (navRef.current) ro.observe(navRef.current)
    return () => ro.disconnect()
  }, [page])

  const usable = files.filter((f) => f.status !== 'error')
  const active = usable.find((f) => f.id === activeId)

  return (
    <aside className="sidebar">
      <div className="brand">
        <span className="brand__mark" aria-hidden="true">
          <span />
          <span />
          <span />
          <span />
        </span>
        <span className="brand__name">SheetPilot</span>
      </div>

      <nav ref={navRef} className="steps" aria-label="Workflow">
        {ind && (
          <span
            className={`steps__indicator dir-${ind.dir}`}
            aria-hidden="true"
            style={{ left: ind.left, top: ind.top, right: ind.right, bottom: ind.bottom }}
          />
        )}
        {steps.map((s) => (
          <button
            key={s.id}
            type="button"
            data-step={s.id}
            className={`step ${page === s.id ? 'is-active' : ''}`}
            aria-current={page === s.id ? 'page' : undefined}
            onClick={() => {
              if (s.id !== page) haptic(5)
              onNavigate(s.id)
            }}
          >
            <span className="step__n">{s.n}</span>
            <span className="step__text">
              <span className="step__label">{s.label}</span>
              <span className="step__hint">{s.hint}</span>
            </span>
            <span className={`step__dot ${done[s.id] ? 'is-done' : ''}`}>
              <span className="sr-only">{done[s.id] ? 'complete' : 'not started'}</span>
            </span>
          </button>
        ))}
      </nav>

      <div className="sidebar__files">
        <div className="eyebrow">Files · {usable.length}</div>
        {usable.length === 0 ? (
          <p className="sidebar__empty">No files yet.</p>
        ) : (
          <ul>
            {usable.map((f) => (
              <li key={f.id}>
                <button
                  type="button"
                  className={`sfile ${f.id === activeId ? 'is-active' : ''}`}
                  onClick={() => onSelectFile(f.id)}
                  title={f.name}
                >
                  <span className="sfile__name">{f.name}</span>
                  <span className="sfile__meta">{f.rows.length.toLocaleString()} rows</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Phone only: the active file as a chip that opens a menu. */}
      <div className="mfile">
        <Menu
          label="Choose active file"
          className="mfile__chip"
          align="end"
          items={[
            ...usable.map((f) => ({
              key: f.id,
              label: f.name,
              hint: `${f.rows.length}`,
              checked: f.id === activeId,
              onSelect: () => onSelectFile(f.id),
            })),
            ...(usable.length ? [{ separator: true }] : []),
            { label: 'Add files…', onSelect: () => onNavigate('import') },
          ]}
        >
          <span className="mfile__dot" aria-hidden="true" />
          <span className="mfile__name">{active ? active.name : 'No file'}</span>
        </Menu>
      </div>

      <div className="sidebar__foot">
        <ThemeToggle theme={theme} onToggle={onToggleTheme} />
        <p className="privacy">Processed locally. Nothing leaves this browser.</p>
      </div>
    </aside>
  )
}
