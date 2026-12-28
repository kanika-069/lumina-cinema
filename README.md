# Lumina

**A cinematic discovery hub for films, series and anime — built as a frontend-only React application.**

Lumina is a complete movie-discovery experience: browse 66 hand-picked titles, filter by genre, sort by rating and other signals, explore rich details in a modal, and keep a personal watchlist. Everything runs in the browser — no backend, no API keys, no runtime network calls.

> **Repository:** [github.com/UjjawalCodes/lumina-cinema](https://github.com/UjjawalCodes/lumina-cinema)  
> **Live demo:** Not deployed yet. The project is ready to import into Vercel — see [Deploying to Vercel](#deploying-to-vercel).

![Lumina home page](docs/screenshots/home-desktop.webp)

## Table of contents

- [Highlights](#highlights)
- [Screenshots](#screenshots)
- [Tech stack](#tech-stack)
- [Quick start](#quick-start)
- [Demo account](#demo-account)
- [Feature guide](#feature-guide)
  - [Discovery home](#discovery-home)
  - [Filtering, sorting and search](#filtering-sorting-and-search)
  - [Frontend-only pagination](#frontend-only-pagination)
  - [Title details modal](#title-details-modal)
  - [Watchlist](#watchlist)
  - [Authentication](#authentication)
  - [404 page](#404-page)
- [Routes and URL parameters](#routes-and-url-parameters)
- [Project structure](#project-structure)
- [Catalogue and data sources](#catalogue-and-data-sources)
- [Design system](#design-system)
- [Accessibility and responsiveness](#accessibility-and-responsiveness)
- [Testing](#testing)
- [Deploying to Vercel](#deploying-to-vercel)
- [Known limitations](#known-limitations)
- [License](#license)

## Highlights

- **66 curated titles** — 24 films, 22 series and 20 anime, with locally bundled posters and backdrops (WebP, 8.5 MB total).
- **Filter by genre and type** — movie / series / anime tabs with live counts, plus 16 genre chips with counts.
- **Sort by rating** — highest rated first by default, with newest, oldest, most popular and A–Z options.
- **Search** — matches titles, genres, directors, cast, studios, years and overview text.
- **Frontend-only pagination** — 12 titles per page, 6 pages across the full catalogue, URL-synced and clamped safely.
- **Details modal** — cinematic banner, poster, rating, genres, storyline, facts, share link and four related titles. Opens from `?title=<id>` for deep links and closes with `Esc`.
- **Login and sign-up** — validated forms, demo account, per-user sessions and a seamless "save after sign-in" flow.
- **Watchlist** — per-user collection with type filter, sorting, undo toast, live stats and empty states.
- **Responsive** — desktop top navigation, tablet layout and a mobile bottom navigation with an account sheet.
- **Error page** — a designed 404 route for any unknown path.
- **Accessible by default** — focus trapping/restoration, keyboard controls, ARIA states, reduced-motion support and visible focus rings.

## Screenshots

| Explore the library | Details modal |
| --- | --- |
| ![Library with filters and poster grid](docs/screenshots/library-desktop.webp) | ![Frieren details modal](docs/screenshots/details-modal-desktop.webp) |

| Sign in | Watchlist |
| --- | --- |
| ![Lumina sign-in page](docs/screenshots/login-desktop.webp) | ![Personal watchlist](docs/screenshots/watchlist-desktop.webp) |

| Mobile home | Mobile library | 404 |
| --- | --- | --- |
| ![Mobile home](docs/screenshots/home-mobile.webp) | ![Mobile library](docs/screenshots/library-mobile.webp) | ![404 page](docs/screenshots/not-found-desktop.webp) |

## Tech stack

| Layer | Choice |
| --- | --- |
| UI | React 19, TypeScript |
| Build | Vite 8 |
| Routing | React Router 7 (`HashRouter`) |
| Styling | Hand-written CSS with custom properties — no UI kit |
| Icons | Lucide React |
| Fonts | Bricolage Grotesque Variable (display) + Inter Variable (body), self-hosted via Fontsource |
| State | React Context + `localStorage` (no global state library) |
| Tests | Vitest, Testing Library, jsdom |
| Linting | ESLint 10 with `typescript-eslint` and React Hooks rules |

The production bundle is roughly **396 kB JS (126 kB gzipped)** and **60 kB CSS (13.6 kB gzipped)** before fonts and media.

## Quick start

**Requirements:** Node.js `>= 22.12.0` and npm.

```bash
git clone https://github.com/UjjawalCodes/lumina-cinema.git
cd lumina-cinema
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

| Script | What it does |
| --- | --- |
| `npm run dev` | Start the Vite development server with hot reload |
| `npm run build` | Type-check (`tsc --noEmit`) and build the production bundle to `dist/` |
| `npm run preview` | Serve the production build locally at [http://localhost:4173](http://localhost:4173) |
| `npm test` | Run the Vitest suite once (65 tests) |
| `npm run test:watch` | Run tests in watch mode |
| `npm run lint` | Run ESLint across the project |

No environment variables are required.

## Demo account

You can explore immediately from the sign-in page using the **"Explore with the demo account"** button, or sign in manually with:

```text
Email:    demo@lumina.tv
Password: lumina123
```

The demo account starts with five saved titles (Dune: Part Two, Breaking Bad, Frieren: Beyond Journey's End, Parasite and Severance), so the watchlist is populated on first sign-in. Creating a new account starts with an empty watchlist.

> **Demo-only authentication.** Accounts and watchlists live in `localStorage`. Passwords are salted and hashed with SHA-256 through the Web Crypto API so plaintext passwords are never stored, but this is not production security. See [Known limitations](#known-limitations).

## Feature guide

### Discovery home

1. **Hero carousel** — three featured titles (Interstellar, Breaking Bad, Dune: Part Two) with crossfading backdrops, metadata, tagline, synopsis and primary actions.
   - Advances every 8 seconds on desktop.
   - Pauses on hover/focus, and stops after any manual slide change until **Play** is pressed again.
   - There is an explicit **Pause / Play** button, and autoplay is disabled entirely when `prefers-reduced-motion` is set.
2. **Trending rail** — the ten most-voted titles, ranked with oversized outlined numerals. Scrolls horizontally with snap points, arrow buttons and keyboard scrolling.
3. **Library** — the searchable, filterable, sortable, paginated grid described below.

### Filtering, sorting and search

All discovery controls live in the URL, so every view can be refreshed, bookmarked or shared.

| Control | Behaviour |
| --- | --- |
| **Search** | Matches every whitespace-separated token against title, original title, genres, overview, director/creator, studio, cast and year. Up to 80 characters. |
| **Type tabs** | All / Movies / Series / Anime. Each tab shows how many titles match the current search and genre, so counts stay meaningful while filtering. |
| **Genre chips** | 16 genres, ordered by frequency, with counts. On phones the row scrolls horizontally; on larger screens it wraps. |
| **Sort** | `Top rated` (default), `Most popular`, `Newest first`, `Oldest first`, `Title A–Z`. |
| **Reset filters** | Restores type, genre, search and sort to their defaults and clears the page parameter. |

Sorting rules:

- **Top rated** — rating descending, then vote count, then title.
- **Most popular** — community vote count descending, then rating.
- **Newest / Oldest** — release year, then rating, then title.
- **Title A–Z** — locale-aware, case-insensitive collation.

Titles are scored 0–10; ratings from the upstream sources are stored to two decimals and displayed to one decimal.

### Frontend-only pagination

Pagination is a pure client-side slice of the already-filtered array in [`src/lib/catalog.ts`](src/lib/catalog.ts).

- Page size: **12** titles (four columns × three full rows on desktop).
- Full catalogue: **66 titles → 6 pages** (the last page has 6 titles).
- Changing a filter, genre, type, search or sort resets the page to 1.
- Invalid pages are clamped into range, and the URL is normalised (`?page=99` → page 6; empty results → page 1 without a `page` parameter).
- The page control shows at most five page buttons plus ellipses on long ranges and collapses further on very narrow phones.
- Changing pages smooth-scrolls back to the results summary, unless reduced motion is preferred.

### Title details modal

Clicking any poster opens a modal rendered through a React portal.

- Backdrop banner, overlapping poster, type badge, status and content rating.
- Rating out of 10, year or year range, runtime or season/episode count, vote count.
- Genres, tagline, original title, full storyline and a facts grid (director/creator, cast, country, original title, community source).
- **Add to watchlist / In your watchlist** toggle with an undo toast on removal.
- **Share** copies a deep link (`…/#/?title=interstellar`).
- **More like this** shows four related titles ranked by shared genres, media type and rating; selecting one swaps the modal content and updates the URL.
- **Keyboard and focus:** focus moves to the close button on open, is trapped inside the dialog, `Esc` or a backdrop click closes it, and focus returns to the element that opened it. Background scrolling is locked.
- **Deep links:** visiting `/#/?title=frieren-beyond-journeys-end` opens that title directly. Closing the modal removes `title` from the URL.
- On phones the modal becomes a bottom sheet with a 94% viewport height limit and its own scroll area.

### Watchlist

- Stored **per user** in `localStorage` under `lumina.watchlists.v1`, so two accounts on the same browser have separate lists.
- Adding a title when signed out redirects to `/login?next=…&save=<titleId>`. After signing in or signing up, the title is added automatically and you return to where you were (including the open details modal).
- Removing a title shows a toast with **Undo** for 6.5 seconds. Undo restores the original "added" timestamp, so "Recently added" ordering is preserved.
- Watchlist page features:
  - Header with a backdrop tinted from the most recently added title.
  - Live stats: saved titles, average rating and top genre.
  - Type filter with counts (All / Movies / Series / Anime).
  - Sorting by recently added, highest rated, newest release or title A–Z.
  - Dedicated empty states for a brand-new watchlist and for a type filter with no matches.
- The header navigation, account menu and mobile bottom navigation all show the live saved count.

### Authentication

Two dedicated routes share the same split-screen layout: [`/login`](src/pages/AuthPage.tsx) and [`/signup`](src/pages/AuthPage.tsx).

- **Sign in:** email + password, inline errors, a generic "Incorrect email or password" message, password visibility toggle and a one-click demo login.
- **Sign up:** full name, email, password and confirmation. Live password requirements (8+ characters, one letter, one number), inline errors, focus moving to the first invalid field, and duplicate-email detection.
- **Sessions:** the signed-in user ID is persisted in `lumina.auth.v1`, so reloads and new tabs stay signed in. Signing out in one tab updates other open tabs via the `storage` event.
- **Watchlist protection:** `/watchlist` is wrapped in `ProtectedRoute`. Signed-out visitors are redirected to `/login?next=/watchlist` and returned after signing in.
- **Safe redirects:** `next` only accepts single-slash internal paths; external URLs, protocol-relative URLs and `/login` / `/signup` loops fall back to `/`.
- **Passwords:** each account gets a random 16-byte salt; `SHA-256(salt + ":" + password)` is stored instead of the password. The demo account's hash is precomputed so it can be seeded synchronously. The UI clearly labels this as demo mode.

### 404 page

Any path that does not match a route renders [`NotFoundPage`](src/pages/NotFoundPage.tsx): an oversized gradient "404" with an outlined zero, floating blurred posters, a "Back to discover" link, a browser-back button and quick links. It works for routes such as `/#/does-not-exist` and keeps the header, footer and mobile navigation usable.

## Routes and URL parameters

Lumina uses **`HashRouter`** so the static build works on any host without server rewrite rules.

| Route | Description |
| --- | --- |
| `/#/` | Discovery home (hero, trending, library) |
| `/#/?type=anime&genre=Fantasy&sort=rating&q=frieren&page=1` | Library with filters; all parameters optional |
| `/#/?title=interstellar` | Home with the details modal open |
| `/#/watchlist` | Protected watchlist |
| `/#/login?next=%2Fwatchlist&save=interstellar` | Sign in, optionally with a return path and pending title |
| `/#/signup` | Create an account |
| `/#/anything-else` | 404 page |

| Query parameter | Values | Default |
| --- | --- | --- |
| `type` | `movie`, `series`, `anime` | `all` |
| `genre` | Any genre name from the catalogue, e.g. `Science Fiction`, `Drama` | `all` |
| `sort` | `rating`, `popular`, `newest`, `oldest`, `title` | `rating` |
| `q` | Free-text search, max 80 characters | empty |
| `page` | 1-based page number | `1` |
| `title` | Title ID to open in the modal | none |
| `next` | Internal path to return to after auth (login/signup only) | `/` |
| `save` | Title ID to add to the watchlist after auth (login/signup only) | none |

## Project structure

```text
lumina-cinema/
├── docs/screenshots/           # README screenshots (WebP)
├── public/
│   ├── favicon.svg
│   └── media/
│       ├── posters/            # 66 local posters (500px wide WebP)
│       └── backdrops/          # 66 local backdrops (1280px wide WebP)
├── src/
│   ├── components/
│   │   ├── AccountMenu.tsx     # Desktop account dropdown
│   │   ├── EmptyState.tsx
│   │   ├── FilterBar.tsx       # Search, sort, type tabs, genre chips
│   │   ├── Footer.tsx
│   │   ├── Header.tsx
│   │   ├── Hero.tsx            # Featured carousel with accessible autoplay
│   │   ├── Logo.tsx
│   │   ├── MediaCard.tsx       # Poster card + bookmark toggle
│   │   ├── MediaGrid.tsx
│   │   ├── MediaModal.tsx      # Portal modal with focus trap + related titles
│   │   ├── MobileNav.tsx       # Bottom navigation + account sheet
│   │   ├── Pagination.tsx
│   │   ├── ProtectedRoute.tsx
│   │   ├── ScrollToTop.tsx
│   │   ├── TrendingRow.tsx
│   │   └── TypeBadge.tsx
│   ├── context/
│   │   ├── AuthContext.tsx     # Users, session, sign in/up/out
│   │   ├── ToastContext.tsx    # Accessible toast queue with hover/focus pause
│   │   └── WatchlistContext.tsx# Per-user watchlists + undo support
│   ├── data/catalog.json       # 66 titles (generated snapshot, bundled at build)
│   ├── hooks/
│   │   ├── useOnClickOutside.ts
│   │   ├── usePrefersReducedMotion.ts
│   │   └── useWatchlistActions.ts  # Shared add/remove/undo/auth redirect logic
│   ├── lib/
│   │   ├── auth.ts             # Validation, hashing, auth state + pure attempts
│   │   ├── catalog.ts          # Catalogue access, filtering, sorting, pagination
│   │   ├── format.ts           # Runtime, year, vote, relative-date formatting
│   │   └── storage.ts          # Safe localStorage helpers
│   ├── pages/
│   │   ├── AuthPage.tsx        # Shared login / signup screen
│   │   ├── HomePage.tsx        # URL-driven discovery experience
│   │   ├── NotFoundPage.tsx
│   │   └── WatchlistPage.tsx
│   ├── test/setup.ts           # Testing Library cleanup + browser polyfills
│   ├── App.tsx                 # Providers, layout shell and routes
│   ├── App.test.tsx            # Integration tests for key user journeys
│   ├── index.css               # Design tokens, layout and component styles
│   └── main.tsx                # Fonts, HashRouter and React root
├── eslint.config.js
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

## Catalogue and data sources

The catalogue is a bundled JSON snapshot in [`src/data/catalog.json`](src/data/catalog.json); the app makes **no API calls at runtime**.

| Media type | Count | Metadata source | Artwork |
| --- | --- | --- | --- |
| Movies | 24 | [TMDB](https://www.themoviedb.org/) title pages (ratings, genres, runtime, director, cast, overview) | TMDB poster + backdrop |
| Series | 22 | TMDB title pages (ratings, genres, seasons, episodes, creator, cast, overview) | TMDB poster + backdrop |
| Anime | 20 | [Kitsu](https://kitsu.io/) anime records (ratings, genres, episodes, synopsis) | Kitsu poster + cover |

- **Snapshot date:** December 2026. Ratings and vote counts are static snapshots and will not change over time.
- **Images:** downloaded once at build-preparation time, converted to WebP (`cwebp`) and stored under `public/media/`. Posters are 500 px wide; backdrops are 1280 px wide. Anime covers are wide banner art and are presented over a blurred ambient fill in the modal.
- **Genres:** normalised across sources (for example `Sci-Fi & Fantasy` → `Science Fiction` + `Fantasy`) and, for anime, condensed from Kitsu's tag list to three representative genres.
- **Popularity:** raw vote count (`voteCount`) from the upstream source; it powers the "Most popular" sort, the trending rail and the counts shown in the UI.

Sample record:

```json
{
  "id": "interstellar",
  "sourceId": 157336,
  "title": "Interstellar",
  "type": "movie",
  "genres": ["Adventure", "Drama", "Science Fiction"],
  "year": 2014,
  "rating": 8.49,
  "voteCount": 42449,
  "runtime": 169,
  "status": "Released",
  "overview": "The adventures of a group of explorers who make use of a newly discovered wormhole…",
  "tagline": "Mankind was born on Earth. It was never meant to die here.",
  "poster": "/media/posters/interstellar.webp",
  "backdrop": "/media/backdrops/interstellar.webp",
  "director": "Christopher Nolan",
  "cast": ["Matthew McConaughey", "Anne Hathaway", "Michael Caine", "Jessica Chastain"],
  "country": "United States",
  "ageRating": "U/A",
  "popularity": 42449,
  "source": "TMDB"
}
```

> This product uses metadata and images from TMDB and Kitsu but is not endorsed or certified by either. All titles, artwork and trademarks belong to their respective owners.

## Design system

The visual direction is a **dark, editorial cinema** aesthetic: near-black indigo surfaces, warm ivory text and a projector-light amber accent, with film-grain texture and large Bricolage Grotesque headlines.

| Token | Value | Use |
| --- | --- | --- |
| `--bg` | `#07070c` | Page background |
| `--surface` / `--surface-2` | `#11111b` / `#181826` | Panels, menus, card placeholders |
| `--text` / `--text-soft` | `#f6f2ea` / `#d4d1db` | Primary and secondary text |
| `--muted` | `#a19fb4` | Supporting copy (tested for ≥ 4.5:1 on dark surfaces) |
| `--accent` | `#ffb347` | Primary actions, active states, focus rings |
| `--accent-strong` | `#ffc66d` | Accent text and icons on dark backgrounds |
| `--violet` / `--rose` | `#a89bff` / `#ff8fa8` | Series and anime type colours, info accents |
| `--teal` | `#6fe3c1` | Met password requirements, success accents |
| `--danger` | `#ff7a7a` | Validation errors |

- **Typography:** Bricolage Grotesque Variable for display headings (tight tracking, heavy weights) and Inter Variable for UI/body copy. Both are bundled locally — no Google Fonts request at runtime.
- **Type colours:** every title carries a movie (amber), series (violet) or anime (rose) badge, keeping the three media types visually distinct across cards, the hero watermark and the modal.
- **Motion:** one shared easing curve (`cubic-bezier(0.22, 1, 0.36, 1)`), 150–350 ms for interface feedback, slower image zooms and crossfades for cinematic moments. All motion is reduced to near-zero when `prefers-reduced-motion` is enabled.
- **Shape:** posters use 17 px radii on cards, pill buttons and chips, and 24–26 px corners on panels and the modal.

## Accessibility and responsiveness

- Semantic landmarks (`header`, `nav`, `main`, `footer`), one `h1` per page and a skip-to-content link.
- Visible `:focus-visible` rings using the accent colour on every interactive control.
- Modal: `role="dialog"`, `aria-modal`, labelled by the title and described by the overview; focus trap, `Esc` to close, focus restoration and body scroll lock.
- Icon-only controls (bookmark, carousel arrows, close, clear search, show password) all have descriptive `aria-label`s; bookmark toggles and slider dots expose `aria-pressed` / `aria-current`.
- Forms use real `<label>` elements, `aria-invalid`, `aria-describedby` error links, inline `role="alert"` messages and focus management to the first invalid field.
- Toasts use a polite live region (assertive for errors) and pause their dismissal timer while hovered or focused.
- The carousel pauses on hover/focus, offers an explicit pause/play control and does not autoplay under reduced motion.
- Responsive breakpoints:
  - **< 640 px:** 2-column poster grid, bottom-sheet modal, 2 × 2 type selector, bottom navigation (Discover / Watchlist / Sign in or Account) and a compact account sheet.
  - **640–1039 px:** 3-column grid; top navigation appears at 768 px alongside the account actions.
  - **≥ 1040 px:** 4-column grid and full desktop layout with account dropdown.
- Tested at 390 × 844 (mobile), 768 px (tablet), and 1440 × 900 / 960 (desktop).

## Testing

```bash
npm test
```

The suite contains **65 tests across 7 files**:

| File | Coverage |
| --- | --- |
| `src/lib/catalog.test.ts` | Catalogue integrity, type/genre/combined filters, multi-token search, every sort order, pagination slices/clamping/empty states, page tokens, related titles, trending, featured slides |
| `src/lib/format.test.ts` | Runtime/year/vote formatting, card and modal meta lines, initials, relative "added" dates, safe post-login redirects |
| `src/lib/auth.test.ts` | Field validation, password rules and checklist, hashing against the precomputed demo hash, sign-in success/failure, sign-up hashing and duplicate detection, storage repair, stateful adapter |
| `src/components/MediaCard.test.tsx` | Rendered metadata, poster vs. bookmark interactions, `aria-pressed`, accessible names |
| `src/components/FilterBar.test.tsx` | Counts and pressed states, type/genre/sort/search emissions, clear-search behaviour |
| `src/components/Pagination.test.tsx` | Hidden single-page state, `aria-current`, disabled arrows, callbacks, ellipsis collapse |
| `src/App.test.tsx` | Protected-route redirect, 404 route, home grid/pagination smoke test, full demo sign-in → pending save → watchlist remove → undo → account menu sign-out flow, empty sign-in validation |

The production build, lint and unit/component suite are also supplemented by browser-level checks (Chromium via Playwright against `npm run preview`) covering the filter/sort/search/pagination flows, modal focus handling, sign-up validation, persistence across reloads and mobile-only navigation.

## Deploying to Vercel

Lumina is a static Vite app and needs **no environment variables, server functions or rewrite rules** (`HashRouter` handles all client routes, and Vite's `base: './'` keeps asset URLs relative).

### Option A — Dashboard

1. Push the repository to GitHub and choose **Add New → Project** in Vercel.
2. Import the repository.
3. Vercel detects Vite automatically. Confirm these settings:
   - **Framework preset:** Vite
   - **Install command:** `npm install`
   - **Build command:** `npm run build`
   - **Output directory:** `dist`
   - **Node.js version:** 22.x or newer (`engines` requires `>= 22.12.0`)
4. Click **Deploy**.

### Option B — Vercel CLI

```bash
npm install -g vercel
vercel          # link and create a preview deployment
vercel --prod   # promote to production
```

No `vercel.json` is required. Do not add SPA rewrites — routes live after `#/`, so every page is served from `index.html` automatically.

## Known limitations

- **Authentication is frontend-only.** Accounts are stored in the browser's `localStorage`. Passwords are salted and hashed, but client-side auth cannot protect real data. Do not reuse real passwords; replace with a real auth provider before adding any backend.
- **Data is local to one browser.** Clearing site data or using another browser/device resets accounts, sessions and watchlists. There is no sync.
- **Static catalogue.** The 66 titles, ratings and artwork are bundled at build time. Adding titles means editing `src/data/catalog.json` and adding matching files in `public/media/`.
- **No video playback.** "More details" opens the information modal; there is no trailer or streaming integration.
- **Share uses the Clipboard API.** If clipboard access is blocked by the browser, a toast explains that copying is unavailable.
- **"Delete account" is not implemented** — this is a demo, and multiple test accounts can be cleared by removing the `lumina.auth.v1` and `lumina.watchlists.v1` keys from `localStorage`.

## License

The application code is released under the [MIT License](LICENSE). Metadata, posters, backdrops and trademarks remain the property of their respective owners (TMDB, Kitsu and the studios/distributors behind each title) and are included for demonstration purposes only.
