import { smallPath } from '../lib/smallImages'
import type { ClosetData, Item, Outfit, OutfitItem } from '../lib/types'

/** Everything the app shows: the closet itself plus a viewable URL for each stored image path. */
export interface ClosetState extends ClosetData {
  urls: Map<string, string>
}

export type ClosetAction =
  | { type: 'loaded'; data: ClosetData; urls: Map<string, string> }
  | { type: 'cleared' }
  | { type: 'urls-renewed'; urls: Map<string, string> }
  | { type: 'outfit-saved'; outfit: Outfit; items: Item[]; links: OutfitItem[]; urls: Map<string, string> }
  | { type: 'outfit-updated'; outfit: Outfit }
  | { type: 'outfit-deleted'; id: string }
  | { type: 'item-updated'; item: Item }
  | { type: 'item-deleted'; id: string }

export const emptyCloset = (): ClosetState => ({ outfits: [], items: [], links: [], urls: new Map() })

const replace = <T extends { id: string }>(list: T[], next: T) => list.map((x) => (x.id === next.id ? next : x))

/** How each change to the closet updates what's on screen. Pure, so it's tested on its own. */
export function closetReducer(state: ClosetState, action: ClosetAction): ClosetState {
  switch (action.type) {
    case 'loaded':
      return { ...action.data, urls: action.urls }
    case 'cleared':
      return emptyCloset()
    case 'urls-renewed':
      // Merged, so a photo added while the links were being renewed keeps its own.
      return { ...state, urls: new Map([...state.urls, ...action.urls]) }
    case 'outfit-saved':
      return {
        outfits: [action.outfit, ...state.outfits],
        items: [...action.items, ...state.items],
        links: [...state.links, ...action.links],
        urls: new Map([...state.urls, ...action.urls]),
      }
    case 'outfit-updated':
      return { ...state, outfits: replace(state.outfits, action.outfit) }
    case 'outfit-deleted':
      return { ...state, outfits: state.outfits.filter((o) => o.id !== action.id), links: state.links.filter((l) => l.outfitId !== action.id) }
    case 'item-updated':
      return { ...state, items: replace(state.items, action.item) }
    case 'item-deleted':
      return { ...state, items: state.items.filter((i) => i.id !== action.id), links: state.links.filter((l) => l.itemId !== action.id) }
  }
}

/** Every stored image the closet shows: outfit photos and piece cutouts. */
export const imagePaths = (data: Pick<ClosetData, 'outfits' | 'items'>) => [
  ...data.outfits.map((o) => o.photoPath),
  ...data.items.flatMap((i) => (i.cutoutPath ? [i.cutoutPath] : [])),
]

/** The images to ask for links to: each one, plus its small copy when there is one (see smallImages.ts). */
export const pathsToSign = (data: Pick<ClosetData, 'outfits' | 'items'>) => imagePaths(data).flatMap((path) => [path, smallPath(path)])
