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
