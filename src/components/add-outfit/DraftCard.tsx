import type { Draft } from '../../hooks/useOutfitScan'
import { CATEGORIES, CATEGORY_NAMES, type Category, type Item } from '../../lib/types'
import { Paper } from '../scrapbook'

/** Step 3 of adding an outfit: one piece the scanner found, with fields to fix what it got wrong. */
export function DraftCard({
  draft,
  number,
  items,
  imageUrl,
  onChange,
}: {
  draft: Draft
  number: number
  /** Everything already in the closet, to offer "it's one I have". */
  items: Item[]
  imageUrl: (path: string | null) => string | undefined
  onChange: (patch: Partial<Draft>) => void
}) {
  const sameCategory = items.filter((item) => item.category === draft.category)
  const existing = draft.sameAs ? imageUrl(items.find((item) => item.id === draft.sameAs)?.cutoutPath ?? null) : undefined
  return (
    <Paper kind="card" label={`piece #${number}`} seed={draft.key}>
      <div className="draft">
        <span className="sticker sticker-md">
          <img src={draft.previewUrl} alt="" />
        </span>
        <div className="draft-fields">
          <label>
            <span>What is it?</span>
            <select value={draft.category} onChange={(e) => onChange({ category: e.target.value as Category, sameAs: '' })} disabled={!draft.include}>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {CATEGORY_NAMES[c]}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>Already in your closet?</span>
            <select value={draft.sameAs} onChange={(e) => onChange({ sameAs: e.target.value })} disabled={!draft.include}>
              <option value="">No, it’s new</option>
              {sameCategory.map((item) => (
                <option key={item.id} value={item.id}>
                  Yes: {item.name || item.colorName}
                </option>
              ))}
            </select>
          </label>
          {draft.sameAs ? (
            <p className="same-as">
              {existing && <img src={existing} alt="" />}
              Will be tagged in this outfit.
            </p>
          ) : (
            <label>
              <span>Name</span>
              <input value={draft.name} maxLength={120} onChange={(e) => onChange({ name: e.target.value })} disabled={!draft.include} />
            </label>
          )}
          <label className="toggle">
            <input type="checkbox" checked={!draft.include} onChange={(e) => onChange({ include: !e.target.checked })} />
            <span>Skip this one</span>
          </label>
        </div>
      </div>
    </Paper>
  )
}
