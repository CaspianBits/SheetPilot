import { useEffect, useRef, useState } from 'react'
import { IconClose, IconSearch } from './Icons.jsx'

/**
 * A search icon that expands into a field. Press "/" anywhere to open it,
 * Escape to clear and close. Collapses again when empty and unfocused.
 */
export default function SearchExpand({ value, onChange, placeholder = 'Search', label = 'Search' }) {
  const [open, setOpen] = useState(Boolean(value))
  const inputRef = useRef(null)

  const focus = () => {
    setOpen(true)
    requestAnimationFrame(() => inputRef.current?.focus())
  }

  useEffect(() => {
    const onKey = (e) => {
      const tag = document.activeElement?.tagName
      if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(tag)) {
        e.preventDefault()
        focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <div className={`sx ${open ? 'is-open' : ''}`}>
      <button type="button" className="sx__btn" aria-label={label} onClick={focus} tabIndex={open ? -1 : 0}>
        <IconSearch />
      </button>
      <input
        ref={inputRef}
        type="search"
        className="sx__input"
        value={value}
        placeholder={placeholder}
        aria-label={label}
        tabIndex={open ? 0 : -1}
        onChange={(e) => onChange(e.target.value)}
        onBlur={() => {
          if (!value) setOpen(false)
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            onChange('')
            setOpen(false)
            e.currentTarget.blur()
          }
        }}
      />
      {value ? (
        <button
          type="button"
          className="sx__clear"
          aria-label="Clear search"
          onClick={() => {
            onChange('')
            inputRef.current?.focus()
          }}
        >
          <IconClose />
        </button>
      ) : (
        <kbd className="sx__kbd" aria-hidden="true">
          /
        </kbd>
      )}
    </div>
  )
}
