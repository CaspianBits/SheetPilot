import { useEffect, useRef, useState } from 'react'

const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Animates a number from its previous value to `target` with an ease-out curve. */
export function useCountUp(target, duration = 800) {
  const [value, setValue] = useState(reducedMotion() ? target : 0)
  const current = useRef(value)

  useEffect(() => {
    if (reducedMotion()) {
      current.current = target
      setValue(target)
      return undefined
    }
    const from = current.current
    const start = performance.now()
    let frame

    const tick = (now) => {
      const p = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - p, 3)
      const next = Math.round(from + (target - from) * eased)
      current.current = next
      setValue(next)
      if (p < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [target, duration])

  return value
}
