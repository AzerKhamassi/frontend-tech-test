# leboncoin messaging: frontend technical test

A responsive messaging interface: list your conversations, read them, send messages and start new conversations. It is built to keep working when the server does not.

**Stack:** Next.js 15 (Pages Router), React 19, TypeScript (strict), TanStack Query 5, zod, CSS Modules. It is tested with Jest, Testing Library, Playwright and axe.

> The exercise statement is in [docs/INSTRUCTIONS.md](docs/INSTRUCTIONS.md). Each step is detailed, with its reasoning, in [docs/DEVLOG.md](docs/DEVLOG.md).

---

## Quick start

Requires Node 22 (see `.nvmrc`).

```bash
npm ci
npm run start-server   # mock API on http://localhost:3005
npm run dev            # app on http://localhost:3000
```

| Script | |
|---|---|
| `npm run start-server:unstable` | Mock API that fails 30% of requests (503) and adds up to 1.5 s of latency, to see Bonus 2 at work. Tune it with `API_FAILURE_RATE` and `API_MAX_DELAY_MS` |
| `npm test` | Unit, component, server and accessibility tests |
| `npm run test:e2e` | End-to-end tests in a real browser (desktop and mobile). They build and start the app and the API on their own ports, so they can run next to `npm run dev`. First time: `npx playwright install chromium` |
| `npm run lint` / `npm run typecheck` | ESLint, and `tsc --noEmit` after generating Next's route types (`next typegen`) |
| `npm run build && npm start` | Production build |

The API URL can be set with `NEXT_PUBLIC_API_URL` (see `.env.example`).

---

## What's included

- **Conversations**: list sorted by latest activity, showing the *other* participant (the logged user can be sender or recipient). **Search by name**, ignoring case and accents.
- **Demo user switcher**: there is no login, so a "Connecté en tant que (démo)" menu above the list picks who the app acts as (Thibaut, the starter's user, by default). It lets you try both sides of a conversation: write as Thibaut, switch to Jeremie, answer. The choice is remembered in `localStorage` and unsent drafts are kept per user.
- **Conversation**: messages grouped by day; my messages on the right, theirs on the left; scroll follows new messages unless you scrolled up. New messages arrive by polling every 10 s, while the tab is visible.
- **Sending**: shown instantly (optimistic), confirmed by the server, rolled back on failure with **the text given back** to the user. Enter sends, Shift+Enter adds a line.
- **Unsent messages are kept** per conversation when you switch or reload, for the session only (`sessionStorage`: private, gone with the tab).
- **Relative dates** for recent activity ("À l'instant", "il y a 5 min"), kept up to date by one shared clock; the exact date stays on hover and for screen readers.
- **Responsive**: two panes on desktop; one screen at a time with a back button on mobile.
- **Bonus 1, new conversations**: a dialog with user search opens a draft. The conversation is only created **with its first message**, so leaving without writing leaves nothing behind. Someone you already talk to opens that conversation instead, so duplicates are impossible.
- **Bonus 2, a shaky server**: every failure has a graceful answer (see below), and there is an unstable server mode to demonstrate it.
- **Accessibility, performance, tests**: see the dedicated sections.

---

## Architecture

```
src/
├── api/          fetch client (timeout, typed errors) + zod schemas + one module per resource
├── domain/       pure business rules: correspondent, sorting, message validation, dates
├── hooks/        React Query hooks (queries, optimistic mutations, prefetch), online status, drafts, clock
├── components/   UI, one folder per component (+ its CSS Module and tests)
├── pages/        routes: /, /conversations/[conversationId], /conversations/new?with=<userId>, 404
├── lib/          query client config, cache keys, route param parsing, error reporting
└── server/       mock API (json-server) and its middlewares
```

Data flows one way: **component → hook (React Query cache) → `api/` (fetch + validation) → server**. Components never call `fetch`, and nothing unvalidated reaches the UI.

---

## Key decisions

| Decision | Why |
|---|---|
| **TanStack Query** for server state | Caching, deduplication, retries with backoff, refetch on focus and reconnect, and optimistic updates come built in, instead of being written by hand in `useEffect`. |
| **zod validation of every response** | TypeScript types disappear at runtime, and this API is described as unreliable. Lists are validated item by item, so one bad record is dropped instead of breaking the page. User **tokens are stripped** from `/users` and never reach the client. |
| **Optimistic sending, one message at a time per conversation** | Messages feel instant. Sending them in sequence keeps them in order: random latency once reordered them in testing. |
| **Read-your-writes** for created conversations | A conversation you just created stays visible even if the server (a lagging replica, a cache) does not return it yet. This came from a real bug found in manual testing. |
| **Native `<dialog>`** | Focus trapping, Escape to close and an inert background, for free. |
| **CSS Modules + design tokens**, no UI library | Matches the starter, ships no extra runtime, and the colours were checked for contrast. |
| **Pages Router kept** | It is the starter's choice. The data is client-side and per-user, so the App Router's server components would bring little here. |
| **French UI, English code** | Matches the users and the app's `fr` locale. |
| **Polling** rather than WebSockets | The mock API has no push channel. In production I would use WebSockets or SSE behind the same hooks. |

---

## Safety guards

- **Input**: messages are trimmed, can't be empty, and are capped at 1000 characters, with the same rule in the form and before every request. The send button is disabled when invalid, and there is no double submit.
- **Output**: no `dangerouslySetInnerHTML`. Messages are rendered as text, and an HTML injection test covers it.
- **URLs**: route ids are strictly validated (`/conversations/abc` shows "not found" without any request). A conversation that is not the user's is never shown and its messages are never requested.
- **Network**: 10 s timeout, cancellation on unmount, and typed errors (`network`, `timeout`, `http`, `invalid-response`). Only failures that can succeed later are retried.
- **Server** (mock): it validates too, and answers `400` to a conversation with oneself, a duplicate, an unknown user, an empty message or an author outside the conversation.
- **HTTP headers**: a Content Security Policy in production (no inline script allowed), plus `nosniff`, `frame-ancestors 'none'`, HSTS, a referrer policy and a permissions policy.
- **Dependencies**: `npm audit --omit=dev` reports no known vulnerability. The remaining advisories are in development tools only (Jest's and ESLint's file-matching libraries) and never ship.

## When the server fails (Bonus 2)

1. A read fails: it is **retried automatically** with exponential backoff. With 30% failures, the user rarely notices.
2. Retries are exhausted: a friendly message ("Ce n'est pas vous, c'est nous") with a **Réessayer** button.
3. A refresh fails while data is shown: **the data stays**, with a discreet "Impossible d'actualiser" notice.
4. A send fails: the message is removed and **its text goes back into the input**.
5. The connection drops: an **offline banner**. Requests and sends are paused and replayed on reconnect.
6. A rendering bug: **error boundaries** keep the rest of the app usable and report the error (`lib/reportError.ts`, ready for Sentry).

---

## Accessibility

- Semantic landmarks, one `h1`, a list of links, and `<time>` elements. The French `lang` attribute is set by Next.js.
- The message history is a `role="log"` region, so new messages are announced. Each bubble is prefixed for screen readers ("Vous :" or "Jeremie :").
- Focus moves to the conversation title when it opens (on mobile the clicked link disappears). The history is keyboard-scrollable, and focus is visible everywhere.
- Loading skeletons are hidden from assistive technologies, which hear a single status message instead. Errors use `role="alert"`.
- `prefers-reduced-motion` is respected, and touch targets are at least 44 px.
- Colours meet WCAG AA contrast (4.5:1 for text).
- **axe runs in the test suite** on every screen and state, and again in a real browser, where it also checks colour contrast.

## Performance

- Pages are prerendered as static HTML. Each page adds only 0.5 to 2 kB of JS on top of the shared framework (148 to 154 kB first load).
- **Messages are prefetched on hover or focus**, so a conversation usually opens instantly.
- Requests are deduplicated and cached. Polling stops in background tabs, and nothing re-renders when nothing changed.
- `next/image` for the logo, system fonts (no web font to download), skeletons instead of layout jumps.

## Tests

167 unit and component tests (Jest), and 33 end-to-end tests (Playwright):
- **Unit**: domain rules, the HTTP client (timeout, cancellation, validation), endpoints, the retry policy.
- **Components**, through user behaviour: the list, the conversation, optimistic sending and rollback, ordering, the dialog, the error boundary, offline, read-your-writes.
- **Mock server rules**, against an in-memory database.
- **Accessibility** with axe.
- **End-to-end**, on desktop and mobile: the production build against the mock API in a real browser. Reading and sending, a server failure and its retry, a refused message, drafts, search, starting a conversation, mobile navigation, and axe on every page. The API runs in an `--e2e` mode, with an in-memory database reset before each test, so `db.json` is never modified.

## Continuous integration

[`.github/workflows/ci.yml`](.github/workflows/ci.yml) runs on every pull request to `main`, and on `main` once merged. Three parallel jobs: lint, typecheck and unit tests; the production build; the end-to-end tests (the Playwright report is attached when they fail). A new push to a pull request cancels the run in progress.

To **block merging until CI passes**, protect `main` in the repository settings: *Settings → Branches → Add branch protection rule* (or *Rules → Rulesets*) for `main`, with "Require a pull request before merging" and "Require status checks to pass", selecting the three jobs.

---

## Limitations and next steps

- **Authentication**: there is none. The logged user is the starter's user, or the one picked with the demo switcher (`src/lib/loggedUser.ts`), and the API is not authenticated: any caller can read any conversation. Components only use the `useLoggedUserId` hook, so a real session would replace that hook and remove the switcher, and the API would take the user from the session instead of the URL.
- **Real time**: WebSockets or SSE instead of polling.
- **Search inside a conversation**: left out on purpose. Messages would be paginated in a real app, so a correct search has to run on the server (which this mock API cannot do); searching only the loaded messages would silently miss older ones. The browser's Ctrl+F covers what is on screen.
- **Scale**: paginate messages (with list virtualization) and conversations. Replace `GET /users` with a paginated search endpoint for the new-conversation dialog.
- **More automated checks**: Lighthouse CI for performance budgets, visual regression tests.
- **Observability**: plug `reportError` into an error tracker, and add web-vitals reporting.
- **i18n**: move the French copy to message catalogs if more locales are needed.

## Time spent

About 2 hours over two days, working with an AI coding assistant. I set the direction, and reviewed and tested the result.
