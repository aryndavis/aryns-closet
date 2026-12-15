import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { DraftCard } from '../components/add-outfit/DraftCard'
import { PhotoDropzone } from '../components/add-outfit/PhotoDropzone'
import { ScanStatus } from '../components/add-outfit/ScanStatus'
import { Icon, Polaroid, RansomText } from '../components/scrapbook'
import { useOutfitScan } from '../hooks/useOutfitScan'
import { today } from '../lib/dates'
import { useCloset } from '../state/ClosetContext'
import { useToasts } from '../state/Toasts'

/** Add an outfit: pick a photo, let the scanner find the pieces, fix them up, and save it all to the lookbook. */
export default function AddOutfit() {
  const { items, imageUrl, saveOutfit } = useCloset()
  const { notify } = useToasts()
  const navigate = useNavigate()
  const [wornOn, setWornOn] = useState(today())
  /** True while the date is the one read from the photo (so the form can say so). */
  const [dateFromPhoto, setDateFromPhoto] = useState(false)
  const [caption, setCaption] = useState('')
  const [saving, setSaving] = useState(false)
  const scan = useOutfitScan({
    onPhotoReady: (takenOn) => {
      setWornOn(takenOn ?? today())
      setDateFromPhoto(takenOn !== null)
    },
  })
  const { step, photo, photoUrl, drafts } = scan

  const save = async (event: FormEvent) => {
    event.preventDefault()
    if (!photo) return
    if (!wornOn || wornOn > today()) return notify({ tone: 'error', title: 'Check the date', message: 'Pick the day you wore it (not in the future).' })
    const chosen = drafts.filter((d) => d.include)
    const added = chosen.filter((d) => !d.sameAs)
    setSaving(true)
    try {
      const outfit = await saveOutfit({
        photo,
        wornOn,
        caption: caption.trim().slice(0, 500),
        newItems: added.map((d) => ({
          category: d.category,
          name: d.name.trim().slice(0, 120),
          colorHex: d.detection.colorHex,
          colorName: d.detection.colorName,
          cutout: d.detection.cutout,
          patterned: d.detection.patterned,
          patternColors: d.detection.patternColors,
        })),
        existingItemIds: [...new Set(chosen.filter((d) => d.sameAs).map((d) => d.sameAs))],
      })
      notify({
        tone: 'info',
        title: 'Saved to your lookbook!',
        message: added.length ? `${added.length} new ${added.length === 1 ? 'piece' : 'pieces'} added to your closet.` : 'Outfit saved.',
      })
      navigate(`/outfit/${outfit.id}`)
    } catch (e) {
      notify({ tone: 'error', title: 'Couldn’t save the outfit', message: (e as Error).message })
      setSaving(false)
    }
  }

  return (
    <div className="add-page">
      <h1 className="page-title">
        <RansomText text="NEW FIT" />
        <Icon name="heel" className="title-icon" />
      </h1>

      {step.name === 'pick' && <PhotoDropzone onPick={scan.start} />}

      {step.name === 'scanning' && <ScanStatus photoUrl={photoUrl} progress={step.progress} />}

      {step.name === 'review' && (
        <form className="review" onSubmit={save}>
          <div className="review-photo">
            {photoUrl && <Polaroid src={photoUrl} alt="Your outfit photo" seed="review" caption={caption || 'fit check'} />}
            <label>
              <span>Worn on</span>
              <input
                type="date"
                value={wornOn}
                max={today()}
                onChange={(e) => {
                  setWornOn(e.target.value)
                  setDateFromPhoto(false)
                }}
                required
              />
              {dateFromPhoto && <small className="date-source">📸 from your photo</small>}
            </label>
            <label>
              <span>Caption</span>
              <input value={caption} maxLength={500} onChange={(e) => setCaption(e.target.value)} placeholder="brunch w/ the girls ♡" />
            </label>
          </div>

          <div className="review-items">
            <h2 className="section-title">{drafts.length ? `Found ${drafts.length} ${drafts.length === 1 ? 'piece' : 'pieces'}` : 'No pieces to add'}</h2>
            {drafts.length > 0 && <p className="hint">Fix anything the scanner got wrong. Double-check jackets and tops, especially layers!</p>}
            <ul className="draft-list">
              {drafts.map((draft, i) => (
                <li key={draft.key} className={draft.include ? '' : 'is-skipped'}>
                  <DraftCard draft={draft} number={i + 1} items={items} imageUrl={imageUrl} onChange={(patch) => scan.updateDraft(draft.key, patch)} />
                </li>
              ))}
            </ul>
            <div className="form-buttons">
              <button type="submit" className="cta-button" disabled={saving}>
                {saving ? 'Saving…' : '♡ Save to lookbook'}
              </button>
              <button type="button" className="soft-button" disabled={saving} onClick={scan.reset}>
                Use a different photo
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  )
}
