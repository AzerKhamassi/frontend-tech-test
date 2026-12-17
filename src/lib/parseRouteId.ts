/**
 * Route params come from the URL, so anyone can type anything in them.
 * Returns a positive integer id, or null for any other value.
 */
export function parseRouteId(value: string | string[] | undefined): number | null {
  if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value)) return null
  const id = Number(value)
  return Number.isSafeInteger(id) ? id : null
}
