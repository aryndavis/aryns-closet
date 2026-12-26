// Every piece laid out at once, to fix its main color and, for a patterned piece, up to three pattern colors. Only
// the owner sees it. Each piece saves on its own, and nothing saves until its Save button is pressed.
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Icon, RansomText, Sticker } from '../components/scrapbook'
import { addPatternColor, colorBoardPatch, draftFor, MAX_PATTERN_COLORS, type ColorDraft } from '../lib/colorBoard'
import { MAX_COLOR_NAME, suggestColorName } from '../lib/itemColor'
import { CATEGORIES, CATEGORY_LABELS, CATEGORY_NAMES, type Category, type Item } from '../lib/types'
import { useCloset } from '../state/ClosetContext'
import { useToasts } from '../state/Toasts'

export default function Colors() {
  const { items } = useCloset()
  const [params, setParams] = useSearchParams()
  const raw = params.get('show')
  const show: Category | 'all' = raw && (CATEGORIES as readonly string[]).includes(raw) ? (raw as Category) : 'all'
  const shown = items.filter((i) => show === 'all' || i.category === show)

  return (
    <div className="colors-page">
      <p className="breadcrumb">
        <Link to="/closet">← Closet</Link>
      </p>
      <h1 className="page-title">
        <RansomText text="COLORS" />
        <Icon name="butterfly" className="title-icon" />
      </h1>
      <p className="notes-intro">
        Fix any piece’s color here, and give a patterned piece up to {MAX_PATTERN_COLORS} pattern colors. Outfit roulette uses them for color theory. Each piece
        saves on its own.
      </p>
      <div className="tabs" role="group" aria-label="Show">
        {(['all', ...CATEGORIES] as const).map((key) => (
          <button key={key} type="button" className="tab" aria-pressed={show === key} onClick={() => setParams(key === 'all' ? {} : { show: key }, { replace: true })}>
            {key === 'all' ? 'Everything' : CATEGORY_LABELS[key]}{' '}
            <span className="count">{key === 'all' ? items.length : items.filter((i) => i.category === key).length}</span>
          </button>
        ))}
      </div>
      {shown.length === 0 ? (
        <p>Nothing in this section yet.</p>
      ) : (
        <ul className="sticker-board color-board">
          {shown.map((item) => (
            <PieceColors key={item.id} item={item} />
          ))}
        </ul>
      )}
    </div>
  )
}

function PieceColors({ item }: { item: Item }) {
  const { imageUrl, updateItem } = useCloset()
  const { notify } = useToasts()
  const [draft, setDraft] = useState<ColorDraft>(() => draftFor(item))
  const [saving, setSaving] = useState(false)
  const [justSaved, setJustSaved] = useState(false)
  const name = item.name || CATEGORY_NAMES[item.category]
  const change = (next: Partial<ColorDraft>) => {
    setDraft((d) => ({ ...d, ...next }))
    setJustSaved(false)
  }

  let patch: ReturnType<typeof colorBoardPatch> = null
  let problem: string | null = null
  try {
    patch = colorBoardPatch(item, draft)
  } catch (e) {
    problem = (e as Error).message
  }

  const save = async () => {
    if (!patch || saving) return
    setSaving(true)
    try {
      await updateItem(item.id, patch)
      // Saved: the draft now matches what's stored, so the button reads Saved until the next change.
      setDraft((d) => ({ ...d, touched: false }))
      setJustSaved(true)
    } catch (e) {
      notify({ tone: 'error', title: `Couldn’t save ${name}`, message: (e as Error).message })
    } finally {
      setSaving(false)
    }
  }

  return (
    <li className="board-item color-piece">
      <Link to={`/item/${item.id}`} className="color-piece-link">
        <Sticker decorative item={{ ...item, colorHex: draft.hex }} src={imageUrl(item.cutoutPath)} />
        <h2 className="label-tape">{name}</h2>
      </Link>
      <fieldset className="color-fields" disabled={saving}>
        <legend className="sr-only">{name}’s colors</legend>
        <div className="color-main">
          <label>
            <span className="sr-only">{name}’s main color</span>
            <input
              type="color"
              value={draft.hex}
              onChange={(e) => change({ hex: e.target.value, name: suggestColorName(e.target.value), touched: true })}
            />
          </label>
          <label>
            <span className="sr-only">{name}’s color name</span>
            <input value={draft.name} maxLength={MAX_COLOR_NAME} placeholder="color name" onChange={(e) => change({ name: e.target.value, touched: true })} />
          </label>
        </div>
        <label className="toggle">
          <input type="checkbox" checked={draft.patterned} onChange={(e) => change({ patterned: e.target.checked })} />
          <span>Patterned</span>
        </label>
        {draft.patterned && (
          <div className="pattern-colors" role="group" aria-label={`${name}’s pattern colors`}>
            {draft.patternColors.map((hex, i) => (
              <span key={i} className="pattern-color">
                <input
                  type="color"
                  value={hex}
                  aria-label={`Pattern color ${i + 1}`}
                  onChange={(e) => change({ patternColors: draft.patternColors.map((c, j) => (j === i ? e.target.value : c)) })}
                />
                <button
                  type="button"
                  className="pattern-remove"
                  aria-label={`Remove pattern color ${i + 1}`}
                  onClick={() => change({ patternColors: draft.patternColors.filter((_, j) => j !== i) })}
                >
                  ×
                </button>
              </span>
            ))}
            {draft.patternColors.length < MAX_PATTERN_COLORS && (
              <button type="button" className="pattern-add" onClick={() => change({ patternColors: addPatternColor(draft.patternColors, draft.hex) })}>
                + color
              </button>
            )}
          </div>
        )}
      </fieldset>
      {problem && (
        <p className="form-error" role="alert">
          {problem}
        </p>
      )}
      {/* aria-disabled, not disabled, so keyboard focus stays here after saving. */}
      <button type="button" className="soft-button" onClick={save} aria-disabled={!patch || saving}>
        {saving ? 'Saving…' : justSaved && !patch ? 'Saved ♡' : 'Save'}
        <span className="sr-only"> {name}</span>
      </button>
    </li>
  )
}
