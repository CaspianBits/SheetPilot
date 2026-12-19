import { useId, useLayoutEffect, useRef, useState } from 'react'
import { useCountUp } from '../hooks/useCountUp.js'
import { haptic } from '../hooks/useMediaQuery.js'
import MagneticButton from './MagneticButton.jsx'

/** Editorial page header: numbered kicker, serif title, short lede. */
export function PageHeader({ n, kicker, title, lede, children }) {
  return (
    <header className="page-head" data-n={n}>
      <div className="page-head__kicker rise" style={{ '--i': 0 }}>
        <span>{n}</span>
        <span className="rule" />
        <span>{kicker}</span>
      </div>
      <h1 className="page-head__title rise" style={{ '--i': 1 }}>
        {title}
      </h1>
      {lede && (
        <p className="page-head__lede rise" style={{ '--i': 2 }}>
          {lede}
        </p>
      )}
      {children && (
        <div className="page-head__actions rise" style={{ '--i': 3 }}>
          {children}
        </div>
      )}
    </header>
  )
}

export function SectionTitle({ title, meta, children }) {
  return (
    <div className="section-title">
      <h2>{title}</h2>
      <div className="section-title__side">
        {meta && <span className="section-title__meta">{meta}</span>}
        {children}
      </div>
    </div>
  )
}

/** A number that counts up when it changes. */
export function Stat({ label, value, tone = 'plain', index = 0, sub }) {
  const shown = useCountUp(value)
  return (
    <div className={`stat stat--${tone} rise`} style={{ '--i': index }}>
      <div className="stat__label">{label}</div>
      <div className="stat__value">{shown.toLocaleString()}</div>
      {sub && <div className="stat__sub">{sub}</div>}
    </div>
  )
}

export function Switch({ checked, onChange, label, description, disabled }) {
  const id = useId()
  // Only animate after the first interaction, so nothing squashes on page load.
  const [touched, setTouched] = useState(false)
  return (
    <label className={`switch ${disabled ? 'is-disabled' : ''}`} htmlFor={id}>
      <span className="switch__text">
        <span className="switch__label">{label}</span>
        {description && <span className="switch__desc">{description}</span>}
      </span>
      <input
        id={id}
        type="checkbox"
        role="switch"
        className="switch__input"
        checked={checked}
        disabled={disabled}
        onChange={(e) => {
          setTouched(true)
          haptic(6)
          onChange(e.target.checked)
        }}
      />
      <span className={`switch__track ${touched ? (checked ? 'squash-on' : 'squash-off') : ''}`} aria-hidden="true">
        <span className="switch__thumb" />
      </span>
    </label>
  )
}

export function SelectField({ label, value, onChange, options, hint, disabled }) {
  const id = useId()
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="select">
        <select id={id} value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)}>
          {options.map((o) =>
            typeof o === 'string' ? (
              <option key={o} value={o}>
                {o}
              </option>
            ) : (
              <option key={o.value} value={o.value} disabled={o.disabled}>
                {o.label}
              </option>
            ),
          )}
        </select>
      </div>
      {hint && <p className="field__hint">{hint}</p>}
    </div>
  )
}

/** Toggle chips for picking several columns. */
export function ChipGroup({ label, hint, options, selected, onChange }) {
  const toggle = (o) => onChange(selected.includes(o) ? selected.filter((x) => x !== o) : [...selected, o])
  return (
    <fieldset className="field chipfield">
      <legend>{label}</legend>
      <div className="chips">
        {options.map((o) => (
          <button
            key={o}
            type="button"
            className="chip-toggle"
            aria-pressed={selected.includes(o)}
            onClick={() => toggle(o)}
          >
            <span className="chip-toggle__tick" aria-hidden="true" />
            {o || '(blank)'}
          </button>
        ))}
      </div>
      {hint && <p className="field__hint">{hint}</p>}
    </fieldset>
  )
}

/**
 * Segmented tabs with a gliding pill. The leading edge moves first and the
 * trailing edge follows, so the pill stretches toward the target, then settles.
 */
export function Segmented({ options, value, onChange, label, size }) {
  const ref = useRef(null)
  const prev = useRef(null)
  const [ind, setInd] = useState(null)
  const signature = options.map((o) => `${o.value}:${o.count ?? ''}`).join('|')

  useLayoutEffect(() => {
    const measure = () => {
      const box = ref.current
      const el = box?.querySelector('[aria-selected="true"]')
      if (!el) return
      const left = el.offsetLeft
      const right = box.clientWidth - (el.offsetLeft + el.offsetWidth)
      const dir = prev.current && left < prev.current.left ? 'l' : 'r'
      prev.current = { left, right }
      setInd({ left, right, dir })
    }
    measure()
    const ro = new ResizeObserver(measure)
    if (ref.current) ro.observe(ref.current)
    return () => ro.disconnect()
  }, [value, signature])

  return (
    <div ref={ref} className={`seg ${size === 'sm' ? 'seg--sm' : ''}`} role="tablist" aria-label={label}>
      {ind && <span className={`seg__ind seg__ind--${ind.dir}`} style={{ left: ind.left, right: ind.right }} />}
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={value === o.value}
          disabled={o.disabled}
          className="seg__btn"
          onClick={() => {
            if (o.value !== value) haptic(4)
            onChange(o.value)
          }}
        >
          {o.label}
          {o.count != null && <span className="seg__count">{o.count.toLocaleString()}</span>}
        </button>
      ))}
    </div>
  )
}

/** Small grid of cells that blink in sequence. A spreadsheet motif, not an illustration. */
export function EmptyState({ title, body, action, onAction }) {
  return (
    <div className="empty">
      <div className="empty__grid" aria-hidden="true">
        {Array.from({ length: 12 }, (_, i) => (
          <span key={i} style={{ '--i': i }} />
        ))}
      </div>
      <h2 className="rise" style={{ '--i': 1 }}>
        {title}
      </h2>
      <p className="rise" style={{ '--i': 2 }}>
        {body}
      </p>
      {action && (
        <div className="rise" style={{ '--i': 3 }}>
          <MagneticButton className="btn btn--primary" onClick={onAction}>
            {action}
          </MagneticButton>
        </div>
      )}
    </div>
  )
}

export function StatusTag({ status }) {
  const label = { ready: 'Ready', warning: 'Check', error: 'Rejected' }[status] ?? status
  return <span className={`tag tag--${status}`}>{label}</span>
}
