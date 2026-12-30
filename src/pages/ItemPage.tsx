import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Paper, Polaroid, Sparkle, Sticker, Tape } from '../components/scrapbook'
import { formatDate } from '../lib/dates'
import { colorEdit, describePattern, MAX_COLOR_NAME, suggestColorName } from '../lib/itemColor'
import { checkCutoutPattern } from '../lib/readCutout'
import { CATEGORIES, CATEGORY_NAMES, type Category } from '../lib/types'
import { useCloset } from '../state/ClosetContext'
import { useToasts } from '../state/Toasts'
import NotFound from './NotFound'

export default function ItemPage() {
  const { id } = useParams()
  const { items, imageUrl, outfitsWithItem, updateItem, deleteItem, removeCutout, canEdit } = useCloset()
  const { notify } = useToasts()
  const navigate = useNavigate()
  const item = items.find((i) => i.id === id)
  const [name, setName] = useState(item?.name ?? '')
  const [category, setCategory] = useState<Category>(item?.category ?? 'top')
  const [notes, setNotes] = useState(item?.notes ?? '')
  // The color picker needs a value even for a piece with no saved color; that gray is only saved if it's changed.
  const [colorHex, setColorHex] = useState(item?.colorHex ?? '#808080')
  const [colorLabel, setColorLabel] = useState(item?.colorName ?? '')
  const [colorTouched, setColorTouched] = useState(false)
  // Patterned or not, and the pattern's colors. Checking the cutout fills these in; saving keeps them.
  const [patterned, setPatterned] = useState(Boolean(item?.patterned))
  const [patternColors, setPatternColors] = useState<string[]>(item?.patternColors ?? [])
  const [patternNote, setPatternNote] = useState('')
  const [checking, setChecking] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [confirmSwatch, setConfirmSwatch] = useState(false)

  if (!item) return <NotFound what="item" />
  const worn = outfitsWithItem(item.id).sort((a, b) => b.wornOn.localeCompare(a.wornOn))
  const color = colorTouched ? colorEdit(item, colorHex, colorLabel) : {}
  const patternChanged = patterned !== Boolean(item.patterned) || patternColors.join() !== (item.patternColors ?? []).join()
  const pattern = patternChanged ? { patterned, patternColors: patterned ? patternColors : [] } : {}
  const dirty = name !== item.name || category !== item.category || notes !== item.notes || Object.keys(color).length > 0 || patternChanged
  const patternLabel = describePattern(item)

  const checkPattern = async () => {
    const url = imageUrl(item.cutoutPath)
    if (!url) return
    setChecking(true)
    try {
      const reading = await checkCutoutPattern(url)
      setPatterned(reading.patterned)
      setPatternColors(reading.colors)
      const found = describePattern({ patterned: reading.patterned, patternColors: reading.colors })
      setPatternNote(found ? `Looks patterned (${found.replace('Patterned: ', '')}). Save to keep it.` : 'Looks solid. Save to keep it.')
    } catch (e) {
      setPatternNote((e as Error).message)
    } finally {
      setChecking(false)
    }
  }

  const save = async (event: FormEvent) => {
    event.preventDefault()
    try {
      await updateItem(item.id, { name: name.trim().slice(0, 120), category, notes: notes.trim().slice(0, 1000), ...color, ...pattern })
      setColorTouched(false)
      setPatternNote('')
      notify({ tone: 'info', title: 'Saved', message: `${name.trim() || CATEGORY_NAMES[category]} updated.` })
    } catch (e) {
      notify({ tone: 'error', title: 'Couldn’t save changes', message: (e as Error).message })
    }
  }

  return (
    <article className="item-page" aria-labelledby="item-title">
      <p className="breadcrumb">
        <Link to="/closet">← Closet</Link>
      </p>
      <div className="item-layout">
        <div className="item-hero">
          <Sticker item={item} src={imageUrl(item.cutoutPath)} size="lg" />
          <Sparkle className="hero-sparkle" />
        </div>
        <div>
          <h1 id="item-title" className="item-title">
            {item.name || CATEGORY_NAMES[item.category]}
          </h1>
          <p className="item-meta">
            {CATEGORY_NAMES[item.category]} · {item.colorName && `${item.colorName} · `}worn {worn.length}×
          </p>
          {patternLabel && <p className="item-pattern">{patternLabel}</p>}
          {!canEdit ? (
            item.notes && (
              <p className="note-card">
                <Tape variant={1} />
                {item.notes}
              </p>
            )
          ) : (
            <Paper kind="note" label="edit this piece">
              <form className="edit-form" onSubmit={save}>
                <label>
                  <span>Name</span>
                  <input value={name} maxLength={120} onChange={(e) => setName(e.target.value)} />
                </label>
                <label>
                  <span>Category</span>
                  <select value={category} onChange={(e) => setCategory(e.target.value as Category)}>
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {CATEGORY_NAMES[c]}
                      </option>
                    ))}
                  </select>
                </label>
                <fieldset className="color-fix">
                  <legend>Color</legend>
                  <p>If the scanner got the color wrong, pick the right one. Outfit roulette uses it for color theory.</p>
                  <div className="color-fix-fields">
                    <label>
                      <span>Pick a color</span>
                      <input
                        type="color"
                        value={colorHex}
                        onChange={(e) => {
                          setColorHex(e.target.value)
                          setColorLabel(suggestColorName(e.target.value))
                          setColorTouched(true)
                        }}
                      />
                    </label>
                    <label>
                      <span>Color name</span>
                      <input
                        value={colorLabel}
                        maxLength={MAX_COLOR_NAME}
                        onChange={(e) => {
                          setColorLabel(e.target.value)
                          setColorTouched(true)
                        }}
                      />
                    </label>
                  </div>
                </fieldset>
                <fieldset className="color-fix">
                  <legend>Pattern</legend>
                  <p>Patterned pieces go with neutrals or their own colors in outfit roulette.</p>
                  <label className="toggle">
                    <input
                      type="checkbox"
                      checked={patterned}
                      onChange={(e) => {
                        setPatterned(e.target.checked)
                        setPatternNote('')
                      }}
                    />
                    <span>Patterned (stripes, a print, or color blocking)</span>
                  </label>
                  {item.cutoutPath && (
                    <button type="button" className="soft-button" onClick={checkPattern} disabled={checking}>
                      {checking ? 'Checking…' : 'Check the cutout for a pattern'}
                    </button>
                  )}
                  {patternNote && (
                    <p className="pattern-note" role="status">
                      {patternNote}
                    </p>
                  )}
                </fieldset>
                <label>
                  <span>Notes</span>
                  <textarea value={notes} maxLength={1000} rows={3} onChange={(e) => setNotes(e.target.value)} placeholder="thrifted! dry clean only. goes with everything." />
                </label>
                <div className="form-buttons">
                  <button type="submit" className="cta-button" disabled={!dirty}>
                    Save
                  </button>
                  {confirmDelete ? (
                    <span className="confirm">
                      Remove from your closet?
                      <button
                        type="button"
                        className="danger-button"
                        onClick={async () => {
                          try {
                            await deleteItem(item)
                            navigate('/closet', { replace: true })
                          } catch (e) {
                            notify({ tone: 'error', title: 'Couldn’t remove it', message: (e as Error).message })
                          }
                        }}
                      >
                        Yes, remove
                      </button>
                      <button type="button" className="soft-button" onClick={() => setConfirmDelete(false)}>
                        Keep it
                      </button>
                    </span>
                  ) : (
                    <button type="button" className="soft-button" onClick={() => setConfirmDelete(true)}>
                      Remove item
                    </button>
                  )}
                </div>
              </form>
              {item.cutoutPath && (
                <div className="cutout-fix">
                  {confirmSwatch ? (
                    <span className="confirm">
                      Delete this cutout and show a color swatch instead?
                      <button
                        type="button"
                        className="danger-button"
                        onClick={async () => {
                          try {
                            await removeCutout(item)
                            setConfirmSwatch(false)
                            notify({ tone: 'info', title: 'Cutout removed', message: 'This piece shows as a color swatch now.' })
                          } catch (e) {
                            notify({ tone: 'error', title: 'Couldn’t remove the cutout', message: (e as Error).message })
                          }
                        }}
                      >
                        Yes, use a swatch
                      </button>
                      <button type="button" className="soft-button" onClick={() => setConfirmSwatch(false)}>
                        Keep it
                      </button>
                    </span>
                  ) : (
                    <>
                      <p>If the scanner made a mess of this cutout (dark clothes on a dark background are tricky), you can show a color swatch instead.</p>
                      <button type="button" className="soft-button" onClick={() => setConfirmSwatch(true)}>
                        Use a color swatch instead
                      </button>
                    </>
                  )}
                </div>
              )}
            </Paper>
          )}
        </div>
      </div>

      <section aria-labelledby="worn-title" className="worn-section">
        <h2 id="worn-title" className="section-title">
          Outfits with this piece
        </h2>
        {worn.length === 0 ? (
          <p>Not tagged in any outfits yet.</p>
        ) : (
          <ul className="mini-polaroids">
            {worn.map((outfit) => (
              <li key={outfit.id}>
                <Link to={`/outfit/${outfit.id}`}>
                  <Polaroid src={imageUrl(outfit.photoPath, 'small')} alt={`Outfit worn ${formatDate(outfit.wornOn)}`} seed={outfit.id} caption={formatDate(outfit.wornOn)} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </article>
  )
}
