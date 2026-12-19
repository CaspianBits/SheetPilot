import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import HoldButton from './HoldButton.jsx'

const MENU_W = 220

/**
 * Origin-aware menu. It grows out of the button that opened it: the
 * transform-origin is the trigger's position, and it flips upward when there
 * is no room below. A highlight glides between items as you hover or arrow.
 *
 * items: { label, onSelect, hint?, checked?, hold?, separator? }
 */
export default function Menu({ label, items, className = '', children, align = 'end', title }) {
  const btnRef = useRef(null)
  const menuRef = useRef(null)
  const [state, setState] = useState('closed')
  const [pos, setPos] = useState(null)
  const [hl, setHl] = useState(null)

  const place = useCallback(() => {
    if (!btnRef.current) return
    const r = btnRef.current.getBoundingClientRect()
    const vw = window.innerWidth
    const vh = window.innerHeight
    const mh = menuRef.current?.offsetHeight ?? items.length * 38 + 12
    let left = align === 'end' ? r.right - MENU_W : r.left
    left = Math.max(8, Math.min(left, vw - MENU_W - 8))
    let top = r.bottom + 6
    let below = true
    if (top + mh > vh - 8 && r.top - mh - 6 > 8) {
      top = r.top - mh - 6
      below = false
    }
    const ox = Math.min(Math.max(r.left + r.width / 2 - left, 14), MENU_W - 14)
    setPos({ left, top, below, origin: `${ox}px ${below ? '0px' : '100%'}` })
  }, [align, items.length])

  const close = useCallback(() => setState((s) => (s === 'open' ? 'closing' : s)), [])

  useEffect(() => {
    if (state !== 'closing') return undefined
    const t = setTimeout(() => {
      setState('closed')
      setHl(null)
    }, 170)
    return () => clearTimeout(t)
  }, [state])

  useLayoutEffect(() => {
    if (state === 'open') place()
  }, [state, place])

  useEffect(() => {
    if (state !== 'open') return undefined
    const onDown = (e) => {
      if (!menuRef.current?.contains(e.target) && !btnRef.current?.contains(e.target)) close()
    }
    const onKey = (e) => {
      if (e.key === 'Escape') {
        close()
        btnRef.current?.focus()
      }
    }
    const onViewport = () => close()
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    window.addEventListener('resize', onViewport)
    window.addEventListener('scroll', onViewport, true)
    const raf = requestAnimationFrame(() =>
      menuRef.current?.querySelector('[role="menuitem"]')?.focus({ preventScroll: true }),
    )
    return () => {
      cancelAnimationFrame(raf)
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
      window.removeEventListener('resize', onViewport)
      window.removeEventListener('scroll', onViewport, true)
    }
  }, [state, close])

  const highlight = (e) => setHl({ top: e.currentTarget.offsetTop, height: e.currentTarget.offsetHeight })

  const onMenuKey = (e) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
    e.preventDefault()
    const list = [...menuRef.current.querySelectorAll('[role="menuitem"]')]
    const i = list.indexOf(document.activeElement)
    const next = list[(i + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length]
    next?.focus()
  }

  let n = 0
  return (
    <>
      <button
        ref={btnRef}
        type="button"
        className={`${className} ${state === 'open' ? 'is-open' : ''}`}
        aria-haspopup="menu"
        aria-expanded={state === 'open'}
        aria-label={label}
        title={title}
        onClick={() => {
          if (state === 'open') close()
          else {
            place()
            setState('open')
          }
        }}
      >
        {children}
      </button>

      {state !== 'closed' &&
        pos &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            aria-label={label}
            className={`menu ${pos.below ? 'menu--below' : 'menu--above'} ${state === 'closing' ? 'is-closing' : ''}`}
            style={{ left: pos.left, top: pos.top, width: MENU_W, transformOrigin: pos.origin }}
            onKeyDown={onMenuKey}
            onPointerLeave={() => setHl(null)}
          >
            {hl && <span className="menu__hl" style={{ transform: `translateY(${hl.top}px)`, height: hl.height }} />}
            {items.map((it, i) => {
              if (it.separator) return <div key={`s${i}`} className="menu__sep" role="separator" />
              const style = { '--i': n++ }
              if (it.hold) {
                return (
                  <HoldButton
                    key={it.label}
                    role="menuitem"
                    className="menu__item menu__item--danger"
                    style={style}
                    onPointerEnter={highlight}
                    onFocus={highlight}
                    onConfirm={() => {
                      close()
                      it.onSelect()
                    }}
                  >
                    {it.label}
                  </HoldButton>
                )
              }
              return (
                <button
                  key={it.key ?? it.label}
                  type="button"
                  role={it.checked != null ? 'menuitemradio' : 'menuitem'}
                  aria-checked={it.checked ?? undefined}
                  className="menu__item"
                  style={style}
                  onPointerEnter={highlight}
                  onFocus={highlight}
                  onClick={() => {
                    close()
                    it.onSelect()
                  }}
                >
                  {it.checked != null && <span className={`menu__check ${it.checked ? 'is-on' : ''}`} aria-hidden="true" />}
                  <span className="menu__label">{it.label}</span>
                  {it.hint && <span className="menu__hint">{it.hint}</span>}
                </button>
              )
            })}
          </div>,
          document.body,
        )}
    </>
  )
}
