# Development log

One entry per step, with what was done and why. The final README summarises these choices.

---

## Step 1: Foundation (tooling, API layer, domain logic)

### What was done
- **Tooling**
  - Added `typecheck` and `test:watch` scripts, and `@types/jest`. Before this, `tsc` failed on the test files.
  - Set the TypeScript `target` to `ES2017`. ES5 is outdated and breaks `instanceof` on classes that extend `Error`.
  - CI now runs **lint, typecheck and tests** on every push and pull request, with an npm cache.
  - Ignored `.env` and `*.tsbuildinfo`.
- **Configuration**
  - `src/config/env.ts` reads the API URL from `NEXT_PUBLIC_API_URL` and defaults to `http://localhost:3005`.
  - `.env.example` documents it.
- **HTTP client** (`src/api/httpClient.ts`)
  - A single `request()` function built on `fetch`, with a **10 s timeout** through `AbortController`.
  - It supports cancellation by the caller (for example on unmount).
  - It throws one typed error, `ApiError`, of kind `network`, `timeout`, `http` or `invalid-response`. Helpers `isServerUnavailable` (network, timeout, 5xx) and `isNotFound` let the UI react properly, which prepares Bonus 2.
  - `toPathId()` refuses any id that is not a positive integer before it reaches a URL.
- **Runtime validation with zod** (`src/api/schemas.ts`)
  - Every response is validated: TypeScript types do not exist at runtime, and the API is described as unreliable.
  - Lists are validated **item by item**, so one corrupt record is dropped instead of breaking the whole screen.
  - Timestamps accept numbers and numeric strings, because the swagger and the data disagree.
  - **User tokens are stripped**: `GET /users` returns everyone's token, and it never reaches the client state.
  - The domain types in `src/types` are now inferred from the schemas, so there is a single source of truth.
- **Endpoints** (`src/api/conversations.ts`, `messages.ts`, `users.ts`)
  - `getConversations` and `getMessages` turn a 404 ("nothing found", per the swagger) into an empty list.
  - `sendMessage` and `createConversation` send **complete objects**, because json-server stores the body as it is. With only the swagger fields, messages would have no author and conversations no nicknames. They return the created object with its server id.
- **Domain logic** (`src/domain/`), as pure functions that are easy to test:
  - `getCorrespondent`: the logged user can be the sender **or** the recipient.
  - `sortByMostRecent` and `sortChronologically`.
  - `validateMessageBody`: trim, no empty message, maximum 1000 characters. The form and the API calls will share it.
  - French date formatting from Unix **seconds**: the time for today, "7 juil." this year, "07/07/2021" for older dates.
- **Tests**: 38 new unit tests covering the HTTP client (errors, timeout, cancellation, validation), the endpoints and the domain helpers. Tests run in UTC so the date output does not depend on the machine.

### Library choices
- **@tanstack/react-query**: server-state caching, retries with backoff, request deduplication, optimistic updates, and refetch on focus or reconnect. Doing this by hand would be more code for a worse result. It is installed now and wired in at step 2.
- **zod**: runtime validation with type inference, so there is one definition for both the types and the checks.

### Checked against the real mock server
Running `npm run start-server` confirmed several things:
- POST requests store exactly the body that is sent.
- `GET /user/:id` returns an array.
- An empty conversation returns `200 []`.
- A **new conversation does not appear** in `GET /conversations/:id`, because the middleware caches `db.json` with `require()`. This will be fixed in the Bonus 1 step.

### Result
- `npm test` passes (40 tests), and `npm run typecheck` and `npm run lint` are clean.

---

## Step 2: Conversation list

### What was done
- **Data layer**
  - `QueryClientProvider` in `_app.tsx`, with one client per browser session.
  - `src/lib/queryClient.ts` sets the defaults:
    - **Retry only when the server is unavailable** (network, timeout, 5xx), up to 2 times with exponential backoff. A 4xx or bad data would fail again, so it is not retried.
    - **Mutations are never retried automatically**: sending a message twice is worse than asking the user.
    - The cache stays fresh for 30 s.
  - `src/lib/queryKeys.ts` holds all cache keys in one place.
  - `useConversations` sorts the list with `select`, so the cache keeps the raw server data.
  - `useLoggedUserId` is the only place that knows who is logged in. Real authentication would replace this hook without touching any component.
- **Routing** (Pages Router, as in the starter)
  - `/` shows the conversation list.
  - `/conversations/[conversationId]` will show a conversation. The view itself comes in step 3.
  - `parseRouteId` validates the URL param strictly: a positive integer only, no `01`, `1e3` or `abc`. An invalid link shows "Conversation introuvable" instead of calling the API.
- **Layout** (`MessagingLayout`)
  - A header with the logo, and two panes.
  - **Desktop** (768 px and up): the list and the conversation side by side, like most messaging apps.
  - **Mobile**: only the active pane is shown, which the page decides.
  - The two panes scroll independently, and the height uses `100dvh` so the mobile browser bars do not cover content.
- **Conversation list**
  - Shows the **correspondent**, never the logged user's own name, with a coloured initial avatar and the date of the last message in a `<time>` element. The full date shows on hover.
  - Newest first. The selected conversation is highlighted with `aria-current="page"`.
  - **Every state is handled**:
    - loading, with a skeleton and a screen-reader status
    - empty
    - error, with a friendly message and a retry button
    - data already shown stays on screen if a background refresh fails
  - Accessible markup: a `<nav>` landmark, a list, links, a single `h1`, visible focus and reduced motion respected.
- **Shared UI**: `Avatar`, `EmptyState`, `ErrorState`, plus `getErrorMessage`, which turns any error into French copy and never shows technical details.
  - A network error while the browser is online means **our server** is down ("Ce n'est pas vous, c'est nous").
  - "Check your connection" only appears when `navigator.onLine` is false.
- **Styling**: CSS Modules and design tokens (CSS variables) in `globals.css`. Colours are checked for contrast; for example, brand-coloured text uses a darker orange to reach 4.6:1.
- **Removed** the welcome page and its styles. Its test was replaced by a test of the new home page.
- **Tests**: 30 new tests (70 in total).
  - Shared helpers: `renderWithProviders` gives each test a fresh cache with no retry delay, and the fixtures mirror `db.json`.
  - Covered: the list order, the correspondent, links and selection, the date, the empty state, the error and retry, the retry rule, error messages and route parsing.
  - Jest now resolves the `@/` alias, which `jest.mock` needs, and the image stub mimics a Next.js static import.

### Why the UI is in French
leboncoin's users are French, the app's locale is already `fr`, and dates are formatted in French, so the interface copy is French too. The code, comments and docs stay in English.

### Checked in the browser
- Desktop: two panes, and the selected conversation is highlighted.
- Mobile: one pane.
- An invalid URL shows the "not found" state.
- With the API stopped: skeleton, then retries, then the error message. "Réessayer" brings the list back once the API is up again.
- `npm run build` passes, and both pages are prerendered as static HTML (about 127 kB first load).

### Result
- `npm test` passes (70 tests), and `typecheck`, `lint` and `build` are clean.

---

## Step 3: Conversation view and sending messages

### What was done
- **Conversation view** (`ConversationView`), shown at `/conversations/[conversationId]`:
  - **Header**: the correspondent's avatar and name, and a back arrow on mobile only (on desktop the list is already visible). The browser tab title becomes "Jeremie - Messages - leboncoin".
  - **Messages**, oldest first:
    - mine on the right in brand orange, the correspondent's on the left in white
    - the correspondent's name above each series of their messages, as in the sketch
    - day separators ("Aujourd'hui", "Hier", "7 juillet 2021")
    - the time under each bubble, with the full date on hover
  - **Composer**: a text area that grows with the text. **Enter sends and Shift+Enter adds a line**, and Enter is ignored while an IME (for example a Japanese or Chinese keyboard) is composing.
- **The conversation comes from the user's own conversation list.** The API has no "get one conversation" endpoint, so the view reuses the list query, which React Query shares with no extra request. This also acts as a guard: a conversation that is not in the user's list shows "Conversation introuvable" and its messages are **never requested**.
- **Sending is optimistic** (`useSendMessage`):
  1. The message shows at once, faded, with "Envoi…", using a **negative temporary id**. Real ids are always positive (checked by the schema), so the two can never clash.
  2. Before that, in-flight refetches are cancelled so they cannot overwrite it.
  3. **On success** it is replaced by the server's version, de-duplicated by id in case a refetch already brought it. The conversation date in the list cache is updated too, because the API does not do it.
  4. **On failure** the message is removed, an error is shown, and **the text goes back into the input**, so nothing the user wrote is lost. Anything typed in the meantime is kept.
  5. The messages are refetched once the **last** message in flight is settled, so sending several messages quickly never makes one flicker away.
  - Sending is **never retried automatically**, to avoid duplicates.
- **New messages arrive by polling** every 10 s, only while the tab is visible. Polling is the simplest option the mock API allows; with a real backend I would use WebSockets or SSE.
- **Scrolling follows new messages**, unless the user has scrolled up to read older ones. Their own message always scrolls into view.
- **Safety guards**
  - The same `validateMessageBody` rule is applied in the form and again in the mutation: trimmed, no empty message, at most 1000 characters.
  - No `maxLength` on the input, because it would cut a paste silently. Instead, a counter appears near the limit and the field is marked invalid above it.
  - The send button is disabled when the message is invalid.
  - Messages are rendered as text, so `<img onerror=…>` shows as text and never runs (this is tested).
  - Long words and URLs wrap instead of breaking the layout, and the user's line breaks are kept.
  - Switching conversation resets the view and the draft (a `key` per conversation).
- **Accessibility**
  - The message list is a `role="log"` region named "Messages avec Jeremie", so screen readers announce new messages.
  - Each bubble starts with a hidden "Vous :" or "Jeremie :".
  - The input has a label ("Message à Jeremie"), the icon buttons have names, and errors use `role="alert"`.
  - Touch targets are 44 px.
- **Tests**: 15 new tests (85 in total). They cover:
  - the order and the "mine" or "theirs" side
  - the logged user as recipient
  - a conversation that is not the user's
  - a loading error with retry
  - optimistic send then confirmation, with no duplicate
  - failed send, with the text given back
  - empty message, Shift+Enter, the length limit and the counter
  - HTML injection
  - day labels and pending-message sorting
  - Jest now uses `clearMocks`, so mock call counts never leak between tests.

### Checked in the browser
- Desktop: sending a message shows it at once and confirms it. "Aujourd'hui" appears, and the conversation moves to the top of the list with the new time.
- Mobile: a full-screen conversation with a back arrow, and the message was saved by the API.
- With the API stopped, sending shows the error, removes the message and puts the text back in the input.
- `npm run build` passes (the conversation page is about 131 kB first load).

### Known limitation (fixed in step 5)
After a page reload, the list shows the old date again, because the mock API never updates `lastMessageTimestamp`. The client updates its cache, but the server should own this. The mock server middleware will be fixed together with the cache issue found in step 1.

### Result
- `npm test` passes (85 tests), and `typecheck`, `lint` and `build` are clean.

---

## Step 4: Handling server crashes (Bonus 2)

> "Our infrastructure is a bit shaky… sometimes the servers are crashing."

### What was done
- **Unstable mock server** (`npm run start-server:unstable`)
  - `src/server/middleware/unstable.js` answers **503 to 30% of requests** and adds **0 to 1.5 s of random latency**. Both can be changed with `API_FAILURE_RATE` and `API_MAX_DELAY_MS`.
  - CORS preflights are never failed; otherwise the browser would report a network error instead of the 503.
  - `npm run start-server` is unchanged, so the normal mode stays reliable.
- **Defence in layers**, from the most common failure to the rarest:
  1. **Reading fails**: queries are retried automatically on 503, network errors and timeouts (step 2). With 30% failures the user almost never notices.
  2. **Retries run out**: a friendly error ("Ce n'est pas vous, c'est nous") with a "Réessayer" button (step 2).
  3. **A refresh fails while data is on screen** (polling or refocus): the data stays, and a small notice says "Impossible d'actualiser pour le moment", with a retry. Polling keeps trying in the background.
  4. **Sending fails**: the message is removed and the text goes back into the input (step 3).
  5. **The connection drops**: an **offline banner** explains that nothing moves. React Query already pauses requests offline and replays them on reconnect, **including messages being sent**, which leave when the connection is back. The banner reads `online` and `offline` events through `useSyncExternalStore`.
  6. **A bug breaks rendering**: **error boundaries** show a friendly fallback instead of a blank page.
     - One around the conversation, so the list stays usable.
     - One around the whole app, which resets on navigation.
     - Errors go to `reportError()`, the one place to plug in an error tracker such as Sentry.
- **Bug found and fixed: messages could be stored out of order.** With random latency, sending A, B, C, D quickly could reach the server as A, B, D, C. Messages sent in the same second are ordered by server id, so the conversation showed them in the wrong order. Messages of a conversation are now sent **one after another**, using React Query's mutation `scope`. Each still shows instantly, because `onMutate` runs before the queue. There is a test for it.
- **A custom 404 page** in French with a way back, instead of the default Next.js page.
- The conversation pane now shows a **visible** "Chargement de la conversation…" message. Under slow responses it used to stay blank, because the text was only for screen readers.
- A shared `.text-link` style for inline links.
- **Tests**: 8 new tests (93 in total). They cover the error boundary (fallback, report, retry), the offline banner, the unstable middleware (503, delay, preflight), the stale-data notice, and the order of quick successive messages.

### Checked in the browser (unstable mode)
- About a quarter of the requests failed (checked with curl), yet the list and conversations loaded normally thanks to the retries.
- 4 messages sent quickly: before the fix they were stored as 1, 4, 3. After the fix they were stored in order, and the one that got a 503 went back to the input with the error message.
- The 404 page works.

### Result
- `npm test` passes (93 tests), and `typecheck`, `lint` and `build` are clean.

---

## Step 5: New conversations (Bonus 1) and mock server fixes

### Mock server fixes
- **`src/server/server.js`** now starts json-server from code instead of its CLI, with the same routes, the same port and the same `npm run start-server` command. The reason: the middleware needs json-server's **live database**. The old middleware read `db.json` with `require()`, which caches it at startup.
  - Options: `--port <number>`, or the `API_PORT` variable (default 3005), and `--unstable` for the step 4 mode (`npm run start-server:unstable`).
- **Bugs fixed** (in `middleware/conversations.js`):
  - **A new conversation now appears in the list** for both participants, without restarting the server.
  - **Sending a message updates `lastMessageTimestamp`** of its conversation, so the list stays sorted by activity after a reload (the known limitation from step 3).
- **Server-side validation**: the client validates too, but the server never trusts it. Each case answers `400 Invalid input`, as in the swagger:
  - conversation with oneself, with an unknown user, or already existing (in either direction)
  - message to an unknown conversation, from someone who is not part of it, with an empty body or no timestamp, or whose body does not match the URL
- **Seed data**: two users were added (Amandine and Lucas). In the original data, user 1 already had a conversation with everyone, so Bonus 1 could not be shown.

### New conversation (Bonus 1)
- A **"+ Nouvelle"** button next to the "Messages" heading opens a **native `<dialog>`**. The browser provides focus trapping, Escape to close, an inert background and focus returning to the button. A click on the backdrop closes it too.
- The dialog lists the **other users** alphabetically, never the logged user, with a search field.
  - Users are fetched **only when the dialog opens**, and cached for 5 minutes.
- **No duplicates, by design**: someone already in a conversation with the user shows "Ouvrir la conversation" and opens it. Only new people show "Démarrer une conversation". The server refuses duplicates anyway.
- **Creating** sends a complete conversation, adds it to the cache, and **opens it immediately** ("Aucun message pour l'instant"). It is also refreshed from the server.
- Every state is handled: loading, error with retry, no match, creation in progress (buttons disabled, "Création…"), and creation failed (an alert inside the dialog, which stays open).
- After a message is sent, the conversation list is now also refetched, because the server keeps the date up to date.

### Scalability note
`GET /users` returns **every** user, which is fine for this mock but not for "millions of users". In production the picker would call a paginated search endpoint (for example `GET /users?search=pat&limit=20`) with a debounced input. The dialog already filters on a search field, so only the data source would change.

### Tests
19 new tests (112 in total):
- The dialog: the list, sorting, never showing oneself, search, opening an existing conversation instead of creating a duplicate, creating then navigating, failure, and closing.
- The server rules, run against an **in-memory** json-server database, so the tests never touch `db.json`.
- A flaky test was fixed: the stale-data test asserted before the re-render and only passed by luck. It now waits with `findByRole`.

### Checked in the browser
- The dialog on desktop and mobile.
- Created a conversation with Amandine: it opened at once and sat at the top of the list.
- Sent a message to Patrick, then **reloaded the page**: Patrick is first with today's time, and Amandine is still listed. Both server bugs are fixed.
- In the dialog, Amandine then shows "Ouvrir la conversation". Escape closes the dialog and focus returns to the button.

### Result
- `npm test` passes (112 tests), and `typecheck`, `lint` and `build` are clean.

---

## Step 5b: Read-your-writes fix and loading skeletons

### Bug: "Conversation introuvable" right after creating a conversation
**What happened**: in manual testing, the mock API that was running was a server started **before** the step 5 fix. Its list endpoint does not return conversations created after it starts. The sequence was:
1. The conversation was created and the app opened it at once, from its cache.
2. The app then refetched the list from the server, as it should.
3. The server's answer did not contain the new conversation, so the refetch removed it from the cache and the view showed "introuvable".
4. The dialog still offered "Démarrer une conversation" for that person, so each retry created a **duplicate**.

**Root cause on the server**: already fixed in step 5. Restarting the API was enough.

**Fix on the client anyway**: real backends can have the same gap. A read replica or a cache can briefly miss something just written. The app now guarantees **read-your-writes**:
- Conversations created in the session are remembered under their own cache key, kept for the whole session.
- Every list fetch adds back the ones the server does not return yet (`mergeCreatedConversations`), and forgets each one as soon as the server returns it.
- So a new conversation never disappears, and it can never be created twice from the dialog.
- A regression test reproduces the bug with a server that never returns the new conversation. It fails without the fix and passes with it.

### Loading skeletons
- A shared `Skeleton` building block (a shimmering placeholder) and a `LoadingStatus` component (the text screen readers hear) replace every "Chargement…" message:
  - the **conversation list**: rows with an avatar and two lines (refactored onto the shared building block)
  - the **conversation**: a header, a day pill, and bubbles of varied widths on both sides, then the composer, so loading already looks like a conversation
  - the **messages** alone, when the conversation header is already known
  - the **new-conversation dialog**: user rows
- Skeletons are hidden from assistive technologies, and a single status message is announced. The full conversation skeleton does not announce the messages a second time.
- `prefers-reduced-motion` stops the shimmer, through the global rule from step 2.

### Checked
- In the browser, with the unstable server: the list and conversation skeletons. Fixed an overflow in the composer skeleton that caused a horizontal scrollbar.
- The dialog skeleton is covered by a test. The browser pane was hidden at that point, so it could not be checked visually.
- `npm test` passes (115 tests), and `typecheck` and `lint` are clean. `build` was not run this time, because it shares the `.next` folder with the dev server that was running.

### Lesson for testing
Running a second `next dev`, a `next build` or a `.env.local` next to a running dev server reloads its pages: they share `.next`, and Next.js reloads when env files change. Manual checks should reuse the running dev server.

---

## Step 6: Accessibility, performance, security headers and the final README

### Accessibility
- **axe in the test suite** (`jest-axe`, `src/__tests__/accessibility.spec.tsx`): the list, a conversation, the loading skeletons, the dialog, an error and the 404 page. No violations. Colour contrast can't be computed in jsdom; it was checked by hand when the colour tokens were chosen.
- **Focus moves to the conversation title** when a conversation opens. On mobile the link you clicked disappears with the list, so focus would otherwise fall back to the top of the page; screen readers now announce where you are. Programmatic focus does not show a focus ring after a mouse click.
- **The message history is focusable** (`tabIndex=0`), so keyboard users can scroll it with the arrow keys. It comes right before the input in the tab order.
- `<html lang="fr">` comes from the Next.js `i18n` config (French only).

### Performance
- **Messages are prefetched on hover or focus** of a conversation. One shared `queryOptions` is used by the query and the prefetch, so they can't drift apart; data that is already fresh is not fetched again (tested).
- Build (unchanged): about 132 kB first load for the list, 135 kB for a conversation, all pages static.

### Security and production config
- HTTP headers on every route: a **Content Security Policy** in production (scripts only from the site, network only to the site and the API, no framing), `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy` and HSTS.
- `poweredByHeader: false`. Lint is no longer repeated during `next build`; it runs as its own CI step.

### Docs
- New `README.md`: quick start, scripts, features, architecture, key decisions with their reasons, safety guards, failure handling, accessibility, performance, tests, limitations and next steps.
- The exercise statement moved to `docs/INSTRUCTIONS.md`, with its links fixed.

### Checked
- Tests, typecheck and lint pass.
- The production build was made and run **in a separate copy of the project**, so the dev server that was running was not disturbed. In the browser: the headers are present, data loads from the API under the CSP with no console error, `lang="fr"` is set, and focus lands on the title when a conversation opens.

---

## Step 6b: A new conversation is created with its first message

### Why
Clicking a person in the "Nouvelle conversation" dialog used to create the conversation on the server at once. Just looking, or changing your mind, left an empty conversation in the list (found in manual testing). Messaging apps usually create a conversation only when the first message is sent.

### What changed
- The dialog now opens a **draft**, `/conversations/new?with=<userId>`, without any request. It shows the person's header, an empty conversation and the message input.
- **Sending the first message** creates the conversation, then sends the message (`useStartConversation`), then opens the real conversation with that message already in the cache.
  - While it is sent, the message shows at once with "Envoi…", and sending is blocked so a second message can't overtake it.
  - If the creation fails, the text goes back into the input with an error.
  - If the conversation was created but the message failed, the draft stays with its text. A retry **reuses** the created conversation, so there is never a duplicate.
- **Leaving without writing leaves nothing**, neither in the list nor on the server.
- Someone you already talk to still opens the existing conversation. An old or shared draft link redirects to it too.
- The read-your-writes guarantee from step 5b moved into the new hook, unchanged. `useCreateConversation` is removed.

### Checked
- 9 new tests for the draft (creation with the first message, pending message, both failure cases, redirect, unknown user and self, read-your-writes), plus an axe check. 132 tests pass, and typecheck and lint are clean.
- In the browser, on the running dev server: picking a person opens the draft, and leaving it adds nothing to the list or the server. Sending was covered by the tests only, so no test data was written to the mock database.

---

## Fix: a meta description on every page (Lighthouse SEO)

Lighthouse scored SEO 91 because conversation pages had no meta description: only the home page had one. The app shell now sets a default description for every page (conversations, draft, 404). A page can replace it through the same `key`, as the home page does. Each page renders exactly one description (checked in the served HTML).

Also: a few files had been saved with Windows line endings. A `.gitattributes` now keeps every text file in LF, whatever the OS or editor.

---

## Step 6c: Search conversations by name

- A search field above the conversation list filters by **correspondent name**, ignoring case and accents ("élo" finds Elodie). It never matches the logged user's own name.
- No request: the list is already loaded, so filtering happens on the client.
- Screen readers hear the number of results ("2 conversations trouvées"); when nothing matches, a visible message says so. Escape clears the search. There is no field when there are no conversations.
- The matching rule lives in `domain/search.ts` and is shared with the "Nouvelle conversation" dialog, which now ignores accents too.
- **Not done on purpose, search inside a conversation**: in a real app messages are paginated, so a correct search must run on the server. A client-side search would silently miss older messages. Listed in the README's next steps.

Checked: 12 new tests (helper, list search, axe with no results). All 144 pass, and typecheck and lint are clean. In the browser on the dev server, on desktop and mobile: matching, no results, and the clear button.

---

## Step 7: Unsent drafts, relative dates, end-to-end tests and CI

### Unsent messages are kept (`e77ca0d`)
- What you type is kept per conversation (and per draft conversation) when you switch away or reload, and forgotten once sent.
- `sessionStorage`, not `localStorage`: a draft is private, stays in this tab and disappears with it, which matters on shared computers.
- If the browser refuses storage (private mode, quota), the draft simply lives in memory as before (tested).

### Relative dates (`8337752`)
- "À l'instant" under a minute and "il y a 5 min" under an hour, in the list and under messages. Older dates are unchanged. A date slightly in the future, from a clock difference with the server, counts as "just now".
- One shared clock (`useNow`, built on `useSyncExternalStore`) ticks every 30 s for the whole page, instead of one timer per date. It stops when nothing shows a date.
- `<time>` keeps the exact date in `dateTime` and in the tooltip.

### End-to-end tests with Playwright (`665956a`)
- 29 tests run on desktop and mobile (Pixel 7). They use the **production build** against the mock API.
- **Isolated by design**: their own ports (3100 and 3105) and build folder (`.next-e2e`, via `NEXT_DIST_DIR`), so they can run next to a developer's `npm run dev` without reloading it (checked: `.next` was untouched).
- The mock API has an `--e2e` mode: an in-memory copy of `db.json`, reset before each test through `POST /__e2e/reset`. Tests are independent and never write to the repository.
- Server failures are simulated with Playwright's network interception. axe runs on every page, and unlike jsdom a real browser computes colour contrast.
- **Found and fixed**: on mobile, the "not found" screen had no heading at all (the "Messages" heading is in the hidden list). Page-level empty states now render their title as a heading.

### CI on pull requests (`a9bbb04`)
- `.github/workflows/ci.yml` runs on pull requests to `main` and on `main`, as three parallel jobs: checks (lint, typecheck, unit tests), production build, end-to-end tests. The Playwright report is uploaded when they fail.
- A newer push cancels the run in progress, and the workflow token is read-only.
- Blocking merges until CI is green is a repository setting (branch protection), documented in the README.

---

## Step 8: Final review before submission

- **Every check, together**: lint, typecheck, 157 unit tests, 29 end-to-end tests and the production build. CI's first job was also rehearsed in a **fresh clone** (`npm ci`, lint, typecheck, tests).
- **Security audit**: the installed Next.js was 15.2.2, which has many published advisories, several critical (remote code execution in the image optimiser, a middleware authorization bypass). Upgraded:
  - `next` to 15.5.31, the latest 15.x, which fixes all of them without a major upgrade
  - `sharp` to 0.35 (libvips advisories)
  - `zod` to 4, the only patched line. Two type signatures changed, and the behaviour is unchanged: tests still prove that tokens are stripped and invalid items dropped.
  - an `overrides` entry moves the PostCSS that Next pins (8.4.31) to a patched 8.x
  - Result: `npm audit --omit=dev` finds **0 vulnerabilities**. The rest is in development tooling (Jest and ESLint dependencies), which never ships and only matches the project's own files.
- **`next-env.d.ts` is no longer committed**: Next 15.5 writes the build folder's path into it, which would break a fresh clone. `npm run typecheck` now generates it with `next typegen`, as Next recommends.
- **Code review pass**: no TODO, `console.log`, `any` or ts-ignore. Two helpers were exported for no reason and are now private. `engines` now says Node ≥ 20.9 (Node 18 is end-of-life; `.nvmrc` pins 22).
- **Docs**: README numbers and claims re-checked against the code (page sizes, scripts, architecture, test counts).

### SonarQube (SonarJS rules)
SonarQube for IDE flagged an inline component in `_app.tsx`, so the whole project was scanned with the same SonarJS rules (`eslint-plugin-sonarjs`, recommended set), from a scratch folder so the project gains no dependency.
- **Fixed**:
  - the error-boundary fallbacks are now module-level render functions, not inline arrows
  - component props are `Readonly` (18 places)
  - the conversation list was split: search and results are their own component, and the "N conversations trouvées" wording is a small helper (cognitive complexity was 20, the limit is 15)
  - nested ternaries rewritten as statements (3 places)
  - the mock server's middleware is split into one function per rule (complexity 19)
  - the trailing-slash regex became a loop (super-linear backtracking)
  - `prefetchQuery`, deprecated in TanStack Query 5, was replaced by `queryClient.query(...).catch()`
  - the mobile-only end-to-end test is tagged `@mobile` and excluded from the desktop project, instead of being skipped
- **Kept on purpose**: the `UnixSeconds` type alias ("redundant type alias"). It documents that API timestamps are in seconds, which is easy to get wrong.
- 0 other findings from that rule set (it does not include Sonar's accessibility rules, see "SonarQube: accessibility rules" below). All 157 unit tests and 29 end-to-end tests pass.

### Demo user switcher
The exercise has no login: the starter's `getLoggedUserId` returns 1 (Thibaut), and its comment invites better user management. To try the app from both sides of a conversation, a "Connecté en tant que (démo)" menu now sits above the conversation list.
- **Store**: `src/lib/loggedUser.ts` keeps the chosen id in `localStorage` (only when it is not the default), notifies the tab and other tabs, and ignores a corrupted value. `useLoggedUserId` reads it with `useSyncExternalStore`; the prerendered HTML uses the default user, and the choice applies right after hydration. All data is fetched in the browser, so nothing is shown for the wrong user.
- **Behaviour**: switching from a conversation goes back to the list, since that conversation may not be the new user's. Query keys already include the user id, so each user's data is cached separately and nothing needs clearing. Unsent drafts are keyed by user, so Jeremie never sees what Thibaut was typing.
- **Clearly a demo**: a "démo" badge, and the README says real authentication would replace the hook and remove the switcher. Components did not change.
- **Tests**: 7 unit tests (default user, alphabetical list, switching shows the other side, back to the list, remembered, reset, corrupted value, drafts per user). 2 end-to-end tests: Thibaut writes, Jeremie reads and answers, Thibaut sees the answer; the choice survives a reload. 164 unit and 33 end-to-end tests pass.

### Global CSS import type
The editor reported `Cannot find module or type declarations for side-effect import of '@/styles/globals.css'` (TS 2882). Next.js declares CSS Modules but not global stylesheets, and newer TypeScript (the editor's, and the default from TypeScript 6) checks side-effect imports. `src/types/css.d.ts` declares `*.css`; CSS Modules keep Next's more specific types.

### SonarQube: accessibility rules
SonarQube for IDE then reported S6819 ("Use `<output>` instead of the status role"). The first scan had missed it, because `eslint-plugin-sonarjs` does not include Sonar's accessibility rules. The components were scanned again with the `eslint-plugin-jsx-a11y` strict rules plus `prefer-tag-over-role`.
- **Fixed**: the four `role="status"` elements (stale data notice, loading status, offline banner, search result count) are now `<output>`, whose built-in role is `status`. Screen readers get the same role, and the look is unchanged (`display: block` where needed).
- **Kept on purpose**:
  - `tabIndex={0}` on the message lists: keyboard users need to focus a scrollable area to scroll it
  - the click handler on the `<dialog>`: it only closes on a backdrop click, a mouse shortcut; the keyboard has Escape
- 164 unit and 33 end-to-end tests pass, including axe on every page.

### SonarQube: modern JavaScript and React rules
More findings from the editor came from `eslint-plugin-unicorn` and `eslint-plugin-react`, so the project was scanned with both.
- **Avatar colour** (S7767, S7758): the hash used `| 0` and `charCodeAt`. The suggested `Math.trunc` is **not** equivalent: `| 0` also wraps to 32 bits, and without that a very long name overflows to `NaN` and the avatar loses its colour. The hash now uses `codePointAt` and a remainder at each step. Three unit tests cover it, one with a 5,000-character name.
- **Skeleton keys** (S6479): the bubbles use their unique width as key instead of the index.
- **Draft conversation** (S6845): its message area is no longer focusable, as it has no history to scroll.
- **Small ones**: conditions written positively, `for...of` instead of `forEach`, `node:` imports and `structuredClone` in the mock server.
- **Marked `NOSONAR`, with the reason in the code**: `tabIndex` on the real message list, the backdrop click on the `<dialog>`, and the `UnixSeconds` alias.
- **Not followed**: `toSorted` and `replaceAll`, which Next's oldest supported browsers (Chrome 64, Safari 12) lack; `globalThis` instead of `window`, which is clearer for browser-only code.
- 167 unit and 33 end-to-end tests pass.
