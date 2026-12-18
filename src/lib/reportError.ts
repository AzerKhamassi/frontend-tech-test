/**
 * Single entry point for unexpected errors. In production this is where an
 * error tracker (Sentry, Datadog…) would be called.
 */
export function reportError(error: unknown, context?: Record<string, unknown>): void {
  console.error('[app] Unexpected error', error, context)
}
