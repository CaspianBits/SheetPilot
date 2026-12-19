import { useState } from 'react'

/** One modified record: expandable, with a before → after view of each field. */
export default function ReportCard({ item, keyColumn, columns, index, defaultOpen }) {
  const [open, setOpen] = useState(Boolean(defaultOpen))
  const [showAll, setShowAll] = useState(false)
  const fields = columns.filter((c) => c !== keyColumn && (showAll || item.changedColumns.includes(c)))

  return (
    <article className={`rc rise ${open ? 'is-open' : ''}`} style={{ '--i': Math.min(index, 12) }}>
      <button type="button" className="rc__head" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <span className="rc__key">
          <span className="rc__keyname">{keyColumn}</span>
          {item.key}
        </span>
        <span className="rc__chips">
          {item.changedColumns.map((c) => (
            <span key={c} className="chip chip--modified">
              {c}
            </span>
          ))}
        </span>
        <span className="rc__chev" aria-hidden="true" />
      </button>

      <div className="rc__body">
        <div className="rc__inner">
          <table className="rc__table">
            <thead>
              <tr>
                <th scope="col">Field</th>
                <th scope="col">Before</th>
                <th aria-hidden="true" />
                <th scope="col">After</th>
              </tr>
            </thead>
            <tbody>
              {fields.map((c, i) => {
                const changed = item.changedColumns.includes(c)
                return (
                  <tr key={c} className={changed ? 'is-changed' : 'is-same'} style={{ '--i': i }}>
                    <td className="rc__field">{c}</td>
                    <td className="rc__before">{item.before[c] || <span className="cell-empty">—</span>}</td>
                    <td className="rc__arrow" aria-hidden="true">
                      →
                    </td>
                    <td className="rc__after">
                      <span>{item.after[c] || <span className="cell-empty">—</span>}</span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          <button type="button" className="link rc__more" onClick={() => setShowAll((s) => !s)}>
            {showAll ? 'Only changed fields' : 'Show all fields'}
          </button>
        </div>
      </div>
    </article>
  )
}
