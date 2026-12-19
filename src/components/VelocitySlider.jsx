import { useEffect, useRef, useState } from 'react'
import { haptic } from '../hooks/useMediaQuery.js'

/**
 * Slider whose value bubble tilts with drag velocity, like something hanging
 * from the thumb, then swings back upright when you stop.
 */
export default function VelocitySlider({ label, min, max, step = 1, value, onChange, format = (v) => v }) {
  const trackRef = useRef(null)
  const [dragging, setDragging] = useState(false)
  const [tilt, setTilt] = useState(0)
  const last = useRef({ x: 0, t: 0 })
  const settle = useRef(0)
  useEffect(() => () => clearTimeout(settle.current), [])

  const pct = (value - min) / (max - min)

  const fromX = (clientX) => {
    const r = trackRef.current.getBoundingClientRect()
    const k = Math.min(1, Math.max(0, (clientX - r.left) / r.width))
    const v = Math.round((min + k * (max - min)) / step) * step
    if (v !== value) {
      onChange(v)
      if (v === min || v === max) haptic(6)
    }
  }

  return (
    <div className="vs">
      <div className="vs__head">
        <span>{label}</span>
        <span className="vs__value">{format(value)}</span>
      </div>
      <div
        ref={trackRef}
        className={`vs__track ${dragging ? 'is-drag' : ''}`}
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          setDragging(true)
          last.current = { x: e.clientX, t: performance.now() }
          fromX(e.clientX)
        }}
        onPointerMove={(e) => {
          if (!dragging) return
          const now = performance.now()
          const vx = (e.clientX - last.current.x) / Math.max(1, now - last.current.t)
          last.current = { x: e.clientX, t: now }
          setTilt(Math.max(-28, Math.min(28, -vx * 16)))
          clearTimeout(settle.current)
          settle.current = setTimeout(() => setTilt(0), 90)
          fromX(e.clientX)
        }}
        onPointerUp={() => {
          setDragging(false)
          setTilt(0)
        }}
        onPointerCancel={() => {
          setDragging(false)
          setTilt(0)
        }}
        onKeyDown={(e) => {
          const delta = { ArrowRight: step, ArrowUp: step, ArrowLeft: -step, ArrowDown: -step }[e.key]
          if (delta) {
            e.preventDefault()
            onChange(Math.min(max, Math.max(min, value + delta)))
          }
        }}
      >
        <span className="vs__fill" style={{ width: `${pct * 100}%` }} />
        <span className="vs__thumb" style={{ left: `${pct * 100}%` }}>
          <span
            className="vs__tip"
            style={{
              transform: `translateX(-50%) translateY(${dragging ? -4 : 0}px) rotate(${tilt}deg) scale(${dragging ? 1.08 : 1})`,
            }}
          >
            {format(value)}
          </span>
        </span>
      </div>
    </div>
  )
}
