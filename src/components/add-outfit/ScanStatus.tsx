import type { ScanProgress } from '../../vision/scanner'
import { Paper, Polaroid } from '../scrapbook'

/** Step 2 of adding an outfit: the photo with a progress bar while the scanner cuts out the pieces. */
export function ScanStatus({ photoUrl, progress }: { photoUrl?: string; progress: ScanProgress | null }) {
  return (
    <Paper kind="note" label="cutting out your pieces…" className="scan-window">
      <div className="scan-row">
        {photoUrl && <Polaroid src={photoUrl} alt="Your outfit photo" seed="scan" className="scan-polaroid is-scanning" />}
        <div className="scan-status" role="status">
          <p className="scan-label">{progress?.stage === 'loading-model' ? 'Loading the clothing scanner… (first time only)' : 'Scanning your outfit……'}</p>
          <div className="progress" aria-hidden="true">
            <span
              className={`progress-fill${progress?.percent == null ? ' indeterminate' : ''}`}
              style={progress?.percent != null ? { width: `${Math.round(progress.percent)}%` } : undefined}
            />
          </div>
        </div>
      </div>
    </Paper>
  )
}
