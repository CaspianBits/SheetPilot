import { useEffect, useRef, useState } from 'react'
import { haptic, wait } from '../hooks/useMediaQuery.js'
import { IconCheck } from './Icons.jsx'

/**
 * Button to progress: on press the button collapses into a thin progress bar
 * with a live percentage, then reopens as a confirmation before resetting.
 * `onRun` may return a promise; the bar waits for it.
 */
export default function ProgressButton({
  onRun,
  children,
  icon,
  doneLabel = 'Done',
  variant = 'primary',
  minDuration = 850,
  disabled,
  className = '',
  block,
}) {
  const [state, setState] = useState('idle')
  const [p, setP] = useState(0)
  const alive = useRef(true)
  useEffect(
    () => () => {
      alive.current = false
    },
    [],
  )

  const run = async () => {
    if (state !== 'idle') return
    setState('working')
    setP(0)
    const t0 = performance.now()
    let frame
    const tick = (now) => {
      const k = Math.min(1, (now - t0) / minDuration)
      if (alive.current) setP(0.92 * (1 - Math.pow(1 - k, 2.2)))
      if (k < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)

    try {
      await Promise.all([Promise.resolve().then(onRun), wait(minDuration)])
    } finally {
      cancelAnimationFrame(frame)
    }
    if (!alive.current) return
    setP(1)
    await wait(240)
    if (!alive.current) return
    setState('done')
    haptic(10)
    await wait(1500)
    if (!alive.current) return
    setState('idle')
    setP(0)
  }

  return (
    <button
      type="button"
      className={`pbtn pbtn--${variant} is-${state} ${block ? 'pbtn--block' : ''} ${className}`}
      style={{ '--p': p }}
      onClick={run}
      disabled={disabled}
      aria-busy={state === 'working'}
    >
      <span className="pbtn__shape" aria-hidden="true">
        <span className="pbtn__fill" />
      </span>
      <span className="pbtn__label">
        {icon}
        {children}
      </span>
      <span className="pbtn__pct" aria-hidden="true">
        {Math.round(p * 100)}%
      </span>
      <span className="pbtn__done" aria-live="polite">
        {state === 'done' && (
          <>
            <IconCheck />
            {doneLabel}
          </>
        )}
      </span>
    </button>
  )
}
