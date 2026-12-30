// Temporary: makes small copies of the photos saved before small copies existed, so the lookbook and closet board
// load quickly. Once it says every photo has one, revert the commit that added this file. The copies stay.
import { useState } from 'react'
import { useCloset } from '../../state/ClosetContext'

export function SmallCopiesButton() {
  const { mode, canEdit, makeSmallCopies } = useCloset()
  const [progress, setProgress] = useState<[number, number] | null>(null)
  const [message, setMessage] = useState('')
  if (mode !== 'cloud' || !canEdit) return null

  const run = async () => {
    setMessage('')
    setProgress([0, 0])
    try {
      const { made, failed, alreadyHad } = await makeSmallCopies((done, total) => setProgress([done, total]))
      const parts = [`Made ${made} small ${made === 1 ? 'copy' : 'copies'}.`]
      if (alreadyHad) parts.push(`${alreadyHad} already had one.`)
      if (failed) parts.push(`${failed} couldn’t be made, so ${failed === 1 ? 'that photo shows' : 'those show'} full size. Press the button again to retry.`)
      setMessage(parts.join(' '))
    } catch (error) {
      setMessage(`Couldn’t make small copies: ${(error as Error).message}`)
    } finally {
      setProgress(null)
    }
  }

  return (
    <p className="colors-link">
      <button type="button" className="soft-button" onClick={run} disabled={progress !== null}>
        {progress ? `Making small copies… ${progress[0]} of ${progress[1] || '?'}` : 'Make small copies of older photos (one time)'}
      </button>
      {message && <span role="status"> {message}</span>}
    </p>
  )
}
