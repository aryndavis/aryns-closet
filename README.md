# Aryn’s Closet ♡

Live at **[closet.arynlynn.com](https://closet.arynlynn.com)**.

A Bratz-meets-scrapbook digital closet: an open scrapbook on a desk, with glossy pink icons, tape, polaroids, and stickers. Upload outfit photos and they become a lookbook. Each fully visible piece of clothing is automatically cut out into a sticker and cataloged in your closet. The outfit roulette shuffles those pieces into new looks.

- **Lookbook:** outfit photos as taped-in polaroids, grouped into monthly scrapbook spreads with ransom-note headings.
- **Clothing scanner:** finds tops, bottoms, dresses, shoes and accessories in a photo, cuts each one out as a transparent sticker, and names its color. The color comes from just inside each piece's outline, which keeps the background out of it.
  - Anything cut off at the photo's edge or mostly hidden gets a dismissible error popup instead of being cataloged. The full photo still goes in the lookbook.
  - Runs entirely in your browser (see below).
- **Review before saving:** fix categories (the scanner sometimes mixes up jackets and tops), rename pieces, skip any, or say "this is already in my closet" to tag an existing item instead of duplicating it.
- **Closet:** every piece as a sticker, filtered by category, with how many times you've worn it.
- **Patterned pieces:** the scanner flags a piece as patterned when its cutout has two clearly different colors that meet all over it (stripes, a print, or color blocking), and the item page names them, like "Patterned: black and silver." Mark a piece patterned or solid by hand, or check an older piece's cutout from the item page. In outfit roulette, a patterned piece goes with neutrals or its own colors, and **Pattern match** is one of the color theories.
- **Fix a piece's color:** if the scanner reads a color wrong, pick the right one (and its name) on the item page. Outfit roulette uses the fixed color.
- **Colors page:** signed in, **Fix colors and pattern colors** on the Closet page opens every piece at once, filtered by category, to change its color and name, mark it patterned or solid, and pick up to 3 pattern colors (the most the database keeps). Tapping a piece's photo picks the color right off it, and the eyedropper on each swatch says which color the next tap fills. Typing a color's name ("butter yellow", "dusty rose", "light sage") offers that color to start from, and a typed name stays put while the color is fine-tuned. Each piece has its own **Save**, and nothing changes until it's pressed. Only the owner sees it.
- **Fix a bad cutout:** if the scanner makes a mess of a piece (dark clothes on a dark background are the usual culprit), swap its sticker for a color swatch from the item page.
- **Engineering notes:** links to the notes about how the closet works, which live on [arynlynn.com](https://arynlynn.com/engineering-notes). To add one, put it in `src/lib/engineeringNotes.ts` and add a photo named after it to `public/engineering-notes/`.
- **Changelog:** the big changes to the closet, newest first. New entries go in `src/lib/changelog.ts`.
- **Outfit roulette:** a random top + bottom (or dress) + shoes, optionally with a jacket and an accessory. Lock pieces you like and shuffle the rest. In **Color theory** mode, each shuffle picks a palette (tonal, analogous, complementary, split complementary, triadic, square, neutrals + a pop, or a clash on purpose), steered by the pieces you keep, and names it on the page. Pick one from the **Color theory** menu to make every shuffle follow it exactly, or leave it on **Any**. Patterned pieces sit out the color wheel palettes and get their own, **Pattern match**. If nothing in the closet fits the one you picked, the cards clear and a note says so, with ideas for what to try next. **Surprise me** is pure chance.

Built with React, TypeScript and Vite. Uses [Supabase](https://supabase.com) for login, data and private photo storage, and [Transformers.js](https://github.com/huggingface/transformers.js) for on-device clothing segmentation.

## Screenshots

Taken in demo mode from the production build at 1280×800, using a free [Unsplash sample photo](https://images.unsplash.com/photo-1643310325061-2beef64926a5). Update them whenever a page's look changes (they live in `docs/screenshots/`).

| Lookbook | Closet |
| --- | --- |
| ![Lookbook with an outfit polaroid](docs/screenshots/lookbook.jpg) | ![Closet board of clothing stickers](docs/screenshots/closet.jpg) |
| **Add an outfit** | **Review what the scanner found** |
| ![Add an outfit page](docs/screenshots/add-outfit.jpg) | ![Scanner results to review before saving, with "Worn on" filled in from the photo](docs/screenshots/add-outfit-review.jpg) |
| **Outfit page** | **Item page (with the color-swatch fix)** |
| ![An outfit and its pieces](docs/screenshots/outfit.jpg) | ![A single clothing item](docs/screenshots/item.jpg) |
| **Shuffle (outfit roulette)** | **Changelog** |
| ![Outfit roulette with the Color theory menu set to Any](docs/screenshots/shuffle.jpg) | ![The changelog, newest first, on notebook pages](docs/screenshots/changelog.jpg) |
| **Engineering notes** | |
| ![Cards linking to the engineering notes, each with a photo from the note](docs/screenshots/engineering-notes.jpg) | |

## Run it

Requires Node.js LTS and npm.

```sh
npm install
npm run dev       # http://localhost:5174
npm run build     # type-check and build to dist/
npm run preview   # serve the production build
npm run lint      # ESLint (TypeScript + React hooks rules)
npm test          # unit tests (Vitest)
```

Every pull request runs lint, type-check, tests and a build in GitHub Actions (`.github/workflows/ci.yml`).

**What the tests cover** (`npm test`):
- **Scanner rules** (`src/vision/masks.test.ts`): what counts as fully visible versus cut off or too small, including the exact edge boundary, noise, shoes when the feet aren't in frame, and shrinking each piece's outline before reading its color.
- **Pattern detection** (`src/vision/pattern.test.ts`): stripes and color blocking read as patterned, while a solid color, a shadow, folds, a small lining patch, skin at a neckline, and pieces too small to tell read as solid.
- **Page ↔ scanner worker** (`src/vision/scanner.test.ts`): results, progress, worker errors and crashes, unreadable photos, and cancelling at every stage, using a fake worker.
- **Storage contract** (`src/lib/store.contract.test.ts`): the demo store and the Supabase store pass the same suite (save, load, photo links, edit, delete, missing records, hand-fixed colors, and patterns). The Supabase store runs against an in-memory fake client (`src/test/fakeSupabase.ts`), including rollback when a save fails partway, and loading closets bigger than one page (the fake enforces Supabase's row limit and, like Postgres, returns tied rows in no set order).
- **Photo dates** (`src/lib/photoDate.ts`): reading the date taken from JPEG, PNG and WebP metadata in both byte orders, falling back sensibly, and ignoring future, blank or impossible dates and broken files without errors.
- **Outfit shuffle, colors and dates.**
- **Color theory** (`src/lib/colorMatch.test.ts`): neutrals (including cream, camel and denim), where each palette sits on the color wheel, kept pieces steering the palette, every palette coming up, and Surprise me staying random. A chosen theory is followed exactly (including hues that wrap around red, single pieces, and pieces with no color), and when nothing fits a theory, the cards clear (except kept pieces). Patterned pieces (`src/lib/patternMatch.test.ts`) go with neutrals or their own colors, one per look, and stay out of the wheel palettes.
- **Colors page** (`src/lib/colorBoard.test.ts`): only what changed is saved, an untouched color is left alone, marking a piece solid clears its pattern colors, and a fourth pattern color or one that isn't a color is refused. A new color renames a piece with the suggested name until Aryn types her own.
- **Picking colors** (`src/lib/colorWords.test.ts`, `src/lib/photoColor.test.ts`): typed names, other spellings, and words like "dusty" or "light" turn into colors, and every name the scanner gives comes back as itself. A tap on a photo lands on the right pixel of a picture fitted into its box, reads one stripe at a stripe's edge instead of blending two, and gives up on the see-through background.
- **Closet state** (`src/state/closetData.test.ts`): loading and clearing, saving an outfit with its new pieces, edits and deletes (deleting also drops the tags), and renewed photo links merging with ones made since.

The first `dev` or `build` runs `scripts/fetch-model.mjs`. It downloads the clothing model (about 15 MB) from Hugging Face at a pinned revision, checks each file's SHA-256, and copies the ONNX Runtime WebAssembly files into `public/`. Both folders are gitignored.

Without Supabase settings, the app runs in **demo mode**: photos are saved only in that browser (IndexedDB).

## How the code is laid out

- `src/pages/`: one file per screen. Pages put components together and hold that screen's form state.
- `src/components/`: one component per file. `scrapbook/` is the look (paper, polaroids, stickers, ransom letters, icons, and the craft desk around the page), and `add-outfit/` holds the steps of adding an outfit.
- `src/hooks/`: logic a page uses, kept out of its markup. `useOutfitScan` takes a photo through preparing, scanning and reviewing.
- `src/state/`: `ClosetContext` is the one place pages get the closet from and change it. Sign-in tracking (`useAuthSession`) and how each change updates the closet (`closetData`, a reducer) are separate files.
- `src/lib/`: plain functions and the two stores (Supabase and demo), with no React.
- `src/vision/`: the clothing scanner, which runs in a web worker.

## Supabase setup (one time)

1. Create a new Supabase project.
2. **SQL Editor → New query:** paste in [`supabase/schema.sql`](supabase/schema.sql) and run it. This creates the `outfits`, `items` and `outfit_items` tables and a **private** `closet` storage bucket, with Row Level Security so each user can only reach their own rows and photos (stored under `<user id>/…`).
3. **Authentication → Users → Add user:** create your account, with **Auto Confirm User** checked.
4. **Authentication → Sign In / Providers:** turn **off** “Allow new users to sign up”.
   - **Already set up?** Run `schema.sql` again after updating, before the new code goes live. It's safe to re-run, and it adds any new columns (like the pattern columns).
5. **SQL Editor → New query:** paste in [`supabase/public-view.sql`](supabase/public-view.sql) and run it, after creating your account. This makes the closet **public and read-only**:
   - Anyone can browse your lookbook, closet and shuffle, photos included.
   - Photos are served through short-lived signed links, and the bucket stays private.
   - Only you, signed in, can add, edit or delete.
   - It sets your account (the project's only user) as the owner.
   - Until this is run, the app asks visitors to sign in before showing anything, as before.
6. Copy `.env.example` to `.env.local` and fill in the **Project URL** and **publishable key**.
7. **GitHub → Settings → Secrets and variables → Actions:** add the same two values as `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY`. Free Supabase projects pause after a week without activity, so [a scheduled workflow](.github/workflows/supabase-keepalive.yml) reads one row of public data twice a week to keep the project awake.

**Signing in:** visitors can look around. You sign in with **sign in ♡** in the header. **+ Add an outfit**, editing and deleting appear once you're signed in.

Never put the secret / `service_role` key in this app or repo.

## How the clothing scanner works

- **Model:** [`sayeed99/segformer-b3-fashion`](https://huggingface.co/sayeed99/segformer-b3-fashion), a SegFormer-B3 fine-tuned on Fashionpedia-based data, which labels jackets, coats, cardigans, shirts, tees and sweaters separately. It runs in a Web Worker with ONNX Runtime Web (WebAssembly, CPU), served by this site.
  - **Conversion:** exported to ONNX with Hugging Face Optimum, then its MatMul weights were quantized to 8 bits with ONNX Runtime (190 MB → 91 MB). The files are published as the [`fashion-model-1` release](https://github.com/aryndavis/aryns-closet/releases/tag/fashion-model-1), and `scripts/fetch-model.mjs` downloads them and checks their SHA-256 (in [`src/vision/model.json`](src/vision/model.json)).
  - **Size and speed:** a 91 MB download the first time you add an outfit, then cached. A scan takes about 7–10 seconds.
- **Privacy:** photos are never sent anywhere for analysis.
- **How it works:**
  - The model labels every pixel (shirt, t-shirt, sweater, jacket, coat, cardigan, pants, skirt, dress, shoes, hat, bag, scarf, belt…).
  - Labels are grouped into closet categories: shirts, tees and sweaters are a top; jackets, coats, cardigans and vests are a jacket. So a jacket worn over a shirt comes out as two pieces.
  - Parts the model labels on their own (sleeves, lapels, collars, pockets…) are joined to the piece they touch most. Sleeves, lapels and hoods go to the jacket when there is one ([`src/vision/masks.ts`](src/vision/masks.ts)).
  - Stray specks are removed, and each piece is checked: anything that touches the photo's edge is "cut off", and anything below a minimum size is "too small or mostly hidden".
  - Shoes are ignored when the legs run off the bottom of the photo, since the model sometimes mistakes bags or cameras for shoes. Glasses are ignored, since everyday glasses aren't closet pieces.
- **Color:** the main color comes from the item's pixels, ignoring shadows, and is matched to a friendly name.
- **Pattern:** the cutout's colors are grouped (k-means in Lab color). A piece counts as patterned when two of the groups each cover at least 12% of it, are clearly different (different hues, vivid against muted, a color against a neutral, or light against dark), and touch each other all over the piece, not along one line. That last check is what keeps shadows, folds, and a dark collar lining from counting. Skin showing at a neckline is left out. It doesn't name the kind of pattern (striped, plaid, floral), since on real photos it guessed the kind right only about half the time. Thresholds live in [`src/vision/pattern.ts`](src/vision/pattern.ts).
- **Tuning:** thresholds live at the top of [`src/vision/masks.ts`](src/vision/masks.ts) and [`src/vision/worker.ts`](src/vision/worker.ts).
- **Limits:** a sweater vest may come out as a jacket, and two tops worn together count as one, so the review step lets you fix them. It works best on clear, full-length photos.
- **License:** the model is a derivative of NVIDIA's SegFormer ([`nvidia/mit-b3`](https://huggingface.co/nvidia/mit-b3)), so it's used and shared under the [NVIDIA Source Code License for SegFormer](third_party/SEGFORMER_LICENSE.txt), for non-commercial use only. A complete copy of that license sits next to the model files wherever this site serves them, and in the release. The model's own page lists its license as "other" without terms, and its training data comes from [Fashionpedia](https://fashionpedia.github.io/home/) (annotations CC BY 4.0). This project is personal and non-commercial.

## Deploy on Netlify

1. In Netlify, **Add new site → Import an existing project → GitHub** and pick this repo. `netlify.toml` already sets the build (`npm run build`, publish `dist`, Node 22) and the rule that lets links like `/closet` load directly.
2. **Environment variables** (Site configuration → Environment variables): add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`, the same values as `.env.local`. Without them the site builds in demo mode. Then **Deploys → Trigger deploy**, because the values are baked in at build time. Never add the `service_role` / secret key.
3. **Domain:** Site configuration → Domain management → **Add a domain** `closet.arynlynn.com`. The domain uses Netlify DNS, so Netlify adds the record itself. HTTPS is set up automatically.
4. **Supabase:** in Authentication → URL Configuration, set **Site URL** to `https://closet.arynlynn.com` so any emails Supabase sends link to the right place.

## Security

- **Row Level Security** on every table and on the storage bucket: only the signed-in owner can read, add or delete their outfits, items and photos. Signed-out visitors get nothing. The policies were tested against Postgres (20 checks).
- **Photos:** stored in a private bucket and shown through short-lived signed URLs. Photos are re-encoded before upload, which strips EXIF metadata such as GPS location, and are capped at 1600px. Before that, the app reads only the date the photo was taken (`src/lib/photoDate.ts`) to fill in "Worn on"; you can change it, and nothing else from the metadata is kept.
- **Content Security Policy:** the app may only load its own files and talk to your Supabase project.
  - `'wasm-unsafe-eval'` allows compiling the model's WebAssembly; JavaScript `eval` is still blocked.
  - The scanner's worker can only fetch the three known model files.
  - `npm run build` writes these headers to `dist/_headers` for hosts that read that file (Cloudflare Pages, Netlify).
- **Pinned downloads:** model files are pinned by revision and SHA-256. The ONNX Runtime files come from the locked npm package.

## Ideas for later

- A smarter vision option (for example a vision LLM) that tells jackets from tops and writes descriptions.
- Seasons and occasions for the outfit roulette, and saving favorite combos.
- An "I wore this today" button that logs an outfit without a new photo.
