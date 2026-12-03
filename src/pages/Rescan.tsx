// TEMPORARY (rescan): runs the new clothing scanner on an outfit that's already saved, so pieces the old scanner
// merged (a jacket over a shirt) can be split, and old cutouts replaced. Remove this page, its route in App.tsx,
// its button on OutfitPage.tsx, and every "TEMPORARY (rescan)" block once every outfit has been rescanned.
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Icon, Paper, Polaroid, RansomText } from '../components/Scrapbook'
import { CATEGORIES, CATEGORY_NAMES, type Category, type Item } from '../lib/types'
import { useCloset } from '../state/ClosetContext'
import { useToasts } from '../state/Toasts'
import type { Detection } from '../vision/protocol'
import { isScanCancelled, scanOutfit } from '../vision/scanner'
import NotFound from './NotFound'

/** 'new' adds a piece, 'skip' ignores it, and an item id gives that piece the new cutout. */
type Choice = 'new' | 'skip' | string

type Draft = { key: string; detection: Detection; previewUrl: string; category: Category; name: string; choice: Choice }

/** Reads a stored photo back into a Blob through an image (works for Supabase links and demo-mode blob links). */
async function photoBlob(url: string): Promise<Blob> {
  const image = new Image()
  image.crossOrigin = 'anonymous'
  image.src = url
  await image.decode()
  const canvas = document.createElement('canvas')
  canvas.width = image.naturalWidth
  canvas.height = image.naturalHeight
  canvas.getContext('2d')!.drawImage(image, 0, 0)
  return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Couldn’t read the photo.'))), 'image/jpeg', 0.92))
}

/** The outfit's own pieces in each found piece's category get matched first; anything left over is new. */
function firstGuesses(detections: Detection[], pieces: Item[]): Choice[] {
  const taken = new Set<string>()
  return detections.map((d) => {
    const match = pieces.find((p) => p.category === d.category && !taken.has(p.id))
    if (!match) return 'new'
    taken.add(match.id)
    return match.id
  })
}

export default function Rescan() {
  const { id } = useParams()
  const { outfits, imageUrl, itemsInOutfit, rescanOutfit } = useCloset()
  const { notify } = useToasts()
  const navigate = useNavigate()
  const outfit = outfits.find((o) => o.id === id)
  const photoUrl = outfit ? imageUrl(outfit.photoPath) : undefined
  const pieces = outfit ? itemsInOutfit(outfit.id) : []
  const [drafts, setDrafts] = useState<Draft[] | null>(null)
  const [saving, setSaving] = useState(false)
  const previews = useRef<string[]>([])

  useEffect(() => {
    if (!outfit || !photoUrl || drafts) return
    const controller = new AbortController()
    photoBlob(photoUrl)
      .then((photo) => scanOutfit(photo, () => {}, controller.signal))
      .then(({ detections }) => {
        const guesses = firstGuesses(detections, itemsInOutfit(outfit.id))
        previews.current = detections.map((d) => URL.createObjectURL(d.cutout))
        setDrafts(
          detections.map((detection, i) => {
            const match = itemsInOutfit(outfit.id).find((p) => p.id === guesses[i])
            return { key: String(i), detection, previewUrl: previews.current[i], category: detection.category, name: match?.name || `${detection.colorName} ${detection.kind}`, choice: guesses[i] }
          }),
        )
      })
      .catch((e: Error) => {
        if (isScanCancelled(e)) return
        notify({ tone: 'error', title: 'The clothing scanner hit a snag', message: e.message })
        setDrafts([])
      })
    return () => controller.abort()
    // Scan once per outfit; the closet's other updates shouldn't restart it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [outfit?.id, photoUrl])
  useEffect(() => () => previews.current.forEach((url) => URL.revokeObjectURL(url)), [])

  if (!outfit) return <NotFound />

  const update = (key: string, patch: Partial<Draft>) => setDrafts((list) => list!.map((d) => (d.key === key ? { ...d, ...patch } : d)))
  const chosenTwice = (drafts ?? []).some((d, i, all) => d.choice !== 'new' && d.choice !== 'skip' && all.findIndex((x) => x.choice === d.choice) !== i)

  const save = async (event: FormEvent) => {
    event.preventDefault()
    if (!drafts || chosenTwice) return
    setSaving(true)
    const piece = (d: Draft) => ({ category: d.category, name: d.name.trim().slice(0, 120), colorHex: d.detection.colorHex, colorName: d.detection.colorName })
    try {
      await rescanOutfit({
        outfitId: outfit.id,
        updates: drafts.filter((d) => d.choice !== 'new' && d.choice !== 'skip').map((d) => ({ itemId: d.choice, ...piece(d), cutout: d.detection.cutout })),
        newItems: drafts.filter((d) => d.choice === 'new').map((d) => ({ ...piece(d), cutout: d.detection.cutout })),
      })
      notify({ tone: 'info', title: 'Rescanned!', message: 'This outfit’s pieces are updated.' })
      navigate(`/outfit/${outfit.id}`)
    } catch (e) {
      notify({ tone: 'error', title: 'Couldn’t save the rescan', message: (e as Error).message })
      setSaving(false)
    }
  }

  return (
    <div className="add-page">
      <p className="breadcrumb">
        <Link to={`/outfit/${outfit.id}`}>← Back to the outfit</Link>
      </p>
      <h1 className="page-title">
        <RansomText text="RESCAN" />
        <Icon name="butterfly" className="title-icon" />
      </h1>
      {!photoUrl ? (
        <Paper kind="note" label="hmm…" className="scan-window">
          <p className="scan-label" role="alert">
            Couldn’t load this outfit’s photo. Reload the page and try again.
          </p>
        </Paper>
      ) : !drafts ? (
        <Paper kind="note" label="rescanning…" className="scan-window">
          <div className="scan-row">
            {photoUrl && <Polaroid src={photoUrl} alt="This outfit's photo" seed="rescan" className="scan-polaroid is-scanning" />}
            <p className="scan-label" role="status">
              Scanning with the new scanner… (the first time also loads it)
            </p>
          </div>
        </Paper>
      ) : (
        <form className="review" onSubmit={save}>
          <div className="review-photo">{photoUrl && <Polaroid src={photoUrl} alt="This outfit's photo" seed="rescan" caption={outfit.caption || 'fit check'} />}</div>
          <div className="review-items">
            <h2 className="section-title">{drafts.length ? `Found ${drafts.length} ${drafts.length === 1 ? 'piece' : 'pieces'}` : 'No pieces found'}</h2>
            <p className="hint">For each piece, pick which piece on this outfit it is (it gets the new cutout), add it as new, or skip it. Nothing changes until you save.</p>
            <ul className="draft-list">
              {drafts.map((draft, i) => {
                const current = pieces.find((p) => p.id === draft.choice)
                return (
                  <li key={draft.key} className={draft.choice === 'skip' ? 'is-skipped' : ''}>
                    <Paper kind="card" label={`piece #${i + 1}`} seed={`rescan-${draft.key}`}>
                      <div className="draft">
                        <span className="sticker sticker-md">
                          <img src={draft.previewUrl} alt="" />
                        </span>
                        <div className="draft-fields">
                          <label>
                            <span>Which piece is it?</span>
                            <select
                              value={draft.choice}
                              onChange={(e) => {
                                const match = pieces.find((p) => p.id === e.target.value)
                                const fresh = `${draft.detection.colorName} ${draft.detection.kind}`
                                // Picking a piece fills in its name; going back to a new piece restores the scanner's name.
                                // The category is left as is, so a fix made by hand isn't undone.
                                update(draft.key, { choice: e.target.value, ...(match ? { name: match.name } : e.target.value === 'new' ? { name: fresh } : {}) })
                              }}
                            >
                              {pieces.map((p) => (
                                <option key={p.id} value={p.id}>
                                  Replace: {p.name || p.colorName} ({CATEGORY_NAMES[p.category]})
                                </option>
                              ))}
                              <option value="new">Add as a new piece</option>
                              <option value="skip">Skip</option>
                            </select>
                          </label>
                          {current && (
                            <p className="same-as">
                              {imageUrl(current.cutoutPath) && <img src={imageUrl(current.cutoutPath)} alt="" />}
                              Now: {current.name || current.colorName}. The new cutout replaces this one everywhere it’s worn.
                            </p>
                          )}
                          {draft.choice !== 'skip' && (
                            <>
                              <label>
                                <span>What is it?</span>
                                <select value={draft.category} onChange={(e) => update(draft.key, { category: e.target.value as Category })}>
                                  {CATEGORIES.map((c) => (
                                    <option key={c} value={c}>
                                      {CATEGORY_NAMES[c]}
                                    </option>
                                  ))}
                                </select>
                              </label>
                              <label>
                                <span>Name</span>
                                <input value={draft.name} maxLength={120} onChange={(e) => update(draft.key, { name: e.target.value })} />
                              </label>
                            </>
                          )}
                        </div>
                      </div>
                    </Paper>
                  </li>
                )
              })}
            </ul>
            {chosenTwice && (
              <p className="hint" role="alert">
                Two pieces are set to replace the same one. Pick a different piece, or add one as new.
              </p>
            )}
            <div className="form-buttons">
              <button type="submit" className="cta-button" disabled={saving || chosenTwice}>
                {saving ? 'Saving…' : '♡ Save the rescan'}
              </button>
              <Link to={`/outfit/${outfit.id}`} className="soft-button">
                Cancel
              </Link>
            </div>
          </div>
        </form>
      )}
    </div>
  )
}
