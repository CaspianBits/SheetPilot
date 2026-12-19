import { useEffect, useState } from 'react'
import { useMediaQuery } from '../hooks/useMediaQuery.js'

// Deterministic "random" widths so skeletons don't jump between renders.
const widths = [72, 48, 88, 60, 40, 80, 56, 68, 44, 92]

export function SkeletonTable({ rows = 6, cols = 5 }) {
  return (
    <div className="sk-table" aria-hidden="true">
      <div className="sk-row sk-row--head">
        {Array.from({ length: cols }, (_, c) => (
          <span key={c} className="sk" style={{ width: `${36 + (c * 13) % 30}%` }} />
        ))}
      </div>
      {Array.from({ length: rows }, (_, r) => (
        <div key={r} className="sk-row" style={{ '--i': r }}>
          {Array.from({ length: cols }, (_, c) => (
            <span key={c} className="sk" style={{ width: `${widths[(r * 3 + c) % widths.length]}%` }} />
          ))}
        </div>
      ))}
    </div>
  )
}

export function SkeletonResult() {
  return (
    <div className="sk-result" aria-hidden="true">
      <span className="sk sk--bar" />
      <div className="sk-legend">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i}>
            <span className="sk" style={{ width: '50%', height: 10 }} />
            <span className="sk" style={{ width: '30%', height: 34, marginTop: 10 }} />
          </div>
        ))}
      </div>
      {Array.from({ length: 4 }, (_, i) => (
        <span key={i} className="sk sk--card" style={{ '--i': i }} />
      ))}
    </div>
  )
}

/**
 * Skeleton handoff: while loading, a skeleton holds the layout. When data
 * arrives the content sharpens in underneath while the skeleton dissolves on top.
 */
export function Handoff({ loading, skeleton, children }) {
  const [showSkeleton, setShowSkeleton] = useState(loading)
  useEffect(() => {
    if (loading) {
      setShowSkeleton(true)
      return undefined
    }
    const t = setTimeout(() => setShowSkeleton(false), 420)
    return () => clearTimeout(t)
  }, [loading])

  return (
    <div className="handoff" aria-busy={loading}>
      {!loading && <div className="handoff__content">{children}</div>}
      {showSkeleton && <div className={`handoff__sk ${loading ? '' : 'is-leaving'}`}>{skeleton}</div>}
    </div>
  )
}

/** On phones the controls panel folds into a disclosure; on desktop it is always open. */
export function Collapsible({ title, summary, children }) {
  const mobile = useMediaQuery('(max-width: 900px)')
  const [open, setOpen] = useState(false)
  if (!mobile) return children
  return (
    <div className={`collapse ${open ? 'is-open' : ''}`}>
      <button type="button" className="collapse__head" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <span className="collapse__title">{title}</span>
        <span className="collapse__sum">{summary}</span>
        <span className="rc__chev" aria-hidden="true" />
      </button>
      <div className="collapse__body">
        <div className="collapse__inner">{children}</div>
      </div>
    </div>
  )
}
