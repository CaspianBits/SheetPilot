import { useRef, useState } from 'react'
import MagneticButton from './MagneticButton.jsx'
import { useMediaQuery } from '../hooks/useMediaQuery.js'

/**
 * Drag-and-drop zone with a browse fallback.
 * A depth counter keeps the drag state stable while the pointer moves
 * over child elements (dragenter/dragleave fire for every child).
 */
export default function FilePicker({ onFiles, onLoadSamples, busy, compact }) {
  const inputRef = useRef(null)
  const depth = useRef(0)
  const [dragging, setDragging] = useState(false)
  const touch = useMediaQuery('(pointer: coarse)')

  const browse = () => inputRef.current?.click()

  return (
    <div
      className={`drop ${dragging ? 'is-dragging' : ''} ${busy ? 'is-busy' : ''} ${compact ? 'drop--compact' : ''}`}
      onClick={(e) => {
        // On phones the whole zone is one big tap target.
        if (touch && !busy && !e.target.closest('button')) browse()
      }}
      onDragEnter={(e) => {
        e.preventDefault()
        depth.current += 1
        setDragging(true)
      }}
      onDragLeave={(e) => {
        e.preventDefault()
        depth.current -= 1
        if (depth.current <= 0) {
          depth.current = 0
          setDragging(false)
        }
      }}
      onDragOver={(e) => {
        e.preventDefault()
        e.dataTransfer.dropEffect = 'copy'
      }}
      onDrop={(e) => {
        e.preventDefault()
        depth.current = 0
        setDragging(false)
        if (e.dataTransfer.files?.length) onFiles(e.dataTransfer.files)
      }}
    >
      <svg className="drop__border" aria-hidden="true">
        <rect />
      </svg>

      <div className="drop__sheets" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>

      <div className="drop__copy">
        <p className="drop__title">{dragging ? 'Release to import' : busy ? 'Reading files…' : touch ? 'Tap to add CSV files' : 'Drop CSV files here'}</p>
        <p className="drop__sub">
          {touch ? (
            'Pick one or several from your phone.'
          ) : (
            <>
              or{' '}
              <button type="button" className="link" onClick={browse}>
                browse your computer
              </button>
              . Several files at once is fine.
            </>
          )}
        </p>
      </div>

      <div className="drop__actions">
        <MagneticButton className="btn btn--primary" onClick={browse} disabled={busy}>
          Choose files
        </MagneticButton>
        {onLoadSamples && (
          <button type="button" className="btn btn--ghost" onClick={onLoadSamples} disabled={busy}>
            Load sample data
          </button>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept=".csv,text/csv"
        multiple
        hidden
        onChange={(e) => {
          if (e.target.files?.length) onFiles(e.target.files)
          e.target.value = ''
        }}
      />
      <span className="drop__progress" aria-hidden="true" />
    </div>
  )
}
