import { useEffect, useState } from 'react'
import { useCountUp } from '../hooks/useCountUp.js'

export const DIFF_KINDS = [
  { id: 'added', label: 'Added' },
  { id: 'removed', label: 'Removed' },
  { id: 'modified', label: 'Modified' },
  { id: 'unchanged', label: 'Unchanged' },
]

function LegendItem({ kind, count, total, active, onSelect, index }) {
  const shown = useCountUp(count)
  const pct = total ? Math.round((count / total) * 100) : 0
  return (
    <button
      type="button"
      className={`legend rise ${active ? 'is-active' : ''}`}
      style={{ '--i': index }}
      onClick={() => onSelect?.(kind.id)}
      aria-pressed={active}
    >
      <span className="legend__label">
        <span className={`swatch seg--${kind.id}`} />
        {kind.label}
      </span>
      <span className="legend__value">{shown.toLocaleString()}</span>
      <span className="legend__pct">{pct}%</span>
    </button>
  )
}

/** Proportional bar of the four outcomes. Segments grow in on mount and act as filters. */
export default function DiffBar({ summary, active, onSelect }) {
  const [grown, setGrown] = useState(false)
  useEffect(() => {
    let inner
    const outer = requestAnimationFrame(() => {
      inner = requestAnimationFrame(() => setGrown(true))
    })
    return () => {
      cancelAnimationFrame(outer)
      cancelAnimationFrame(inner)
    }
  }, [])

  const total = DIFF_KINDS.reduce((s, k) => s + summary[k.id], 0)

  return (
    <div className={`diffbar ${active ? 'has-active' : ''}`}>
      <div
        className="diffbar__track"
        role="img"
        aria-label={DIFF_KINDS.map((k) => `${summary[k.id]} ${k.label.toLowerCase()}`).join(', ')}
      >
        {DIFF_KINDS.map(
          (k, i) =>
            summary[k.id] > 0 && (
              <button
                key={k.id}
                type="button"
                tabIndex={-1}
                className={`diffbar__seg seg--${k.id} ${active === k.id ? 'is-active' : ''}`}
                style={{ flexGrow: grown ? summary[k.id] : 0.0001, transitionDelay: `${i * 90}ms` }}
                onClick={() => onSelect?.(k.id)}
                title={`${summary[k.id]} ${k.label.toLowerCase()}`}
              />
            ),
        )}
      </div>
      <div className="diffbar__legend">
        {DIFF_KINDS.map((k, i) => (
          <LegendItem
            key={k.id}
            kind={k}
            count={summary[k.id]}
            total={total}
            active={active === k.id}
            onSelect={onSelect}
            index={i}
          />
        ))}
      </div>
    </div>
  )
}
