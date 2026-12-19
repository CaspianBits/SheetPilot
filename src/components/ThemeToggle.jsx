const RAYS = Array.from({ length: 8 }, (_, i) => {
  const a = (i * Math.PI) / 4
  return {
    x1: 10 + Math.cos(a) * 6.5,
    y1: 10 + Math.sin(a) * 6.5,
    x2: 10 + Math.cos(a) * 8.5,
    y2: 10 + Math.sin(a) * 8.5,
  }
})

/** Sun that morphs into a moon. */
export default function ThemeToggle({ theme, onToggle }) {
  const dark = theme === 'dark'
  return (
    <button
      type="button"
      className={`theme-toggle ${dark ? 'is-dark' : ''}`}
      onClick={onToggle}
      aria-label={`Switch to ${dark ? 'light' : 'dark'} theme`}
    >
      <svg className="theme-toggle__icon" viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
        <mask id="sp-moon-mask">
          <rect width="20" height="20" fill="white" />
          <circle className="theme-toggle__bite" cx="15" cy="5" r="5.5" fill="black" />
        </mask>
        <circle className="theme-toggle__core" cx="10" cy="10" fill="currentColor" mask="url(#sp-moon-mask)" />
        <g className="theme-toggle__rays" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
          {RAYS.map((r, i) => (
            <line key={i} {...r} />
          ))}
        </g>
      </svg>
      <span className="theme-toggle__label">{dark ? 'Dark' : 'Light'} theme</span>
    </button>
  )
}
