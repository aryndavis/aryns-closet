// Telling a jacket from a top. The clothing model has one label for everything worn on the upper body, so each
// top it finds is compared with short descriptions of jackets and tops (CLIP embeddings, prepared ahead of time by
// scripts/top-or-jacket-prompts.mjs). A jacket needs a clear majority; when it's close, the piece stays a top,
// and the review step lets you change it either way.
import prompts from './top-or-jacket.json'

/** How sure the comparison must be before a top becomes a jacket. */
export const JACKET_THRESHOLD = 0.6

/** CLIP's usual temperature for turning similarities into probabilities. */
const SCALE = 100

/** The chance (0 to 1) that a picture shows a jacket, given its CLIP image embedding. */
export function jacketChance(imageEmbedding: ArrayLike<number>): number {
  let length = 0
  for (let i = 0; i < imageEmbedding.length; i++) length += imageEmbedding[i] ** 2
  length = Math.sqrt(length) || 1
  const scores = prompts.descriptions.map(({ vector }) => {
    let dot = 0
    for (let i = 0; i < vector.length; i++) dot += vector[i] * imageEmbedding[i]
    return (SCALE * dot) / length
  })
  // Softmax over every description; the jacket descriptions' combined share is the answer.
  const best = Math.max(...scores)
  const weights = scores.map((score) => Math.exp(score - best))
  const total = weights.reduce((sum, w) => sum + w, 0)
  return prompts.descriptions.reduce((sum, { answer }, i) => sum + (answer === 'jacket' ? weights[i] : 0), 0) / total
}

export const isJacket = (imageEmbedding: ArrayLike<number>) => jacketChance(imageEmbedding) >= JACKET_THRESHOLD
