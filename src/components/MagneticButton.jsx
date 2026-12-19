import { useRef } from 'react'
import { prefersReducedMotion, useMediaQuery } from '../hooks/useMediaQuery.js'

/**
 * Magnetic button: leans toward the cursor while it is over the button,
 * the label leans a little further, and both spring back on leave.
 * Only active with a mouse; touch devices get a normal button.
 */
export default function MagneticButton({ className = '', strength = 0.22, children, ...props }) {
  const ref = useRef(null)
  const finePointer = useMediaQuery('(hover: hover) and (pointer: fine)')

  const onMove = (e) => {
    if (!finePointer || prefersReducedMotion()) return
    const el = ref.current
    const r = el.getBoundingClientRect()
    const x = e.clientX - (r.left + r.width / 2)
    const y = e.clientY - (r.top + r.height / 2)
    el.style.setProperty('--mx', `${x * strength}px`)
    el.style.setProperty('--my', `${y * strength * 1.4}px`)
    el.classList.add('is-magnet')
  }

  const onLeave = () => {
    const el = ref.current
    if (!el) return
    el.style.setProperty('--mx', '0px')
    el.style.setProperty('--my', '0px')
    el.classList.remove('is-magnet')
  }

  return (
    <button ref={ref} type="button" className={`magnetic ${className}`} onPointerMove={onMove} onPointerLeave={onLeave} {...props}>
      <span className="magnetic__inner">{children}</span>
    </button>
  )
}
