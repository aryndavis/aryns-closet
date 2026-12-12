import { useEffect, useMemo, useRef, useState } from 'react'
import { today } from '../lib/dates'
import { preparePhoto } from '../lib/images'
import { photoTakenOn } from '../lib/photoDate'
import type { Category } from '../lib/types'
import { useToasts } from '../state/Toasts'
import type { Detection } from '../vision/protocol'
import { isScanCancelled, scanOutfit, type ScanProgress } from '../vision/scanner'

/** One piece the scanner found, as the person is reviewing it before saving. */
export type Draft = {
  key: string
  detection: Detection
  previewUrl: string
  include: boolean
  category: Category
  name: string
  /** '' = add as a new item; otherwise the id of an item already in the closet. */
  sameAs: string
}

export type ScanStep = { name: 'pick' } | { name: 'scanning'; progress: ScanProgress | null } | { name: 'review' }

/**
 * Takes an outfit photo from picked file to reviewable drafts: prepares the photo, reads the date it was taken,
 * runs the clothing scanner, and turns what it finds into drafts. Picking another photo (or leaving the page)
 * cancels a scan in progress, and every blob URL it makes is released.
 */
export function useOutfitScan({ onPhotoReady }: { onPhotoReady: (takenOn: string | null) => void }) {
  const { notify } = useToasts()
  const [step, setStep] = useState<ScanStep>({ name: 'pick' })
  const [photo, setPhoto] = useState<Blob | null>(null)
  const [drafts, setDrafts] = useState<Draft[]>([])

  const scanRun = useRef(0)
  const scanAbort = useRef<AbortController | null>(null)
  const cancelScan = () => {
    scanRun.current++
    scanAbort.current?.abort()
    scanAbort.current = null
  }
  useEffect(() => cancelScan, [])

  const photoUrl = useMemo(() => (photo ? URL.createObjectURL(photo) : undefined), [photo])
  useEffect(() => () => void (photoUrl && URL.revokeObjectURL(photoUrl)), [photoUrl])

  // Sticker previews are blob URLs; release them when a new photo is scanned or the page closes.
  const previewUrls = useRef<string[]>([])
  const releasePreviews = () => {
    previewUrls.current.forEach((url) => URL.revokeObjectURL(url))
    previewUrls.current = []
  }
  useEffect(() => releasePreviews, [])

  async function start(file: File | undefined) {
    if (!file) return
    cancelScan()
    const run = scanRun.current
    const controller = new AbortController()
    scanAbort.current = controller
    let prepared: Blob
    let taken: string | null
    try {
      // Read the date from the original file: preparing the photo strips its metadata.
      ;[prepared, taken] = await Promise.all([preparePhoto(file), photoTakenOn(file, today())])
    } catch (e) {
      if (run === scanRun.current) notify({ tone: 'error', title: 'Couldn’t use that photo', message: (e as Error).message })
      return
    }
    // Another photo may have been picked while this one was being prepared.
    if (run !== scanRun.current) return
    setPhoto(prepared)
    onPhotoReady(taken)
    setDrafts([])
    setStep({ name: 'scanning', progress: null })
    try {
      const { detections, rejections } = await scanOutfit(
        prepared,
        (progress) => {
          if (run === scanRun.current) setStep({ name: 'scanning', progress })
        },
        controller.signal,
      )
      if (run !== scanRun.current) return
      releasePreviews()
      setDrafts(
        detections.map((detection, i) => ({
          key: `${run}-${i}`,
          detection,
          previewUrl: (previewUrls.current[i] = URL.createObjectURL(detection.cutout)),
          include: true,
          category: detection.category,
          name: `${detection.colorName} ${detection.kind}`,
          sameAs: '',
        })),
      )
      for (const rejection of rejections) {
        notify({
          tone: 'error',
          title: `Couldn’t catalog the ${rejection.kind}`,
          message: `It’s ${rejection.reason}, so it wasn’t added to your closet. The full photo still goes in your lookbook.`,
        })
      }
      if (detections.length === 0 && rejections.length === 0) {
        notify({ tone: 'info', title: 'No clothes spotted', message: 'The scanner didn’t find any pieces, but you can still save the photo to your lookbook.' })
      }
    } catch (e) {
      if (isScanCancelled(e) || run !== scanRun.current) return
      notify({ tone: 'error', title: 'The clothing scanner hit a snag', message: `${(e as Error).message} You can still save the photo to your lookbook.` })
    }
    setStep({ name: 'review' })
  }

  const updateDraft = (key: string, patch: Partial<Draft>) => setDrafts((list) => list.map((d) => (d.key === key ? { ...d, ...patch } : d)))

  /** Back to picking a photo, dropping this one and anything found in it. */
  const reset = () => {
    cancelScan()
    setPhoto(null)
    setDrafts([])
    setStep({ name: 'pick' })
  }

  return { step, photo, photoUrl, drafts, start, updateDraft, reset }
}
