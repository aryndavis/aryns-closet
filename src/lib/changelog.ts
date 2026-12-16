// The big changes to the closet, newest first, shown on the Changelog page. Add an entry for anything a visitor
// would notice; fixes behind the scenes don't need one.

export interface Change {
  /** ISO date (YYYY-MM-DD) it went live. */
  date: string
  title: string
  body: string
}

export const CHANGES: Change[] = [
  {
    date: '2026-12-16',
    title: 'Check older pieces for patterns',
    body: 'I can now check every piece from before the scanner looked for patterns in one go. Each result waits for me to approve or fix it, and then outfit roulette pairs that piece by its pattern.',
  },
  {
    date: '2026-12-16',
    title: 'A more flexible color wheel',
    body: 'Clothes almost never land on exact opposites, so outfit roulette now gives complementary, split complementary, triadic, and square looks more room: a piece can be up to 25° off instead of 20°.',
  },
  {
    date: '2026-12-16',
    title: 'Engineering notes',
    body: 'There’s a new tab with the notes I’ve written about how the closet works, like how the scanner tells a jacket from the shirt under it and how outfit roulette uses color theory. Each one opens on my personal website.',
  },
  {
    date: '2026-12-14',
    title: 'Patterned pieces',
    body: 'The scanner now notices when a piece is patterned, like stripes, a print, or color blocking, and the item page names its colors. I can mark a piece patterned or solid by hand, or check an older piece’s cutout. In outfit roulette, a patterned piece goes with neutrals or its own colors, and Pattern match is a new choice in the Color theory menu.',
  },
  {
    date: '2026-12-14',
    title: 'Fix a piece’s color',
    body: 'When the scanner reads a color wrong (dark reds and metallics are the usual suspects), I can pick the right one on the item page. Outfit roulette and its color theories use the fixed color from then on.',
  },
  {
    date: '2026-12-14',
    title: 'Pick the color theory for a shuffle',
    body: 'In Color theory mode, a new menu on the outfit roulette lets you pick which palette the next look follows, like complementary, tonal, or neutrals + a pop. Any is still the default and lets each shuffle choose. When nothing in the closet fits the one you picked yet, the cards clear and a note suggests another theory, instead of quietly showing something else.',
  },
  {
    date: '2026-12-11',
    title: 'Outfit roulette knows color theory',
    body: 'Each shuffle now builds the look around a palette from the color wheel: tonal, analogous, complementary, split complementary, triadic, square, neutrals with one pop of color, or a clash on purpose. The pieces I keep steer the palette, and the page names it, so a pink top with green cargos reads as a choice. Surprise me still picks at random.',
  },
  {
    date: '2026-12-03',
    title: 'Jackets and the tops under them',
    body: 'The scanner can now tell a jacket from the shirt under it, so a layered outfit comes out as two pieces, and jackets land in the Jackets section on their own.',
  },
  {
    date: '2026-11-04',
    title: 'Faster pages and cleaner cutouts',
    body: 'Pages load faster, especially for visitors, since the outfit scanner only downloads when I add an outfit. Cutouts with stray specks around the edges are cleaned up too.',
  },
  {
    date: '2026-10-22',
    title: 'Outfit dates fill themselves in',
    body: 'When I add an outfit photo, the Worn on date now comes from the day the photo was taken.',
  },
  {
    date: '2026-10-21',
    title: 'Desk supplies, now on phones',
    body: 'The scissors, lip gloss and other supplies around the scrapbook were redrawn as glossy illustrations, and they show up on phones now too.',
  },
  {
    date: '2026-10-20',
    title: 'Open to visitors',
    body: 'Anyone can browse the lookbook, the closet and Shuffle now, and only I can add or change things. The closet also got its own icon: a pink wardrobe.',
  },
  {
    date: '2026-10-19',
    title: 'A scrapbook on a desk',
    body: 'The closet got its own look: a pink scrapbook lying open on a wooden desk, with cutout letters and taped-in photos.',
  },
  {
    date: '2026-10-15',
    title: 'Aryn’s Closet opens',
    body: 'It started with three parts: a lookbook of outfit photos, a closet of every piece, and Shuffle for putting together a random outfit. When I add a photo, a scanner on my phone finds each piece and cuts it out.',
  },
]

/** "Dec 2, 2026" (read as a calendar date, so it never shifts a day in another time zone). */
export const changeDate = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
