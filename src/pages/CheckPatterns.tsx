// Checks every older piece's cutout for a pattern at once. Nothing saves until each result is approved.
// Temporary: once every piece is marked, revert the pull request that added this page. The saved patterns stay.
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Icon, Paper, RansomText, Sticker } from '../components/scrapbook'
import { describePattern } from '../lib/itemColor'
import { patternPatch, reviewOrder, uncheckedPieces, type PatternResult } from '../lib/patternReview'
import { checkCutoutPattern } from '../lib/readCutout'
import { CATEGORY_NAMES, type Item } from '../lib/types'
import { useCloset } from '../state/ClosetContext'
import { useToasts } from '../state/Toasts'

export default function CheckPatterns() {
  const { items, imageUrl } = useCloset()
  // The list is set when the page opens, so a piece stays put after it's saved.
  const [pieces] = useState(() => uncheckedPieces(items).map(({ id, cutoutPath }) => ({ id, url: imageUrl(cutoutPath) })))
  const [done, setDone] = useState(0)
  const [results, setResults] = useState<PatternResult[] | null>(null)

  useEffect(() => {
    let stopped = false
    ;(async () => {
      const found: PatternResult[] = []
      for (const { id, url } of pieces) {
        // One that won't load shouldn't stop the rest; it gets marked by hand instead.
        const reading = url ? await checkCutoutPattern(url).catch(() => null) : null
        if (stopped) return
        found.push({ id, patterned: reading?.patterned ?? null, colors: reading?.colors ?? [] })
        setDone(found.length)
      }
      setResults(reviewOrder(found))
    })()
    return () => {
      stopped = true
    }
  }, [pieces])

  return (
    <div className="check-patterns">
      <p className="breadcrumb">
        <Link to="/closet">← Closet</Link>
      </p>
      <h1 className="page-title">
        <RansomText text="PATTERN" />
        <RansomText text="CHECK" />
        <Icon name="butterfly" className="title-icon" />
      </h1>
      {pieces.length === 0 ? (
        <Paper kind="sticky" tone="yellow" label="all done" className="narrow">
          <p>Every piece in the closet is marked patterned or solid.</p>
        </Paper>
      ) : (
        <>
          <p className="notes-intro">These pieces were never marked patterned or solid. Fix any the check got wrong, then save each one.</p>
          <p className="check-progress" role="status">
            {results ? `Checked ${pieces.length} ${pieces.length === 1 ? 'piece' : 'pieces'}.` : 'Checking the cutouts…'}
          </p>
          {results ? (
            <ul className="sticker-board check-board">
              {results.map((result) => {
                const item = items.find((i) => i.id === result.id)
                return item && <PieceCheck key={item.id} item={item} result={result} />
              })}
            </ul>
          ) : (
            <progress className="check-bar" aria-label="Cutouts checked" value={done} max={pieces.length} />
          )}
        </>
      )}
    </div>
  )
}

function PieceCheck({ item, result }: { item: Item; result: PatternResult }) {
  const { imageUrl, updateItem } = useCloset()
  const { notify } = useToasts()
  const [choice, setChoice] = useState(result.patterned)
  const [saving, setSaving] = useState(false)
  const name = item.name || CATEGORY_NAMES[item.category]
  const saved = choice !== null && item.patterned === choice
  const found = describePattern({ patterned: result.patterned, patternColors: result.colors })
  const unread = item.cutoutPath ? 'Couldn’t read the cutout' : 'No cutout to check'

  const save = async () => {
    if (choice === null || saved || saving) return
    setSaving(true)
    try {
      await updateItem(item.id, patternPatch(item, choice, result.colors))
    } catch (e) {
      notify({ tone: 'error', title: `Couldn’t save ${name}`, message: (e as Error).message })
    } finally {
      setSaving(false)
    }
  }

  return (
    <li className="board-item">
      <Sticker decorative item={item} src={imageUrl(item.cutoutPath)} />
      <h2 className="label-tape">{name}</h2>
      <p className="check-found">
        {result.patterned === null ? unread : (found?.replace('Patterned', 'Looks patterned') ?? 'Looks solid')}
        {result.colors.map((hex) => (
          <i key={hex} className="dot" style={{ background: hex }} aria-hidden="true" />
        ))}
      </p>
      <fieldset className="check-choice" disabled={saving}>
        <legend className="sr-only">Is {name} patterned or solid?</legend>
        {[true, false].map((value) => (
          <label key={String(value)} className="toggle">
            <input type="radio" name={`pattern-${item.id}`} checked={choice === value} onChange={() => setChoice(value)} />
            <span>{value ? 'Patterned' : 'Solid'}</span>
          </label>
        ))}
      </fieldset>
      {/* aria-disabled, not disabled, so keyboard focus stays here after saving. */}
      <button type="button" className="soft-button" onClick={save} aria-disabled={choice === null || saved || saving}>
        {saving ? 'Saving…' : saved ? 'Saved ♡' : 'Save'}
        <span className="sr-only"> {name}</span>
      </button>
    </li>
  )
}
