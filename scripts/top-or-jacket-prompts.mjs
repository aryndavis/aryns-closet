// Builds src/vision/top-or-jacket.json: CLIP's text embeddings for short descriptions of jackets and tops.
// (Comparing with each description beat averaging them into one per answer on test photos: 28 of 33 vs 25 of 33.)
// Run it only when the descriptions change: `node scripts/top-or-jacket-prompts.mjs`.
//
// The scanner compares a found top's picture with these embeddings to tell a jacket from a shirt. Computing them
// here, once, means the app only ships CLIP's image half and never needs the text model or a tokenizer.
import { AutoTokenizer, CLIPTextModelWithProjection } from '@huggingface/transformers'
import { readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const config = JSON.parse(await readFile(join(root, 'src/vision/model.json'), 'utf8'))
const { model, revision } = config.models.find((m) => m.role === 'top-or-jacket')

/** What each answer looks like, in a few phrasings. More variety makes the comparison steadier. */
const PROMPTS = {
  jacket: ['a jacket', 'a coat', 'a blazer', 'a suit jacket', 'a blazer worn over a shirt', 'a denim jacket', 'a leather jacket', 'a puffer jacket', 'a trench coat', 'a bomber jacket', 'an open jacket worn over a shirt'],
  top: ['a t-shirt', 'a shirt', 'a blouse', 'a tank top', 'a sweater', 'a crop top', 'a button-up shirt', 'a hoodie', 'a long-sleeve top'],
}

const tokenizer = await AutoTokenizer.from_pretrained(model, { revision })
const textModel = await CLIPTextModelWithProjection.from_pretrained(model, { revision, dtype: 'fp32' })

const prompts = Object.entries(PROMPTS).flatMap(([answer, things]) => things.map((thing) => ({ answer, text: `a photo of ${thing}, a piece of clothing` })))
const inputs = tokenizer(prompts.map((p) => p.text), { padding: true, truncation: true })
const { text_embeds } = await textModel(inputs)
const [count, size] = text_embeds.dims
const data = text_embeds.data

const descriptions = prompts.map((prompt, i) => {
  const vector = Array.from(data.slice(i * size, (i + 1) * size))
  const length = Math.hypot(...vector)
  return { answer: prompt.answer, text: prompt.text, vector: vector.map((v) => Number((v / length).toFixed(5))) }
})

await writeFile(join(root, 'src/vision/top-or-jacket.json'), `${JSON.stringify({ model, revision, descriptions })}\n`)
console.log(`Wrote ${count} descriptions of ${size} numbers each.`)
