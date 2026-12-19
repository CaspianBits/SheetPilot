import { useEffect, useRef, useState } from 'react'
import { haptic } from '../hooks/useMediaQuery.js'

/**
 * Hold to confirm. A fill sweeps across while the button is held; letting go
 * early drains it back. The label turns white exactly where the fill has reached.
 * Works with mouse, touch, and Space / Enter.
 */
export default function HoldButton({ onConfirm, children, duration = 900, className = '', ...rest }) {
  const [progress, setProgress] = useState(0)
  const value = useRef(0)
  const frame = useRef(0)
  const holding = useRef(false)
  const done = useRef(false)

  useEffect(() => () => cancelAnimationFrame(frame.current), [])

  const run = (direction) => {
    cancelAnimationFrame(frame.current)
    let last = performance.now()
    const tick = (now) => {
      const dt = now - last
      last = now
      const delta = direction > 0 ? dt / duration : -dt / (duration * 0.4)
      value.current = Math.min(1, Math.max(0, value.current + delta))
      setProgress(value.current)

      if (direction > 0 && value.current >= 1) {
        done.current = true
        haptic(16)
        onConfirm()
        return
      }
      if (direction < 0 && value.current <= 0) return
      frame.current = requestAnimationFrame(tick)
    }
    frame.current = requestAnimationFrame(tick)
  }

  const begin = () => {
    if (done.current) return
    holding.current = true
    haptic(5)
    run(1)
  }
  const end = () => {
    if (!holding.current) return
    holding.current = false
    if (!done.current) run(-1)
  }

  return (
    <button
      type="button"
      {...rest}
      className={`hold ${className} ${progress > 0 ? 'is-holding' : ''}`}
      style={{ ...rest.style, '--p': progress }}
      onPointerDown={(e) => {
        if (e.button === 0) begin()
      }}
      onPointerUp={end}
      onPointerLeave={end}
      onPointerCancel={end}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
          e.preventDefault()
          begin()
        }
        rest.onKeyDown?.(e)
      }}
      onKeyUp={(e) => {
        if (e.key === ' ' || e.key === 'Enter') end()
      }}
    >
      <span className="hold__fill" aria-hidden="true" />
      <span className="hold__label">{children}</span>
      <span className="hold__label hold__label--over" aria-hidden="true">
        {children}
      </span>
    </button>
  )
}
