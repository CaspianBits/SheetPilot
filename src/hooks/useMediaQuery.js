import { useEffect, useState } from 'react'

const match = (q) => typeof window !== 'undefined' && window.matchMedia(q).matches

/** Re-renders when a CSS media query starts or stops matching. */
export function useMediaQuery(query) {
  const [matches, setMatches] = useState(() => match(query))
  useEffect(() => {
    const mq = window.matchMedia(query)
    const onChange = () => setMatches(mq.matches)
    onChange()
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [query])
  return matches
}

export const prefersReducedMotion = () => match('(prefers-reduced-motion: reduce)')

/** A tiny vibration on phones that support it. Silently ignored elsewhere. */
export function haptic(ms = 8) {
  try {
    if (!prefersReducedMotion()) navigator.vibrate?.(ms)
  } catch {
    /* not supported */
  }
}

export const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
