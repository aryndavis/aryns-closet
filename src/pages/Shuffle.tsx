import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Icon, Paper, RansomText, Sparkle, Sticker } from '../components/scrapbook'
import { PALETTE_INFO, THEORIES, type LookColors, type Theory } from '../lib/colorMatch'
import { missingSlots, OPTIONAL_SLOTS, randomLook, shuffleLook, spinRoulette, SLOT_ORDER, type Look, type Mode, type Shape, type Slot } from '../lib/shuffle'
import { CATEGORY_NAMES } from '../lib/types'
import { useCloset } from '../state/ClosetContext'

const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export default function Shuffle() {
  const { items, imageUrl, canEdit } = useCloset()
  const hasDresses = items.some((i) => i.category === 'dress')
  const [shape, setShape] = useState<Shape>('separates')
  const [enabled, setEnabled] = useState<Set<Slot>>(new Set(['jacket', 'accessory']))
  const [locked, setLocked] = useState<Look>({})
  // Color theory builds each look around a palette (steered by the pieces you keep); Surprise me is pure chance.
  const [mode, setMode] = useState<Mode>('match')
  // Which color theory to follow. Any lets each shuffle pick a palette; the others must be followed exactly.
  const [theory, setTheory] = useState<Theory>('any')
  // The theory nothing in the closet fits, so the page can say so instead of showing a different one.
  const [noMatch, setNoMatch] = useState<LookColors | null>(null)
  const [first] = useState(() => shuffleLook(items, 'separates', new Set(['jacket', 'accessory']), {}, {}, 'match'))
  const [look, setLook] = useState<Look>(first.look)
  const [palette, setPalette] = useState<LookColors | null>(first.palette)
  const [spinning, setSpinning] = useState(false)
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearInterval(timer.current), [])

  const shuffle = (nextShape = shape, nextEnabled = enabled, nextMode = mode, nextTheory = theory) => {
    window.clearInterval(timer.current)
    const { look: final, palette: nextPalette, noMatch: missed } = spinRoulette(items, nextShape, nextEnabled, locked, look, nextMode, nextTheory)
    setNoMatch(missed)
    if (missed) {
      // Nothing fits: clear the cards (kept pieces stay, so they can be let go) and say so.
      setSpinning(false)
      setLook(final)
      setPalette(null)
      return
    }
    if (reduceMotion()) {
      setLook(final)
      setPalette(nextPalette)
      return
    }
    // Flip through random pieces like a slot machine, then land on the final look.
    setSpinning(true)
    let ticks = 0
    timer.current = window.setInterval(() => {
      ticks++
      if (ticks >= 8) {
        window.clearInterval(timer.current)
        setLook(final)
        setPalette(nextPalette)
        setSpinning(false)
      } else {
        setLook(randomLook(items, nextShape, nextEnabled, locked, {}))
      }
    }, 90)
  }

  const missing = missingSlots(items, shape)
  // With no match, only kept pieces keep a card.
  const slots = SLOT_ORDER[shape].filter((slot) => (!OPTIONAL_SLOTS.includes(slot) || enabled.has(slot)) && (!noMatch || look[slot]))

  return (
    <div className="shuffle-page">
      <h1 className="page-title">
        <RansomText text="OUTFIT ROULETTE" />
        <Icon name="crown" className="title-icon" />
      </h1>

      <div className="shuffle-controls">
        <div className="tabs" role="group" aria-label="Outfit shape">
          <button type="button" className="tab" aria-pressed={shape === 'separates'} onClick={() => (setShape('separates'), shuffle('separates'))}>
            Top + bottom
          </button>
          <button type="button" className="tab" aria-pressed={shape === 'dress'} disabled={!hasDresses} onClick={() => (setShape('dress'), shuffle('dress'))}>
            Dress
          </button>
        </div>
        <div className="tabs" role="group" aria-label="How pieces are picked">
          <button type="button" className="tab" aria-pressed={mode === 'match'} onClick={() => (setMode('match'), shuffle(shape, enabled, 'match'))}>
            Color theory
          </button>
          <button type="button" className="tab" aria-pressed={mode === 'surprise'} onClick={() => (setMode('surprise'), shuffle(shape, enabled, 'surprise'))}>
            Surprise me
          </button>
        </div>
        {mode === 'match' && (
          <div className="theory-picker">
            <label htmlFor="color-theory">Color theory</label>
            <select
              id="color-theory"
              value={theory}
              onChange={(e) => {
                const next = e.target.value as Theory
                setTheory(next)
                shuffle(shape, enabled, mode, next)
              }}
            >
              {THEORIES.map((choice) => (
                <option key={choice} value={choice}>
                  {choice === 'any' ? 'Any' : PALETTE_INFO[choice].name}
                </option>
              ))}
            </select>
          </div>
        )}
        {OPTIONAL_SLOTS.map((slot) => (
          <label key={slot} className="toggle">
            <input
              type="checkbox"
              checked={enabled.has(slot)}
              onChange={(e) => {
                const next = new Set(enabled)
                if (e.target.checked) next.add(slot)
                else next.delete(slot)
                setEnabled(next)
                shuffle(shape, next)
              }}
            />
            <span>Add {CATEGORY_NAMES[slot].toLowerCase()}</span>
          </label>
        ))}
      </div>

      {palette && !noMatch && items.length > 0 && (
        <p className="palette-note" aria-live="polite">
          <Sparkle className="palette-sparkle" />
          <span>
            <strong>{PALETTE_INFO[palette].name}</strong>: {PALETTE_INFO[palette].about}
          </span>
        </p>
      )}

      {missing.length > 0 && (
        <p className="hint">
          {canEdit ? (
            <>
              Add some {missing.map((m) => CATEGORY_NAMES[m].toLowerCase()).join(' and ')} to your closet to complete the roulette. <Link to="/add">Add an outfit →</Link>
            </>
          ) : (
            <>No {missing.map((m) => CATEGORY_NAMES[m].toLowerCase()).join(' or ')} in the closet yet.</>
          )}
        </p>
      )}

      {noMatch && items.length > 0 && (
        <div className="no-match" role="status">
          <Paper kind="sticky" tone="yellow" seed="no-match">
            <Sparkle className="palette-sparkle" />
            <p>
              {Object.values(locked).some(Boolean) ? (
                <>
                  Nothing fits <strong>{PALETTE_INFO[noMatch].name}</strong> with the pieces you’re keeping. Let go of a kept piece, try another color theory, or pick Any.
                </>
              ) : (
                <>
                  Nothing in your closet fits <strong>{PALETTE_INFO[noMatch].name}</strong> yet. As you add more outfits, more color combos open up. For now, try another color theory or pick Any.
                </>
              )}
            </p>
            {canEdit && !Object.values(locked).some(Boolean) && <Link to="/add">Add an outfit →</Link>}
          </Paper>
        </div>
      )}

      <ul className={`reels${spinning ? ' is-spinning' : ''}${noMatch ? ' only-kept' : ''}`} aria-live="polite">
        {slots.map((slot) => {
          const item = look[slot]
          const isLocked = Boolean(locked[slot])
          return (
            <li key={slot}>
              <Paper kind="card" label={CATEGORY_NAMES[slot]} seed={slot} className={isLocked ? 'is-kept' : ''}>
                <div className="reel">
                  {item ? (
                    <Link to={`/item/${item.id}`} className="reel-item">
                      <Sticker decorative item={item} src={imageUrl(item.cutoutPath, 'small')} />
                      <span>{item.name || CATEGORY_NAMES[item.category]}</span>
                    </Link>
                  ) : (
                    <span className="reel-empty">no {CATEGORY_NAMES[slot].toLowerCase()} yet</span>
                  )}
                </div>
                <button
                  type="button"
                  className={`lock${isLocked ? ' is-locked' : ''}`}
                  aria-pressed={isLocked}
                  disabled={!item}
                  onClick={() => setLocked((current) => ({ ...current, [slot]: isLocked ? undefined : item }))}
                >
                  <span aria-hidden="true">{isLocked ? '♥' : '♡'}</span> {isLocked ? 'keeping this' : 'keep'}
                </button>
              </Paper>
            </li>
          )
        })}
      </ul>

      <div className="shuffle-go">
        <button type="button" className="cta-button big" onClick={() => shuffle()} disabled={spinning || items.length === 0}>
          <Sparkle className="btn-sparkle" /> Shuffle! <Sparkle className="btn-sparkle" />
        </button>
      </div>
    </div>
  )
}
