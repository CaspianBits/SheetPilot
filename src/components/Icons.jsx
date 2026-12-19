const base = {
  width: 16,
  height: 16,
  viewBox: '0 0 16 16',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.5,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
}

export const IconArrow = (p) => (
  <svg {...base} {...p} className={`icon-arrow ${p.className ?? ''}`}>
    <path d="M3 8h10M9 4l4 4-4 4" />
  </svg>
)

export const IconClose = (p) => (
  <svg {...base} {...p}>
    <path d="M4 4l8 8M12 4l-8 8" />
  </svg>
)

export const IconSwap = (p) => (
  <svg {...base} {...p}>
    <path d="M3 5.5h10l-3-3M13 10.5H3l3 3" />
  </svg>
)

export const IconDownload = (p) => (
  <svg {...base} {...p}>
    <path d="M8 2.5v8M4.5 7 8 10.5 11.5 7M3 13.5h10" />
  </svg>
)

export const IconCopy = (p) => (
  <svg {...base} {...p}>
    <rect x="5.5" y="5.5" width="7.5" height="7.5" rx="1.5" />
    <path d="M3 10.5V4a1 1 0 0 1 1-1h6.5" />
  </svg>
)

export const IconSearch = (p) => (
  <svg {...base} {...p}>
    <circle cx="7" cy="7" r="4.25" />
    <path d="M10.25 10.25 13.5 13.5" />
  </svg>
)

export const IconCheck = (p) => (
  <svg {...base} {...p}>
    <path className="check-path" d="M3 8.5l3 3 7-7" />
  </svg>
)
