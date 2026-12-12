import { useState } from 'react'
import { Paper } from '../scrapbook'

/** Step 1 of adding an outfit: choose a photo, or drag one in. */
export function PhotoDropzone({ onPick }: { onPick: (file: File | undefined) => void }) {
  const [dragging, setDragging] = useState(false)
  return (
    <Paper kind="kraft" label="paste a new fit in here" className="upload-window">
      <label
        className={`dropzone${dragging ? ' is-dragging' : ''}`}
        onDragOver={(e) => {
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragging(false)
          onPick(e.dataTransfer.files[0])
        }}
      >
        <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => onPick(e.target.files?.[0])} />
        <span className="dropzone-icon" aria-hidden="true">
          ⇪
        </span>
        <strong>Choose an outfit photo</strong>
        <span>or drag it here. Full-length mirror pics work best!</span>
      </label>
      <p className="fineprint">Photos are scanned right here on your device. Location data is removed before saving.</p>
    </Paper>
  )
}
