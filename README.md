# Storyleaf (Illustrated Book Platform): clickable MVP demo

A frontend-only demo of the marketplace where children's book authors find illustrators and illustrators apply to book projects. "Storyleaf" is a working name, set in `src/lib/brand.ts`. All data is sample data kept in the browser (localStorage); nothing is sent anywhere.

    npm install
    npm run dev          # http://localhost:3000

## Showing it

- The dark bar at the bottom left switches the view between **Visitor, Author, Illustrator and Admin**.
- **MVP checklist** (in that bar) lists every requirement from the client's brief and opens the screen that covers it.
- Any URL accepts `?as=author|illustrator|admin|visitor`, e.g. `/dashboard?as=illustrator`.
- Sign-in page has one-click demo accounts: Emma Clarke (author), Maya Illustrations (illustrator), Alex Morgan (admin).
- "Reset demo data" is at the bottom of the checklist.

## Deploying

    npx vercel            # or import the folder in the Vercel dashboard

## Where things are

- `src/app` – one folder per screen (projects, illustrators, messages, notifications, favourites, dashboard, admin, sign-up, onboarding)
- `src/components` – shared design system (`ui.tsx`, cards, navbar, demo bar, image upload, lightbox)
- `src/lib/store.ts` – everything the buttons do (zustand, persisted in the browser)
- `src/lib/data.ts` – sample authors, illustrators, projects, messages and admin activity
- `public/art` – the supplied artwork (original JPEGs)
- `src/app/globals.css` – theme: colours, and the responsive type and spacing scale (one place to tune sizes for phones and desktop)
- `src/lib/brand.ts` – app name
