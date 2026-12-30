import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react'
import { demoStore } from '../lib/demoStore'
import { supabase, supabaseStore, URL_LIFETIME } from '../lib/supabaseStore'
import type { Item, ItemPatch, Outfit, OutfitItem, OutfitPatch, SaveOutfitInput } from '../lib/types'
import { pickImageUrl } from '../lib/smallImages'
import { closetReducer, emptyCloset, imagePaths, pathsToSign } from './closetData'
import { useAuthSession } from './useAuthSession'

// 'signed-out' only happens when the public view isn't set up (supabase/public-view.sql not run yet):
// then the app falls back to asking for a login before showing anything.
type Status = 'loading' | 'signed-out' | 'ready' | 'error'

interface ClosetValue {
  mode: 'cloud' | 'demo'
  status: Status
  /** True when the owner is signed in (or in demo mode). Visitors can only look. */
  canEdit: boolean
  error: string | null
  userEmail: string | null
  outfits: Outfit[]
  items: Item[]
  links: OutfitItem[]
  /**
   * Viewable URL for a stored image path (signed URL or blob URL). Pass `small` where the photo shows small (grids,
   * stickers): it gets the small copy when there is one.
   */
  imageUrl: (path: string | null, small?: 'small') => string | undefined
  itemsInOutfit: (outfitId: string) => Item[]
  outfitsWithItem: (itemId: string) => Outfit[]
  reload: () => void
  signIn: (email: string, password: string) => Promise<void>
  signOut: () => Promise<void>
  saveOutfit: (input: SaveOutfitInput) => Promise<Outfit>
  updateOutfit: (id: string, patch: OutfitPatch) => Promise<void>
  deleteOutfit: (outfit: Outfit) => Promise<void>
  updateItem: (id: string, patch: ItemPatch) => Promise<void>
  deleteItem: (item: Item) => Promise<void>
  removeCutout: (item: Item) => Promise<void>
  /** Owner only, temporary: makes small copies of photos saved before small copies existed, then shows them. */
  makeSmallCopies: (onProgress: (done: number, total: number) => void) => Promise<{ made: number; failed: number; alreadyHad: number }>
}

const ClosetContext = createContext<ClosetValue | null>(null)

// Photo links stop working after URL_LIFETIME, so a page open that long gets fresh ones well before then.
const RENEW_LINKS_AFTER_MS = (URL_LIFETIME - 2 * 60 * 60) * 1000

export function ClosetProvider({ children }: { children: ReactNode }) {
  const mode = supabase ? 'cloud' : 'demo'
  const store = useMemo(() => (supabase ? supabaseStore(supabase) : demoStore()), [])
  const [status, setStatus] = useState<Status>('loading')
  const [error, setError] = useState<string | null>(null)
  const [closet, dispatch] = useReducer(closetReducer, undefined, emptyCloset)
  const { outfits, items, links, urls } = closet

  // Bumped on every load and whenever the signed-in person changes, so a slow response can't land afterwards.
  const loadRun = useRef(0)
  // When the photo links were made (Supabase mode), so they can be renewed before they expire.
  const linksMadeAt = useRef(0)

  const session = useAuthSession(supabase, () => {
    // Signed in, out, or as someone else: show the loading screen, and clear right away so nothing from the
    // previous view stays on screen.
    loadRun.current++
    dispatch({ type: 'cleared' })
    setError(null)
    setStatus('loading')
  })
  const userId = session?.user.id
  const checkingLogin = session === undefined
  const signedIn = mode === 'demo' || Boolean(userId)

  // Fetches the closet. Whatever starts a load (signing in or out, or Try again) shows the loading screen;
  // this only fills in the result.
  const fetchCloset = useCallback(
    (asVisitor: boolean) => {
      const run = ++loadRun.current
      ;(async () => {
        const data = await store.load()
        const signed = await store.imageUrls(pathsToSign(data))
        if (run !== loadRun.current) return
        dispatch({ type: 'loaded', data, urls: signed })
        linksMadeAt.current = Date.now()
        setStatus('ready')
      })().catch((e: Error) => {
        if (run !== loadRun.current) return
        if (asVisitor) {
          // The public view isn't set up yet, so ask for a login like before.
          dispatch({ type: 'cleared' })
          return setStatus('signed-out')
        }
        setError(e.message)
        setStatus('error')
      })
    },
    [store],
  )

  useEffect(() => {
    if (checkingLogin) return
    // Signed out: show the public, read-only closet.
    fetchCloset(!signedIn)
    // Keyed on the user id, so token refreshes don't trigger a reload.
  }, [checkingLogin, signedIn, userId, fetchCloset])

  // A tab left open for hours (or a phone that slept) gets fresh photo links when it's looked at again, and every
  // so often while it's open, instead of showing broken images once the old links expire.
  useEffect(() => {
    if (mode !== 'cloud' || status !== 'ready') return
    const renew = () => {
      if (document.hidden || Date.now() - linksMadeAt.current < RENEW_LINKS_AFTER_MS) return
      const run = loadRun.current
      linksMadeAt.current = Date.now()
      store.imageUrls(pathsToSign({ outfits, items })).then(
        (signed) => {
          if (run === loadRun.current) dispatch({ type: 'urls-renewed', urls: signed })
        },
        () => {
          linksMadeAt.current = 0 // try again next time
        },
      )
    }
    document.addEventListener('visibilitychange', renew)
    const timer = window.setInterval(renew, 15 * 60 * 1000)
    return () => {
      document.removeEventListener('visibilitychange', renew)
      window.clearInterval(timer)
    }
  }, [mode, status, store, outfits, items])

  // Runs a change, then applies its result only if the view hasn't changed meanwhile (for example, a sign-out).
  const commit = async <T,>(change: Promise<T>, apply: (result: T) => void) => {
    const run = loadRun.current
    const result = await change
    if (run === loadRun.current) apply(result)
    return result
  }

  const value: ClosetValue = {
    mode,
    status,
    canEdit: signedIn,
    error,
    userEmail: session?.user.email ?? null,
    outfits,
    items,
    links,
    imageUrl: (path, small) => pickImageUrl(urls, path, small === 'small'),
    itemsInOutfit: (outfitId) => {
      const ids = new Set(links.filter((l) => l.outfitId === outfitId).map((l) => l.itemId))
      return items.filter((i) => ids.has(i.id))
    },
    outfitsWithItem: (itemId) => {
      const ids = new Set(links.filter((l) => l.itemId === itemId).map((l) => l.outfitId))
      return outfits.filter((o) => ids.has(o.id))
    },
    reload: () => {
      setError(null)
      setStatus('loading')
      fetchCloset(!signedIn)
    },
    async signIn(email, password) {
      if (!supabase) return
      const { error: authError } = await supabase.auth.signInWithPassword({ email, password })
      if (authError) throw new Error(authError.message === 'Invalid login credentials' ? 'That email and password don’t match.' : authError.message)
    },
    async signOut() {
      if (!supabase) return
      const { error: signOutError } = await supabase.auth.signOut()
      if (signOutError) await supabase.auth.signOut({ scope: 'local' })
    },
    async saveOutfit(input) {
      const saving = (async () => {
        const saved = await store.saveOutfit(input)
        return { saved, signed: await store.imageUrls(pathsToSign({ outfits: [saved.outfit], items: saved.items })) }
      })()
      const { saved } = await commit(saving, ({ saved, signed }) => dispatch({ type: 'outfit-saved', ...saved, urls: signed }))
      return saved.outfit
    },
    async updateOutfit(id, patch) {
      await commit(store.updateOutfit(id, patch), (outfit) => dispatch({ type: 'outfit-updated', outfit }))
    },
    async deleteOutfit(outfit) {
      await commit(store.deleteOutfit(outfit), () => dispatch({ type: 'outfit-deleted', id: outfit.id }))
    },
    async updateItem(id, patch) {
      await commit(store.updateItem(id, patch), (item) => dispatch({ type: 'item-updated', item }))
    },
    async deleteItem(item) {
      await commit(store.deleteItem(item), () => dispatch({ type: 'item-deleted', id: item.id }))
    },
    async removeCutout(item) {
      await commit(store.removeCutout(item), (updated) => dispatch({ type: 'item-updated', item: updated }))
    },
    async makeSmallCopies(onProgress) {
      const result = await store.makeSmallCopies(imagePaths({ outfits, items }), onProgress)
      const signed = await store.imageUrls(pathsToSign({ outfits, items }))
      dispatch({ type: 'urls-renewed', urls: signed })
      return result
    },
  }

  return <ClosetContext.Provider value={value}>{children}</ClosetContext.Provider>
}

export function useCloset() {
  const value = useContext(ClosetContext)
  if (!value) throw new Error('useCloset must be used inside ClosetProvider')
  return value
}
