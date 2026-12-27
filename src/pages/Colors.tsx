// Every piece laid out at once, to fix its main color and, for a patterned piece, up to three pattern colors. Only
// the owner sees it. Each piece saves on its own, and nothing saves until its Save button is pressed.
import { useRef, useState, type MouseEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Icon, RansomText, Sticker } from '../components/scrapbook'
import { addPatternColor, colorBoardPatch, draftFor, MAX_PATTERN_COLORS, withMainColor, withName, type ColorDraft } from '../lib/colorBoard'
import { COLOR_NAMES, colorFromName } from '../lib/colorWords'
import { MAX_COLOR_NAME } from '../lib/itemColor'
import { photoPoint, sampleHex } from '../lib/photoColor'
import { readCutoutPixels } from '../lib/readCutout'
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
        Fix any piece’s color here, and give a patterned piece up to {MAX_PATTERN_COLORS} pattern colors. Tap a piece’s photo to pick a color right off it,
        or type a color’s name and fine-tune it from there. Outfit roulette uses them for color theory. Each piece saves on its own.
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
      {/* Suggestions for every color name box on the page. */}
      <datalist id="color-words">
        {COLOR_NAMES.map((word) => (
          <option key={word} value={word} />
        ))}
      </datalist>
    </div>
  )
}

/** Which color a tap on the photo fills: the main color, or a pattern color by its place. */
type PickFor = 'main' | number

function EyedropperIcon() {
  return (
    <svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true" focusable="false">
      <path
        d="M19.4 3.6a2.6 2.6 0 0 0-3.7 0l-2.4 2.4-1-1-1.6 1.6 1 1-7 7c-.4.4-.6.8-.7 1.3L3.5 19l-.9.9 1.5 1.5.9-.9 3.1-.5c.5-.1.9-.3 1.3-.7l7-7 1 1 1.6-1.6-1-1 2.4-2.4a2.6 2.6 0 0 0 0-3.7Zm-11 12.6-2 .3.3-2 6.9-6.9 1.7 1.7-6.9 6.9Z"
        fill="currentColor"
      />
    </svg>
  )
}

function PieceColors({ item }: { item: Item }) {
  const { imageUrl, updateItem } = useCloset()
  const { notify } = useToasts()
  const [draft, setDraft] = useState<ColorDraft>(() => draftFor(item))
  const [saving, setSaving] = useState(false)
  const [justSaved, setJustSaved] = useState(false)
  const [pickFor, setPickForState] = useState<PickFor>('main')
  const [pickNote, setPickNote] = useState('')
  // Choosing another color to pick clears an old note about a missed tap.
  // The same choice for a photo tap still loading the photo, so it fills the color chosen by the time it lands.
  const pickForNow = useRef<PickFor>('main')
  const setPickFor = (target: PickFor) => {
    pickForNow.current = target
    setPickForState(target)
    setPickNote('')
  }
  const pixels = useRef<Promise<ImageData> | null>(null)
  const name = item.name || CATEGORY_NAMES[item.category]
  const photo = imageUrl(item.cutoutPath)
  // Changes are worked out from the latest draft, so one that lands later (a photo tap) can't undo edits made meanwhile.
  const change = (next: Partial<ColorDraft> | ((d: ColorDraft) => Partial<ColorDraft>)) => {
    setDraft((d) => ({ ...d, ...(typeof next === 'function' ? next(d) : next) }))
    setJustSaved(false)
  }
  const setPatternColor = (i: number, hex: string) => change((d) => ({ patternColors: d.patternColors.map((c, j) => (j === i ? hex : c)) }))
  // The color a newly typed name means, offered as a button rather than set on every keystroke, so typing a name
  // never throws away a color just picked off the photo. A saved name isn't offered: its color was already chosen.
  const named = draft.nameTyped && draft.name.trim() !== item.colorName ? colorFromName(draft.name) : null

  let patch: ReturnType<typeof colorBoardPatch> = null
  let problem: string | null = null
  try {
    patch = colorBoardPatch(item, draft)
  } catch (e) {
    problem = (e as Error).message
  }

  const pick = async (e: MouseEvent<HTMLDivElement>) => {
    // The tap has to land on the photo itself, not the space around the sticker.
    const img = e.target
    if (!(img instanceof HTMLImageElement)) return
    // offsetX/Y are in the photo's own box, before the sticker's tilt, so the tilt doesn't throw the point off.
    const point = photoPoint(e.nativeEvent.offsetX, e.nativeEvent.offsetY, img.clientWidth, img.clientHeight, img.naturalWidth, img.naturalHeight)
    if (!photo) return
    const seeThrough = 'That spot is see-through. Tap the piece itself.'
    if (!point) {
      setPickNote(seeThrough)
      return
    }
    try {
      pixels.current ??= readCutoutPixels(photo)
      const read = await pixels.current
      const hex = sampleHex(read.data, read.width, read.height, point.x, point.y, point.radius)
      if (!hex) {
        setPickNote(seeThrough)
        return
      }
      setPickNote('')
      const target = pickForNow.current
      if (target === 'main') change((d) => withMainColor(d, hex))
      else setPatternColor(target, hex)
    } catch (err) {
      pixels.current = null
      setPickNote((err as Error).message)
    }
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

  const pickButton = (target: PickFor, label: string) =>
    photo && (
      <button type="button" className="pick-from-photo" aria-pressed={pickFor === target} aria-label={`Pick ${label} from the photo`} onClick={() => setPickFor(target)}>
        <EyedropperIcon />
      </button>
    )
  const pickLabel = pickFor === 'main' ? 'the main color' : `pattern color ${pickFor + 1}`

  return (
    <li className="board-item color-piece">
      {photo ? (
        // Tapping the photo is the quick way; every color here can be set with its picker too.
        <div className="color-photo" onClick={pick}>
          <Sticker decorative item={{ ...item, colorHex: draft.hex }} src={photo} />
        </div>
      ) : (
        <Sticker decorative item={{ ...item, colorHex: draft.hex }} />
      )}
      <Link to={`/item/${item.id}`} className="color-piece-link">
        <h2 className="label-tape">{name}</h2>
      </Link>
      {photo && (
        <p className="pick-hint" role="status">
          {pickNote || `Tap the photo for ${pickLabel}`}
        </p>
      )}
      <fieldset className="color-fields" disabled={saving}>
        <legend className="sr-only">{name}’s colors</legend>
        <div className="color-main">
          <span className="swatch-slot">
            <label>
              <span className="sr-only">{name}’s main color</span>
              <input type="color" value={draft.hex} onChange={(e) => change(withMainColor(draft, e.target.value))} />
            </label>
            {pickButton('main', 'the main color')}
          </span>
          <label>
            <span className="sr-only">{name}’s color name</span>
            <input
              value={draft.name}
              maxLength={MAX_COLOR_NAME}
              placeholder="color name"
              list="color-words"
              onChange={(e) => change(withName(e.target.value))}
            />
          </label>
        </div>
        {named && named !== draft.hex && (
          <button type="button" className="use-named" onClick={() => change(withMainColor(draft, named))}>
            <span className="use-named-swatch" style={{ background: named }} aria-hidden="true" />
            Set to {draft.name.trim()}
          </button>
        )}
        <label className="toggle">
          <input type="checkbox" checked={draft.patterned} onChange={(e) => change({ patterned: e.target.checked })} />
          <span>Patterned</span>
        </label>
        {draft.patterned && (
          <div className="pattern-colors" role="group" aria-label={`${name}’s pattern colors`}>
            {draft.patternColors.map((hex, i) => (
              <span key={i} className="pattern-color swatch-slot">
                <input type="color" value={hex} aria-label={`Pattern color ${i + 1}`} onChange={(e) => setPatternColor(i, e.target.value)} />
                <button
                  type="button"
                  className="pattern-remove"
                  aria-label={`Remove pattern color ${i + 1}`}
                  onClick={() => {
                    change({ patternColors: draft.patternColors.filter((_, j) => j !== i) })
                    if (pickFor !== 'main' && pickFor >= i) setPickFor(pickFor === i ? 'main' : pickFor - 1)
                  }}
                >
                  ×
                </button>
                {pickButton(i, `pattern color ${i + 1}`)}
              </span>
            ))}
            {draft.patternColors.length < MAX_PATTERN_COLORS && (
              <button
                type="button"
                className="pattern-add"
                onClick={() => {
                  change({ patternColors: addPatternColor(draft.patternColors, draft.hex) })
                  // The new color is the one a photo tap fills next.
                  if (photo) setPickFor(draft.patternColors.length)
                }}
              >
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
