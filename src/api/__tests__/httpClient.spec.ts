import { z } from 'zod'
import { ApiError, request, toPathId } from '../httpClient'

const fetchMock = jest.fn()

const jsonResponse = (data: unknown, status = 200) =>
  ({ ok: status >= 200 && status < 300, status, json: async () => data }) as Response

beforeEach(() => {
  fetchMock.mockReset()
  global.fetch = fetchMock
})

afterEach(() => {
  jest.useRealTimers()
})

const schema = z.object({ id: z.number() })

describe('request', () => {
  it('returns the validated data', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ id: 1, extra: 'dropped' }))

    await expect(request('/thing', { schema })).resolves.toEqual({ id: 1 })
    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:3005/thing',
      expect.objectContaining({ method: 'GET', body: undefined }),
    )
  })

  it('sends a JSON body with the right header', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ id: 2 }))

    await request('/thing', { method: 'POST', body: { a: 1 }, schema })

    const [, init] = fetchMock.mock.calls[0]
    expect(init.method).toBe('POST')
    expect(init.body).toBe('{"a":1}')
    expect(init.headers).toMatchObject({ 'Content-Type': 'application/json' })
  })

  it('throws an http ApiError on a non 2xx status', async () => {
    fetchMock.mockResolvedValue(jsonResponse({}, 503))

    const error = await request('/thing', { schema }).catch((e: unknown) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ kind: 'http', status: 503, isServerUnavailable: true })
  })

  it('does not flag a 4xx as server unavailable', async () => {
    fetchMock.mockResolvedValue(jsonResponse({}, 404))

    const error = await request('/thing', { schema }).catch((e: unknown) => e)
    expect(error).toMatchObject({ kind: 'http', status: 404, isNotFound: true, isServerUnavailable: false })
  })

  it('throws a network ApiError when fetch fails', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))

    await expect(request('/thing', { schema })).rejects.toMatchObject({ kind: 'network', isServerUnavailable: true })
  })

  it('throws an invalid-response ApiError when the data does not match the schema', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ id: 'not-a-number' }))

    await expect(request('/thing', { schema })).rejects.toMatchObject({ kind: 'invalid-response' })
  })

  it('throws an invalid-response ApiError when the body is not JSON', async () => {
    fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => JSON.parse('<html>') } as Response)

    await expect(request('/thing', { schema })).rejects.toMatchObject({ kind: 'invalid-response' })
  })

  it('aborts and throws a timeout ApiError when the server is too slow', async () => {
    jest.useFakeTimers()
    fetchMock.mockImplementation(
      (_url: string, init: RequestInit) =>
        new Promise((_resolve, reject) => {
          init.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')))
        }),
    )

    const pending = request('/thing', { schema, timeoutMs: 1000 })
    jest.advanceTimersByTime(1000)

    await expect(pending).rejects.toMatchObject({ kind: 'timeout' })
  })

  it('lets a cancellation from the caller through untouched', async () => {
    const controller = new AbortController()
    const abortError = new DOMException('Aborted', 'AbortError')
    fetchMock.mockImplementation(
      (_url: string, init: RequestInit) =>
        new Promise((_resolve, reject) => {
          init.signal?.addEventListener('abort', () => reject(abortError))
        }),
    )

    const pending = request('/thing', { schema, signal: controller.signal })
    controller.abort()

    await expect(pending).rejects.toBe(abortError)
  })
})

describe('toPathId', () => {
  it('accepts positive integers', () => {
    expect(toPathId(42)).toBe('42')
  })

  it.each([0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY])('rejects %p', (id) => {
    expect(() => toPathId(id)).toThrow(TypeError)
  })
})
