const DEFAULT_API_URL = 'http://localhost:3005'

/**
 * Base URL of the messaging API, without a trailing slash.
 * Set through NEXT_PUBLIC_API_URL, which Next.js inlines at build time.
 */
export const API_BASE_URL = withoutTrailingSlashes(process.env.NEXT_PUBLIC_API_URL || DEFAULT_API_URL)

function withoutTrailingSlashes(url: string): string {
  let end = url.length
  while (end > 0 && url[end - 1] === '/') end--
  return url.slice(0, end)
}

/** Maximum time a request may take before it is aborted. */
export const API_TIMEOUT_MS = 10_000
