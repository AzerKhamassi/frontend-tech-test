import { ApiError } from '@/api/httpClient'
import { shouldRetry } from '../queryClient'

describe('shouldRetry', () => {
  it.each([
    new ApiError('network', 'down'),
    new ApiError('timeout', 'slow'),
    new ApiError('http', 'unavailable', 503),
  ])('retries when the server is unavailable (%p)', (error) => {
    expect(shouldRetry(0, error)).toBe(true)
  })

  it('stops after 2 retries', () => {
    expect(shouldRetry(2, new ApiError('http', 'unavailable', 503))).toBe(false)
  })

  it.each([new ApiError('http', 'bad request', 400), new ApiError('invalid-response', 'bad data'), new Error('bug')])(
    'does not retry errors that would fail again (%p)',
    (error) => {
      expect(shouldRetry(0, error)).toBe(false)
    },
  )
})
