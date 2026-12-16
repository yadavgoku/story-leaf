/** The 11 watercolour artworks supplied for the demo: the original files, unchanged, in public/art. */
export const ART = {
  panorama: {
    src: "/art/panorama.jpg",
    w: 2048,
    h: 512,
    alt: "Watercolour meadow with a cottage, a winding path and a castle on a distant hill",
  },
  hero: {
    src: "/art/hero.jpg",
    w: 1493,
    h: 640,
    alt: "A boy reads a glowing book beside a fox under a tree, with a castle on the cliffs behind",
  },
  booksCastle: {
    src: "/art/books-castle.jpg",
    w: 1344,
    h: 756,
    alt: "A castle rising out of an open book on a stack of books, watched by a fox and a mouse",
  },
  floatingCastle: {
    src: "/art/floating-castle.jpg",
    w: 1152,
    h: 864,
    alt: "A girl on a cliff edge looks at a castle on a floating island with waterfalls",
  },
  woodlandCottage: {
    src: "/art/woodland-cottage.jpg",
    w: 1493,
    h: 640,
    alt: "A stone cottage with a red roof and woodland animals along a cobbled path",
  },
  bookStack: {
    src: "/art/book-stack.jpg",
    w: 864,
    h: 1152,
    alt: "A stack of colourful books with an open book and paper planes floating above it",
  },
  autumnFox: {
    src: "/art/autumn-fox.jpg",
    w: 1152,
    h: 864,
    alt: "A smiling fox in a teal scarf in an autumn meadow",
  },
  whale: {
    src: "/art/whale.jpg",
    w: 1344,
    h: 756,
    alt: "A humpback whale swimming through sunlit water among jellyfish and coral",
  },
  astronaut: {
    src: "/art/astronaut.jpg",
    w: 864,
    h: 1152,
    alt: "A laughing child astronaut floating among planets and stars with a toy robot",
  },
  forestFriends: {
    src: "/art/forest-friends.jpg",
    w: 1152,
    h: 864,
    alt: "A boy greets a white rabbit and a yellow duckling among giant mushrooms",
  },
  foxReading: {
    src: "/art/fox-reading.jpg",
    w: 1344,
    h: 756,
    alt: "A boy reads a book to a fox in a forest lit by fireflies",
  },
} as const;

export type ArtKey = keyof typeof ART;
export interface ArtMeta {
  src: string;
  w: number;
  h: number;
  alt: string;
}
export const ART_LIST: ArtMeta[] = Object.values(ART);
export const ART_BY_SRC: Record<string, ArtMeta> = Object.fromEntries(ART_LIST.map((a) => [a.src, a]));
