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
