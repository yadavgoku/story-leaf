import { ART } from "./art";
import type {
  ActivityWeek,
  AdminEvent,
  AdminUser,
  Application,
  Author,
  EmailPrefs,
  Favourites,
  Illustrator,
  Invitation,
  Notification,
  Project,
  Role,
  Taxonomy,
  Thread,
} from "./types";
import { at, minsAgo } from "./utils";

/* Sample data for the demo. Every date is relative to today so the demo never looks stale. */

export const ADMIN: AdminUser = {
  id: "admin",
  role: "admin",
  name: "Alex Morgan",
  email: "alex@example.com",
  avatar: { initials: "AM", color: "#e4e7ec" },
};

/** Which sample account each demo role signs in as */
export const DEMO_USERS = { author: "a1", illustrator: "i1", admin: "admin" } as const;

export const DEFAULT_TAXONOMY: Taxonomy = {
  styles: ["Watercolor", "Cartoon", "Digital painting", "Pencil & ink", "Gouache", "Collage", "Whimsical", "Vintage"],
  genres: [
    "Fantasy",
    "Adventure",
    "Animals & nature",
    "Friendship",
    "Bedtime",
    "Science & space",
    "Fairy tale",
    "Humour",
    "Educational",
  ],
  ageGroups: ["Ages 0–3", "Ages 3–5", "Ages 4–7", "Ages 6–9", "Ages 8–12"],
};

/** Budget filter for projects (whole-project budget, USD) */
export const BUDGET_RANGES = [
  { id: "lt1k", label: "Under $1k", min: 0, max: 999 },
  { id: "1-2k", label: "$1k – $2k", min: 1000, max: 2000 },
  { id: "2-3k", label: "$2k – $3k", min: 2000, max: 3000 },
  { id: "3k+", label: "$3k and up", min: 3000, max: 1_000_000 },
];

/** Deadline filter for projects (days from today) */
export const DEADLINE_RANGES = [
  { id: "30", label: "Within 30 days", days: 30 },
  { id: "60", label: "Within 2 months", days: 60 },
  { id: "90", label: "Within 3 months", days: 90 },
];

export const DEFAULT_EMAIL_PREFS: EmailPrefs = {
  applications: true,
  invitations: true,
  messages: true,
  frequency: "instant",
};

export const ROLE_LABEL: Record<Role, string> = {
  visitor: "Visitor",
  author: "Author",
  illustrator: "Illustrator",
  admin: "Admin",
};

const pf = (owner: string, items: [string, string][]) =>
  items.map(([src, title], n) => ({ id: `pf-${owner}-${n + 1}`, src, title }));

export function createSeed() {
  /* ---------------- illustrators ---------------- */
  const illustrators: Illustrator[] = [
    {
      id: "i1",
      role: "illustrator",
      name: "Maya Patel",
      displayName: "Maya Illustrations",
      email: "maya@example.com",
      tagline: "Children's Book Illustrator",
      location: "Lisbon, Portugal",
      bio: "I paint soft, light-filled watercolour worlds for picture books: woodland animals, cosy cottages and castles in the clouds. I work traditionally on cold-pressed paper and finish digitally, so every spread arrives print-ready. I like working closely with authors, from the first rough sketches to the final cover.",
      avatar: { src: ART.autumnFox.src, fx: 0.49, fy: 0.3, zoom: 2.3 },
      cover: ART.panorama.src,
      styles: ["Watercolor", "Cartoon"],
      genres: ["Fantasy", "Adventure", "Animals & nature", "Friendship"],
      ageGroups: ["Ages 3–5", "Ages 4–7", "Ages 6–9"],
      rateMin: 35,
      rateMax: 60,
      availability: "available",
      portfolio: pf("i1", [
        [ART.floatingCastle.src, "Castle above the clouds"],
        [ART.autumnFox.src, "Rusty in autumn"],
        [ART.woodlandCottage.src, "Breakfast at Hedgehog Lane"],
        [ART.forestFriends.src, "Woodland welcome"],
        [ART.foxReading.src, "Stories by firefly light"],
        [ART.hero.src, "Reading on the hill"],
        [ART.panorama.src, "Morning in the valley"],
      ]),
      status: "approved",
      joinedAt: at(-410),
    },
    {
      id: "i2",
      role: "illustrator",
      name: "Leo Martins",
      displayName: "Leo Draws Space",
      email: "leo@example.com",
      tagline: "Picture books & early readers",
      location: "São Paulo, Brazil",
      bio: "Bright, playful digital paintings for picture books and early readers. Space, robots and big adventures are my favourite things to draw. I deliver layered files and can keep a style consistent across a series.",
      avatar: { src: ART.astronaut.src, fx: 0.485, fy: 0.31, zoom: 2.1 },
      cover: ART.astronaut.src,
      coverPosition: "50% 30%",
      styles: ["Digital painting", "Cartoon"],
      genres: ["Science & space", "Adventure", "Humour"],
      ageGroups: ["Ages 4–7", "Ages 6–9", "Ages 8–12"],
      rateMin: 45,
      rateMax: 80,
      availability: "from",
      availableFrom: at(30),
      portfolio: pf("i2", [
        [ART.astronaut.src, "Little astronaut"],
        [ART.whale.src, "Into the deep"],
        [ART.booksCastle.src, "The library above the clouds"],
        [ART.bookStack.src, "Paper planes"],
      ]),
      status: "approved",
      joinedAt: at(-300),
    },
    {
      id: "i3",
      role: "illustrator",
      name: "Sofia Lind",
      displayName: "Sofia Lind Studio",
      email: "sofia@example.com",
      tagline: "Watercolour illustrator",
      location: "Bergen, Norway",
      bio: "Quiet, luminous watercolours inspired by the Norwegian coast. I specialise in animals and nature, from humpback whales to hedgehogs, and I love books that are read aloud at bedtime.",
      avatar: { src: ART.whale.src, fx: 0.66, fy: 0.5, zoom: 2 },
      cover: ART.whale.src,
      coverPosition: "50% 45%",
      styles: ["Watercolor", "Vintage"],
      genres: ["Animals & nature", "Bedtime"],
      ageGroups: ["Ages 0–3", "Ages 3–5", "Ages 4–7"],
      rateMin: 30,
      rateMax: 50,
      availability: "available",
      portfolio: pf("i3", [
        [ART.whale.src, "Humpback lullaby"],
        [ART.woodlandCottage.src, "Cottage in spring"],
        [ART.panorama.src, "Valley walk"],
        [ART.autumnFox.src, "Autumn fox"],
      ]),
      status: "approved",
      joinedAt: at(-220),
    },
    {
      id: "i4",
      role: "illustrator",
      name: "Aarav Shah",
      displayName: "Aarav Shah",
      email: "aarav@example.com",
      tagline: "Pencil & ink illustrator",
      location: "Pune, India",
      bio: "Pencil and ink drawings with gentle watercolour washes. I focus on expressive characters and warm friendships, and I'm happy to sketch a test spread before we start.",
      avatar: { src: ART.forestFriends.src, fx: 0.625, fy: 0.25, zoom: 2.6 },
      cover: ART.forestFriends.src,
      coverPosition: "50% 40%",
      styles: ["Pencil & ink", "Watercolor"],
      genres: ["Friendship", "Bedtime", "Animals & nature"],
      ageGroups: ["Ages 3–5", "Ages 4–7"],
      rateMin: 25,
      rateMax: 40,
      availability: "available",
      portfolio: pf("i4", [
        [ART.forestFriends.src, "New friends"],
        [ART.foxReading.src, "Evening story"],
        [ART.bookStack.src, "Bedtime stack"],
        [ART.hero.src, "Under the old tree"],
      ]),
      status: "approved",
      joinedAt: at(-150),
    },
    {
      id: "i5",
      role: "illustrator",
      name: "Clara Okafor",
      displayName: "Clara Okafor Art",
      email: "clara@example.com",
      tagline: "Gouache & mixed media",
      location: "Lagos, Nigeria",
      bio: "Gouache and mixed media for fairy tales and fantasy: rich colour, decorative borders and castles with a great many windows.",
      avatar: { src: ART.floatingCastle.src, fx: 0.72, fy: 0.22, zoom: 2.2 },
      cover: ART.floatingCastle.src,
      coverPosition: "50% 35%",
      styles: ["Gouache", "Whimsical"],
      genres: ["Fairy tale", "Fantasy"],
      ageGroups: ["Ages 4–7", "Ages 6–9", "Ages 8–12"],
      rateMin: 50,
      rateMax: 90,
      availability: "booked",
      availableFrom: at(90),
      portfolio: pf("i5", [
        [ART.floatingCastle.src, "The floating kingdom"],
        [ART.booksCastle.src, "Once upon a page"],
        [ART.hero.src, "The reader and the fox"],
        [ART.panorama.src, "Castle valley"],
      ]),
      status: "approved",
      joinedAt: at(-500),
    },
    {
      id: "i6",
      role: "illustrator",
      name: "Tomás Rivera",
      displayName: "Tomás Rivera",
      email: "tomas@example.com",
      tagline: "Cartoon & character design",
      location: "Mexico City, Mexico",
      bio: "Cartoon characters with lots of personality, drawn digitally in a warm, textured style. A good fit for funny stories, series characters and early readers.",
      avatar: { src: ART.foxReading.src, fx: 0.595, fy: 0.36, zoom: 2.5 },
      cover: ART.foxReading.src,
      coverPosition: "50% 45%",
      styles: ["Cartoon", "Digital painting"],
      genres: ["Humour", "Adventure", "Friendship"],
      ageGroups: ["Ages 4–7", "Ages 6–9"],
      rateMin: 20,
      rateMax: 35,
      availability: "available",
      portfolio: pf("i6", [
        [ART.foxReading.src, "Fox & Finn"],
        [ART.autumnFox.src, "Scarf season"],
        [ART.astronaut.src, "Moon walk"],
        [ART.forestFriends.src, "Mushroom forest"],
      ]),
      status: "approved",
      joinedAt: at(-90),
    },
    {
      id: "i7",
      role: "illustrator",
      name: "Hana Kim",
      displayName: "Hana Kim Illustration",
      email: "hana@example.com",
      tagline: "Watercolour & collage",
      location: "Seoul, South Korea",
      bio: "Watercolour and collage illustrations with a dreamy, storybook feel, especially for bedtime stories and modern fairy tales.",
      avatar: { src: ART.hero.src, fx: 0.797, fy: 0.39, zoom: 2.6 },
      cover: ART.hero.src,
      coverPosition: "70% 50%",
      styles: ["Watercolor", "Collage"],
      genres: ["Bedtime", "Fairy tale", "Fantasy"],
      ageGroups: ["Ages 0–3", "Ages 3–5", "Ages 4–7"],
      rateMin: 40,
      rateMax: 70,
      availability: "from",
      availableFrom: at(45),
      portfolio: pf("i7", [
        [ART.hero.src, "The glowing book"],
        [ART.bookStack.src, "Story stack"],
        [ART.panorama.src, "Long meadow"],
        [ART.whale.src, "Ocean dream"],
      ]),
      status: "approved",
      joinedAt: at(-60),
    },
    {
      id: "i8",
      role: "illustrator",
      name: "Noah Bennett",
      displayName: "Noah Bennett",
      email: "noah@example.com",
      tagline: "Children's illustrator",
      location: "Toronto, Canada",
      bio: "Pencil drawings with vintage colour, inspired by classic countryside picture books.",
      avatar: { initials: "NB", color: "#dde6fb" },
      cover: ART.woodlandCottage.src,
      styles: ["Pencil & ink", "Vintage"],
      genres: ["Animals & nature"],
      ageGroups: ["Ages 3–5", "Ages 4–7"],
      rateMin: 30,
      rateMax: 45,
      availability: "available",
      portfolio: pf("i8", [
        [ART.woodlandCottage.src, "Lane cottage"],
        [ART.whale.src, "Big blue"],
      ]),
      status: "pending",
      joinedAt: minsAgo(35),
    },
  ];

  /* ---------------- authors ---------------- */
  const authors: Author[] = [
    {
      id: "a1",
      role: "author",
      name: "Emma Clarke",
      email: "emma@example.com",
      location: "London, UK",
      bio: "Former primary-school teacher writing gentle picture books about nature, courage and friendship. Three stories in the drawer, looking for the right illustrators.",
      avatar: { initials: "EC", color: "#fde3d0" },
      genres: ["Fantasy", "Animals & nature", "Science & space"],
      status: "approved",
      joinedAt: at(-120),
    },
    {
      id: "a2",
      role: "author",
      name: "Priya Raman",
      email: "priya@example.com",
      location: "Singapore",
      bio: "Writer and mum of two. I write imaginative stories that encourage children to dream big.",
      avatar: { initials: "PR", color: "#ebe1fa" },
      genres: ["Fantasy", "Animals & nature"],
      status: "approved",
      joinedAt: at(-200),
    },
    {
      id: "a3",
      role: "author",
      name: "James Whitfield",
      email: "james@example.com",
      location: "Edinburgh, UK",
      bio: "Children's author writing cosy countryside stories and illustrated chapter books.",
      avatar: { initials: "JW", color: "#dde6fb" },
      genres: ["Animals & nature", "Fantasy"],
      status: "approved",
      joinedAt: at(-260),
    },
    {
      id: "a4",
      role: "author",
      name: "Lucas Moreau",
      email: "lucas@example.com",
      location: "Lyon, France",
      bio: "I write bilingual English and French picture books about friendship and the outdoors.",
      avatar: { initials: "LM", color: "#d6f0df" },
      genres: ["Friendship"],
      status: "approved",
      joinedAt: at(-80),
    },
    {
      id: "a5",
      role: "author",
      name: "Grace Ito",
      email: "grace@example.com",
      location: "Melbourne, Australia",
      bio: "Debut author. My first book is about a girl who sails into her own story.",
      avatar: { initials: "GI", color: "#fbdfe9" },
      genres: ["Adventure"],
      status: "pending",
      joinedAt: at(-1, 9, 15),
    },
  ];

  /* ---------------- projects ---------------- */
  const projects: Project[] = [
    {
      id: "p1",
      title: "The Magical Forest",
      concept:
        "Oliver follows a trail of glowing mushrooms into the woods behind his grandmother's house and meets a shy rabbit and a duckling who have lost their way home. A gentle 32-page picture book about courage and helping friends. I'm looking for soft watercolour spreads with warm morning light: dappled sunshine, mossy greens and friendly animal faces.",
      authorId: "a1",
      ageGroup: "Ages 4–7",
      style: "Watercolor",
      genre: "Fantasy",
      budgetMin: 1000,
      budgetMax: 2000,
      deadline: at(14),
      pages: 32,
      cover: ART.forestFriends.src,
      status: "approved",
      createdAt: at(-6),
      saves: 24,
    },
    {
      id: "p2",
      title: "Little Astronaut's Dream",
      concept:
        "Every night Theo floats out of his bedroom window in a cardboard space suit and visits a different planet with his toy robot, Bolt. A bedtime adventure that sneaks in real facts about the solar system. Bright, playful illustrations with lots of stars, smiling planets and room for short text on every spread.",
      authorId: "a1",
      ageGroup: "Ages 6–9",
      style: "Digital painting",
      genre: "Science & space",
      budgetMin: 2000,
      budgetMax: 3000,
      deadline: at(30),
      pages: 40,
      cover: ART.astronaut.src,
      coverPosition: "50% 35%",
      status: "approved",
      createdAt: at(-9),
      saves: 18,
    },
    {
      id: "p3",
      title: "Ocean Friends",
      concept:
        "A young humpback whale swims from the coral reef to the open sea, greeting jellyfish, turtles and a school of curious fish along the way. A rhyming read-aloud for toddlers about kindness and making new friends. Calm, luminous underwater scenes with light streaming down through the water.",
      authorId: "a1",
      ageGroup: "Ages 3–5",
      style: "Watercolor",
      genre: "Animals & nature",
      budgetMin: 1500,
      budgetMax: 2500,
      deadline: at(56),
      pages: 24,
      cover: ART.whale.src,
      status: "approved",
      createdAt: at(-7),
      saves: 31,
    },
    {
      id: "p4",
      title: "Dream Big Book",
      concept:
        "Ava finds a castle floating above the clouds that only appears to children who refuse to stop dreaming. A story about imagination and believing in big ideas, with sweeping landscape spreads, waterfalls and pastel skies.",
      authorId: "a2",
      ageGroup: "Ages 6–9",
      style: "Watercolor",
      genre: "Fantasy",
      budgetMin: 2500,
      budgetMax: 4000,
      deadline: at(45),
      pages: 36,
      cover: ART.floatingCastle.src,
      status: "approved",
      createdAt: at(-12),
      saves: 42,
    },
    {
      id: "p5",
      title: "Hedgehog Lane",
      concept:
        "Mrs Bramble's cottage sits at the end of a winding lane where a fox, a squirrel, two rabbits and a very sleepy hedgehog all come for breakfast. A cosy countryside story told through the four seasons. Detailed ink line with soft colour washes.",
      authorId: "a3",
      ageGroup: "Ages 3–5",
      style: "Pencil & ink",
      genre: "Animals & nature",
      budgetMin: 1000,
      budgetMax: 1800,
      deadline: at(60),
      pages: 28,
      cover: ART.woodlandCottage.src,
      status: "approved",
      createdAt: at(-4),
      saves: 15,
    },
    {
      id: "p6",
      title: "Finn and the Firefly Fox",
      concept:
        "Finn reads aloud under the old oak every evening, until one night a fox sits down to listen. All summer they trade stories by firefly light. Rich, warm forest palettes and expressive animal acting.",
      authorId: "a4",
      ageGroup: "Ages 4–7",
      style: "Gouache",
      genre: "Friendship",
      budgetMin: 1200,
      budgetMax: 2000,
      deadline: at(38),
      pages: 32,
      cover: ART.foxReading.src,
      status: "approved",
      createdAt: at(-15),
      saves: 27,
    },
    {
      id: "p7",
      title: "Rusty's Autumn Scarf",
      concept:
        "Rusty the fox knits a scarf for every friend before winter, but forgets to keep one for himself. A sweet seasonal story about generosity, full of autumn colour, falling leaves and texture.",
      authorId: "a2",
      ageGroup: "Ages 3–5",
      style: "Watercolor",
      genre: "Animals & nature",
      budgetMin: 800,
      budgetMax: 1500,
      deadline: at(70),
      pages: 24,
      cover: ART.autumnFox.src,
      status: "approved",
      createdAt: at(-3),
      saves: 12,
    },
    {
      id: "p8",
      title: "The Library Above the Clouds",
      concept:
        "When twelve-year-old Mira opens the oldest book in her school library, a castle rises out of its pages. An illustrated chapter book: a full-colour cover, 12 interior spot illustrations and decorated chapter headings.",
      authorId: "a3",
      ageGroup: "Ages 8–12",
      style: "Digital painting",
      genre: "Fantasy",
      budgetMin: 3000,
      budgetMax: 5000,
      deadline: at(90),
      pages: 14,
      cover: ART.booksCastle.src,
      coverPosition: "78% 50%",
      status: "approved",
      createdAt: at(-2),
      saves: 36,
    },
    {
      id: "p9",
      title: "Pip and the Paper Boats",
      concept:
        "Pip folds a paper boat from a page of her favourite book and sails it down the stream, straight into the story itself. Looking for an illustrator comfortable with mixed media and collage textures.",
      authorId: "a5",
      ageGroup: "Ages 4–7",
      style: "Collage",
      genre: "Adventure",
      budgetMin: 1500,
      budgetMax: 2500,
      deadline: at(75),
      pages: 32,
      cover: ART.bookStack.src,
      coverPosition: "50% 30%",
      status: "pending",
      createdAt: minsAgo(190),
      saves: 0,
    },
    {
      id: "p10",
      title: "A Year in Grandma's Garden",
      concept:
        "Twelve months, twelve spreads: a girl and her grandmother plant, water, wait and harvest. A quiet seasonal book with a simple counting thread. Looking for detailed, airy landscapes.",
      authorId: "a1",
      ageGroup: "Ages 4–7",
      style: "Watercolor",
      genre: "Educational",
      budgetMin: 1200,
      budgetMax: 2200,
      deadline: at(80),
      pages: 28,
      cover: ART.panorama.src,
      coverPosition: "75% 50%",
      status: "pending",
      createdAt: at(-1, 16, 20),
      saves: 0,
    },
    {
      id: "p11",
      title: "Moonlight Meadow",
      concept: "A lullaby about the animals of the meadow going to sleep. (Brief to be completed.)",
      authorId: "a4",
      ageGroup: "Ages 0–3",
      style: "Watercolor",
      genre: "Bedtime",
      budgetMin: 500,
      budgetMax: 900,
      deadline: at(50),
      pages: 16,
      cover: ART.panorama.src,
      coverPosition: "20% 50%",
      status: "hidden",
      createdAt: at(-5),
      saves: 3,
    },
  ];

  const authorOf = (projectId: string) => projects.find((p) => p.id === projectId)!.authorId;

  /* ---------------- applications ---------------- */
  const applications: Application[] = [
    {
      id: "ap1",
      projectId: "p1",
      illustratorId: "i4",
      message:
        "Hello Emma, The Magical Forest sounds lovely. I'd draw it in pencil and ink with light watercolour washes, keeping Oliver's expressions front and centre. I can share a test spread within a week.",
      quote: 1400,
      samples: [ART.forestFriends.src],
      status: "shortlisted",
      createdAt: at(-3, 11, 5),
    },
    {
      id: "ap2",
      projectId: "p1",
      illustratorId: "i6",
      message:
        "Hi! Glowing mushrooms and a lost duckling: I'm in. I'd give the animals big, readable expressions so early readers can follow the story through the pictures.",
      quote: 1200,
      samples: [ART.foxReading.src, ART.autumnFox.src],
      status: "new",
      createdAt: minsAgo(300),
    },
    {
      id: "ap3",
      projectId: "p3",
      illustratorId: "i3",
      message:
        "Hi Emma, ocean scenes are my favourite thing to paint. I'd keep the palette calm and luminous so it works as a bedtime read, with light coming down through the water on every spread.",
      quote: 2200,
      samples: [ART.whale.src],
      status: "new",
      createdAt: at(-2, 9, 40),
    },
    {
      id: "ap4",
      projectId: "p2",
      illustratorId: "i7",
      message:
        "Theo and Bolt sound adorable. I'd mix watercolour textures with collage stars and planets for a dreamy bedtime feel.",
      quote: 2600,
      samples: [ART.hero.src, ART.bookStack.src],
      status: "new",
      createdAt: at(-2, 15, 10),
    },
    {
      id: "ap5",
      projectId: "p4",
      illustratorId: "i1",
      message:
        "Hi Priya! A castle that only dreamers can see: I painted something very close to this last spring (attached). I'd love to build Ava's world with you.",
      quote: 3400,
      samples: [ART.floatingCastle.src],
      status: "shortlisted",
      createdAt: at(-4, 14, 0),
    },
    {
      id: "ap6",
      projectId: "p6",
      illustratorId: "i1",
      message: "Hello Lucas, I'd paint Finn and the fox in warm evening watercolours with glowing fireflies.",
      quote: 1600,
      samples: [ART.foxReading.src],
      status: "declined",
      createdAt: at(-10, 10, 0),
    },
    {
      id: "ap7",
      projectId: "p8",
      illustratorId: "i2",
      message:
        "Hi James, a castle rising out of a book is a dream brief. I'd do the cover as a full painting and keep the spot illustrations light so they sit well with the text.",
      quote: 4200,
      samples: [ART.booksCastle.src],
      status: "new",
      createdAt: at(-1, 12, 30),
    },
    {
      id: "ap8",
      projectId: "p5",
      illustratorId: "i1",
      message:
        "Hello James, I'd love to paint Hedgehog Lane. Cottages and sleepy hedgehogs are exactly my kind of thing (attached).",
      quote: 1500,
      samples: [ART.woodlandCottage.src],
      status: "new",
      createdAt: at(-2, 17, 45),
    },
  ];

  /* ---------------- invitations ---------------- */
  const invitations: Invitation[] = [
    {
      id: "inv1",
      projectId: "p1",
      illustratorId: "i1",
      authorId: "a1",
      message: "Hi Maya! I love your portfolio. Are you available for this project?",
      status: "accepted",
      createdAt: at(-1, 10, 30),
    },
    {
      id: "inv2",
      projectId: "p3",
      illustratorId: "i1",
      authorId: "a1",
      message: "Hi Maya, your watercolours would be perfect for an underwater story. Would you consider it?",
      status: "pending",
      createdAt: minsAgo(120),
    },
    {
      id: "inv3",
      projectId: "p2",
      illustratorId: "i2",
      authorId: "a1",
      message: "Hi Leo, your space paintings are exactly the energy this book needs.",
      status: "accepted",
      createdAt: at(-3, 9, 0),
    },
  ];

  /* ---------------- message threads ---------------- */
  const threads: Thread[] = [];
  const thread = (projectId: string, illustratorId: string) => {
    let t = threads.find((x) => x.projectId === projectId && x.illustratorId === illustratorId);
    if (!t) {
      t = {
        id: `t-${projectId}-${illustratorId}`,
        projectId,
        authorId: authorOf(projectId),
        illustratorId,
        messages: [],
        lastReadAt: {},
      };
      threads.push(t);
    }
    return t;
  };
  const say = (projectId: string, illustratorId: string, senderId: string, text: string, when: string, images: string[] = [], system = false) => {
    const t = thread(projectId, illustratorId);
    t.messages.push({ id: `m-${t.id}-${t.messages.length + 1}`, senderId, text, images, at: when, ...(system ? { system: true } : {}) });
  };
  const authorName = (id: string) => authors.find((a) => a.id === id)!.name;
  const illName = (id: string) => illustrators.find((i) => i.id === id)!.displayName;

  // Applications open a conversation with the application note and samples.
  for (const a of applications) {
    say(a.projectId, a.illustratorId, a.illustratorId, a.message, a.createdAt, a.samples);
    const au = authorOf(a.projectId);
    if (a.status === "shortlisted")
      say(a.projectId, a.illustratorId, au, `${authorName(au)} shortlisted this application`, new Date(new Date(a.createdAt).getTime() + 20 * 3600_000).toISOString(), [], true);
    if (a.status === "declined")
      say(a.projectId, a.illustratorId, au, `${authorName(au)} declined this application`, new Date(new Date(a.createdAt).getTime() + 30 * 3600_000).toISOString(), [], true);
  }
  // Invitations open a conversation too.
  for (const inv of invitations) {
    say(inv.projectId, inv.illustratorId, inv.authorId, `${authorName(inv.authorId)} invited ${illName(inv.illustratorId)} to this project`, inv.createdAt, [], true);
    say(inv.projectId, inv.illustratorId, inv.authorId, inv.message, inv.createdAt);
  }

  // The Magical Forest: Emma ↔ Maya (matches the design reference)
  say("p1", "i1", "i1", "Thank you! Yes, I'm available. Here are a few sample sketches.", at(-1, 10, 36), [
    ART.forestFriends.src,
    ART.woodlandCottage.src,
    ART.foxReading.src,
  ]);
  say("p1", "i1", "i1", "Maya Illustrations accepted the invitation", at(-1, 10, 37), [], true);
  say("p1", "i1", "a1", "These are lovely. The rabbit is exactly how I pictured him! Could you start with the cover and the first spread?", minsAgo(95));
  say("p1", "i1", "i1", "Thanks! Looking forward to it. I'll share pencil roughs by Friday.", minsAgo(2));

  // Little Astronaut's Dream: Emma ↔ Leo
  say("p2", "i2", "i2", "Leo Draws Space accepted the invitation", at(-3, 9, 40), [], true);
  say("p2", "i2", "i2", "Thanks for the invite! Theo and Bolt sound wonderful.", at(-3, 9, 42));
  say("p2", "i2", "a1", "Wonderful! Could you start with a character sheet for both of them?", at(-2, 11, 0));
  say("p2", "i2", "i2", "Great! I'll send some character ideas for Theo and Bolt by Friday.", minsAgo(60));

  // Dream Big Book: Priya ↔ Maya
  say("p4", "i1", "a2", "I love the light in your castle painting. Could the castle feel a little more pastel, like early morning?", at(-1, 9, 10));
  say("p4", "i1", "i1", "Sure, I can do that.", at(-1, 9, 26));

  // Ocean Friends: Emma ↔ Sofia
  say("p3", "i3", "a1", "Thank you Sofia, your whale is beautiful. Let's discuss the style: rounder and cuter, or closer to real sea life?", at(-2, 16, 5));

  for (const t of threads) {
    t.messages.sort((a, b) => a.at.localeCompare(b.at));
    const last = t.messages[t.messages.length - 1]!.at;
    t.lastReadAt = { [t.authorId]: last, [t.illustratorId]: last };
  }
  // Unread: Emma hasn't seen Maya's latest message; Maya hasn't opened the Ocean Friends invitation.
  thread("p1", "i1").lastReadAt["a1"] = minsAgo(90);
  delete thread("p3", "i1").lastReadAt["i1"];
  thread("p1", "i6").lastReadAt["a1"] = at(-1);

  /* ---------------- notifications ---------------- */
  const n = (id: string, userId: string, type: Notification["type"], title: string, body: string, href: string, when: string, read: boolean): Notification => ({
    id,
    userId,
    type,
    title,
    body,
    href,
    at: when,
    read,
    email: "sent",
  });
  const notifications: Notification[] = [
    n("n1", "a1", "message", "New message from Maya Illustrations", "Thanks! Looking forward to it. I'll share pencil roughs by Friday.", "/messages?thread=t-p1-i1", minsAgo(2), false),
    n("n2", "a1", "application", "New application from Tomás Rivera", "The Magical Forest · quote $1.2k", "/projects/p1", minsAgo(300), false),
    n("n3", "a1", "application", "New application from Sofia Lind Studio", "Ocean Friends · quote $2.2k", "/projects/p3", at(-2, 9, 40), true),
    n("n4", "a1", "application", "New application from Hana Kim Illustration", "Little Astronaut's Dream · quote $2.6k", "/projects/p2", at(-2, 15, 10), true),
    n("n5", "a1", "invitation-update", "Maya Illustrations accepted your invitation", "The Magical Forest", "/messages?thread=t-p1-i1", at(-1, 10, 37), true),
    n("n6", "a1", "moderation", "A Year in Grandma's Garden is waiting for approval", "An admin reviews new projects before illustrators can see them.", "/projects/p10", at(-1, 16, 20), true),
    n("n7", "a1", "moderation", "Your project is live", "Ocean Friends was approved and is now visible to illustrators.", "/projects/p3", at(-6, 12, 0), true),
    n("n8", "i1", "invitation", "Emma Clarke invited you to a project", "Ocean Friends", "/dashboard", minsAgo(120), false),
    n("n9", "i1", "message", "New message from Priya Raman", "I love the light in your castle painting. Could the castle feel a little more pastel?", "/messages?thread=t-p4-i1", at(-1, 9, 10), true),
    n("n10", "i1", "application-update", "You've been shortlisted", "Dream Big Book · Priya Raman", "/projects/p4", at(-3, 10, 0), true),
    n("n11", "i1", "application-update", "Application not selected", "Finn and the Firefly Fox · Lucas Moreau", "/projects/p6", at(-9, 16, 0), true),
    n("n12", "admin", "moderation", "New illustrator profile to review", "Noah Bennett signed up", "/admin/moderation", minsAgo(35), false),
    n("n13", "admin", "moderation", "New project to review", "Pip and the Paper Boats · Grace Ito", "/admin/moderation", minsAgo(190), false),
    n("n14", "admin", "moderation", "New project to review", "A Year in Grandma's Garden · Emma Clarke", "/admin/moderation", at(-1, 16, 20), false),
    n("n15", "admin", "moderation", "New author profile to review", "Grace Ito signed up", "/admin/moderation", at(-1, 9, 15), true),
  ];

  /* ---------------- admin activity ---------------- */
  const events: AdminEvent[] = [
    { id: "e1", at: minsAgo(35), kind: "signup", text: "Noah Bennett signed up as an illustrator", href: "/admin/moderation" },
    { id: "e2", at: minsAgo(190), kind: "project", text: "Grace Ito submitted “Pip and the Paper Boats” for review", href: "/admin/moderation" },
    { id: "e3", at: minsAgo(300), kind: "application", text: "Tomás Rivera applied to “The Magical Forest”", href: "/projects/p1" },
    { id: "e4", at: at(-1, 16, 20), kind: "project", text: "Emma Clarke submitted “A Year in Grandma's Garden” for review", href: "/admin/moderation" },
    { id: "e5", at: at(-1, 12, 30), kind: "application", text: "Leo Draws Space applied to “The Library Above the Clouds”", href: "/projects/p8" },
    { id: "e6", at: at(-1, 10, 30), kind: "invitation", text: "Emma Clarke invited Maya Illustrations to “The Magical Forest”", href: "/projects/p1" },
    { id: "e7", at: at(-1, 9, 15), kind: "signup", text: "Grace Ito signed up as an author", href: "/admin/moderation" },
    { id: "e8", at: at(-2, 9, 40), kind: "application", text: "Sofia Lind Studio applied to “Ocean Friends”", href: "/projects/p3" },
    { id: "e9", at: at(-3, 14, 0), kind: "moderation", text: "Alex Morgan hid “Moonlight Meadow”: brief incomplete", href: "/admin/moderation" },
  ];

  const monday = new Date();
  monday.setHours(0, 0, 0, 0);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  const series = {
    authors: [6, 8, 7, 11, 10, 14, 13, 17, 19, 22, 24, 27],
    illustrators: [11, 14, 13, 18, 21, 20, 26, 29, 31, 35, 38, 42],
    projects: [3, 4, 4, 6, 7, 6, 9, 11, 10, 13, 15, 17],
    applications: [12, 17, 19, 25, 28, 31, 38, 44, 47, 55, 61, 68],
  };
  const activity: ActivityWeek[] = series.authors.map((_, k) => {
    const d = new Date(monday);
    d.setDate(d.getDate() - (11 - k) * 7);
    return {
      week: d.toISOString(),
      authors: series.authors[k]!,
      illustrators: series.illustrators[k]!,
      projects: series.projects[k]!,
      applications: series.applications[k]!,
    };
  });

  const favourites: Record<string, Favourites> = {
    a1: { projects: [], illustrators: ["i1", "i3", "i7"] },
    i1: { projects: ["p4", "p8", "p2"], illustrators: [] },
  };

  return {
    role: "visitor" as Role,
    userId: null as string | null,
    authors,
    illustrators,
    projects,
    applications,
    invitations,
    threads,
    notifications,
    favourites,
    taxonomy: structuredClone(DEFAULT_TAXONOMY),
    emailPrefs: {} as Record<string, EmailPrefs>,
    events,
    activity,
  };
}

export type Seed = ReturnType<typeof createSeed>;
