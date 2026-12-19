import { useEffect, useRef } from 'react'

const MAX_RENDERED = 300
const STAGGERED = 24

/** Shows leading / trailing spaces as visible dots so dirty cells are obvious. */
function renderValue(value, showWhitespace) {
  if (value === '') return <span className="cell-empty">—</span>
  if (!showWhitespace) return value
  const lead = value.match(/^\s+/)?.[0] ?? ''
  const trail = value.length > lead.length ? value.match(/\s+$/)?.[0] ?? '' : ''
  const middle = value.slice(lead.length, value.length - trail.length)
  const doubled = middle.split(/(\s{2,})/)
  if (!lead && !trail && doubled.length === 1) return value
  const dots = (s) => <span className="ws">{'·'.repeat(s.length)}</span>
  return (
    <>
      {lead && dots(lead)}
      {doubled.map((part, i) => (/^\s{2,}$/.test(part) ? <span key={i}>{dots(part)}</span> : part))}
      {trail && dots(trail)}
    </>
  )
}

export default function DataTable({
  headers,
  rows,
  limit,
  numberFor = (i) => i + 1,
  showNumbers = true,
  cellClass,
  rowClass,
  onRowClick,
  focus,
  showWhitespace = false,
  caption,
  maxHeight,
}) {
  const bodyRef = useRef(null)
  const cap = Math.min(limit ?? MAX_RENDERED, MAX_RENDERED)
  const shown = rows.slice(0, cap)

  // Scroll a row into view and pulse it, e.g. when an issue is clicked.
  useEffect(() => {
    if (focus?.index == null) return
    const el = bodyRef.current?.querySelector(`[data-ri="${focus.index}"]`)
    if (!el) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    el.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' })
    el.classList.remove('is-pulsing')
    void el.offsetWidth
    el.classList.add('is-pulsing')
  }, [focus])

  return (
    <>
      <div className="table-wrap" style={maxHeight ? { maxHeight } : undefined}>
        <table className="table">
          {caption && <caption className="sr-only">{caption}</caption>}
          <thead>
            <tr>
              {showNumbers && (
                <th className="table__n" scope="col">
                  #
                </th>
              )}
              {headers.map((h, i) => (
                <th key={`${h}-${i}`} scope="col">
                  {h || <span className="cell-empty">(blank)</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody ref={bodyRef}>
            {shown.length === 0 && (
              <tr>
                <td className="table__none" colSpan={headers.length + (showNumbers ? 1 : 0)}>
                  No rows to show.
                </td>
              </tr>
            )}
            {shown.map((row, i) => {
              const staggered = i < STAGGERED
              return (
                <tr
                  key={i}
                  data-ri={i}
                  className={`${staggered ? 'row-in' : ''} ${rowClass?.(row, i) ?? ''} ${onRowClick ? 'is-clickable' : ''}`}
                  style={staggered ? { '--i': i } : undefined}
                  onClick={onRowClick ? () => onRowClick(row, i) : undefined}
                >
                  {showNumbers && <td className="table__n">{numberFor(i)}</td>}
                  {headers.map((h, ci) => {
                    const v = row[h] ?? ''
                    return (
                      <td key={`${h}-${ci}`} className={cellClass?.(row, i, h) ?? ''} title={v.length > 36 ? v : undefined}>
                        {renderValue(v, showWhitespace)}
                      </td>
                    )
                  })}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {!limit && rows.length > shown.length && (
        <p className="table-note">
          Showing {shown.length.toLocaleString()} of {rows.length.toLocaleString()} rows.
        </p>
      )}
    </>
  )
}
