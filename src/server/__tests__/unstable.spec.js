/** @jest-environment node */
const { createUnstableMiddleware } = require('../middleware/unstable')

const createResponse = () => {
  const res = {}
  res.status = jest.fn(() => res)
  res.json = jest.fn(() => res)
  return res
}

beforeEach(() => {
  jest.useFakeTimers()
})

afterEach(() => {
  jest.useRealTimers()
})

describe('unstable middleware', () => {
  it('answers 503 when the draw is under the failure rate', () => {
    const middleware = createUnstableMiddleware({ failureRate: 0.3, maxDelayMs: 0, random: () => 0.1 })
    const res = createResponse()
    const next = jest.fn()

    middleware({ method: 'GET' }, res, next)
    jest.runAllTimers()

    expect(res.status).toHaveBeenCalledWith(503)
    expect(next).not.toHaveBeenCalled()
  })

  it('lets the request through otherwise, after a delay', () => {
    const middleware = createUnstableMiddleware({ failureRate: 0.3, maxDelayMs: 1000, random: () => 0.5 })
    const next = jest.fn()

    middleware({ method: 'POST' }, createResponse(), next)
    expect(next).not.toHaveBeenCalled()
    jest.advanceTimersByTime(500)

    expect(next).toHaveBeenCalled()
  })

  it('never fails CORS preflights', () => {
    const middleware = createUnstableMiddleware({ failureRate: 1, maxDelayMs: 0, random: () => 0 })
    const next = jest.fn()

    middleware({ method: 'OPTIONS' }, createResponse(), next)

    expect(next).toHaveBeenCalled()
  })
})
