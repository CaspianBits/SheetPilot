import { useCallback, useEffect, useState } from 'react'
import { flushSync } from 'react-dom'

/**
 * Light / dark theme stored in localStorage.
 * Where the browser supports View Transitions, the new theme is revealed
 * as a circle growing out of the toggle button.
 */
export function useTheme() {
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || 'light')

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try {
      localStorage.setItem('sp-theme', theme)
    } catch {
      /* private mode: ignore */
    }
  }, [theme])

  const toggle = useCallback(
    (event) => {
      const next = theme === 'dark' ? 'light' : 'dark'
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches

      if (!document.startViewTransition || reduce) {
        setTheme(next)
        return
      }

      // Keyboard presses have no pointer position, so use the button's centre.
      let x = event?.clientX
      let y = event?.clientY
      if (!x && !y && event?.currentTarget) {
        const r = event.currentTarget.getBoundingClientRect()
        x = r.left + r.width / 2
        y = r.top + r.height / 2
      }
      const root = document.documentElement
      root.style.setProperty('--vt-x', `${x ?? window.innerWidth / 2}px`)
      root.style.setProperty('--vt-y', `${y ?? window.innerHeight / 2}px`)

      document.startViewTransition(() => {
        flushSync(() => setTheme(next))
        root.dataset.theme = next
      })
    },
    [theme],
  )

  return [theme, toggle]
}
