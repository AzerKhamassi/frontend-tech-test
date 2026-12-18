// Simulates the "shaky infrastructure" from the exercise, to show how the app
// copes with server failures. Used by `npm run start-server:unstable` only.
//
//   API_FAILURE_RATE  share of requests answered with 503 (0 to 1, default 0.3)
//   API_MAX_DELAY_MS  random latency added to every request (default 1500)

const readNumber = (value, fallback) => {
  const number = Number(value)
  return value !== undefined && value !== '' && Number.isFinite(number) ? number : fallback
}

const createUnstableMiddleware = ({ failureRate, maxDelayMs, random = Math.random }) => (req, res, next) => {
  // Never fail CORS preflights: the browser would report a network error instead of the 503.
  if (req.method === 'OPTIONS') return next()

  setTimeout(() => {
    if (random() < failureRate) {
      res.status(503).json({ error: 'Service Unavailable' })
      return
    }
    next()
  }, Math.round(random() * maxDelayMs))
}

module.exports = createUnstableMiddleware({
  failureRate: Math.min(Math.max(readNumber(process.env.API_FAILURE_RATE, 0.3), 0), 1),
  maxDelayMs: Math.max(readNumber(process.env.API_MAX_DELAY_MS, 1500), 0),
})
module.exports.createUnstableMiddleware = createUnstableMiddleware
