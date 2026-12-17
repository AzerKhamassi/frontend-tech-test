import type { ZodType, ZodTypeDef } from 'zod'
import { API_BASE_URL, API_TIMEOUT_MS } from '@/config/env'

export type ApiErrorKind = 'network' | 'timeout' | 'http' | 'invalid-response'

/** The only error type the API layer throws, so the UI can react to each case. */
export class ApiError extends Error {
  readonly kind: ApiErrorKind
  readonly status?: number

  constructor(kind: ApiErrorKind, message: string, status?: number, options?: { cause?: unknown }) {
    super(message, options)
    this.name = 'ApiError'
    this.kind = kind
    this.status = status
  }

  /** The server could not be reached or failed (5xx): worth retrying. */
  get isServerUnavailable(): boolean {
    return (
      this.kind === 'network' ||
      this.kind === 'timeout' ||
      (this.kind === 'http' && this.status !== undefined && this.status >= 500)
    )
  }

  get isNotFound(): boolean {
    return this.kind === 'http' && this.status === 404
  }
}

type HttpMethod = 'GET' | 'POST' | 'PATCH' | 'DELETE'

interface RequestOptions<T> {
  method?: HttpMethod
  body?: unknown
  /** Every response is validated: the UI never receives unchecked data. */
  schema: ZodType<T, ZodTypeDef, unknown>
  signal?: AbortSignal
  timeoutMs?: number
}

export async function request<T>(
  path: string,
  { method = 'GET', body, schema, signal, timeoutMs = API_TIMEOUT_MS }: RequestOptions<T>,
): Promise<T> {
  const controller = new AbortController()
  let timedOut = false
  const timer = setTimeout(() => {
    timedOut = true
    controller.abort()
  }, timeoutMs)
  // Forward cancellation from the caller (e.g. React Query on unmount).
  const forwardAbort = () => controller.abort()
  if (signal?.aborted) controller.abort()
  signal?.addEventListener('abort', forwardAbort, { once: true })

  try {
    let response: Response
    try {
      response = await fetch(`${API_BASE_URL}${path}`, {
        method,
        headers: {
          Accept: 'application/json',
          ...(body !== undefined && { 'Content-Type': 'application/json' }),
        },
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      })
    } catch (error) {
      if (timedOut) throw new ApiError('timeout', 'The server took too long to respond', undefined, { cause: error })
      if (signal?.aborted) throw error
      throw new ApiError('network', 'The server could not be reached', undefined, { cause: error })
    }

    if (!response.ok) {
      throw new ApiError('http', `Request failed with status ${response.status}`, response.status)
    }

    let data: unknown
    try {
      data = await response.json()
    } catch (error) {
      throw new ApiError('invalid-response', 'The server sent an unreadable response', response.status, { cause: error })
    }

    const parsed = schema.safeParse(data)
    if (!parsed.success) {
      throw new ApiError('invalid-response', 'The server sent unexpected data', response.status, { cause: parsed.error })
    }
    return parsed.data
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', forwardAbort)
  }
}

/** Ids end up in URLs: refuse anything that is not a positive integer. */
export function toPathId(id: number): string {
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new TypeError(`Invalid id: ${id}`)
  }
  return String(id)
}
