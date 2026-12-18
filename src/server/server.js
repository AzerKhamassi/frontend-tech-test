// Mock API server: json-server with the routes and middlewares of the exercise.
// Run with `npm run start-server`, or `npm run start-server:unstable` to
// simulate the shaky infrastructure (random 503s and latency).
// Options: --port <number> (default 3005, or API_PORT), --unstable,
// --e2e (in-memory copy of db.json, never written, reset with POST /__e2e/reset).
//
// Started from code rather than the json-server CLI so the middlewares can use
// json-server's live database, instead of a copy of db.json read at startup.

const fs = require('node:fs')
const path = require('node:path')
const jsonServer = require('json-server')
const routes = require('./routes.json')
const { createConversationsMiddleware } = require('./middleware/conversations')

const portArg = process.argv.indexOf('--port')
const PORT = Number(portArg !== -1 ? process.argv[portArg + 1] : process.env.API_PORT) || 3005
const unstable = process.argv.includes('--unstable')
const e2e = process.argv.includes('--e2e')

const dbFile = path.join(__dirname, 'db.json')
const readSeed = () => JSON.parse(fs.readFileSync(dbFile, 'utf8'))

const server = jsonServer.create()
// End-to-end tests get an in-memory database: they never modify db.json.
const router = jsonServer.router(e2e ? readSeed() : dbFile)

server.use(jsonServer.defaults({ bodyParser: true }))
if (e2e) {
  const seed = readSeed()
  // Each test starts from the seed data, whatever the previous one created.
  server.post('/__e2e/reset', (_req, res) => {
    router.db.setState(structuredClone(seed)).write()
    res.sendStatus(204)
  })
}
server.use(jsonServer.rewriter(routes))
if (unstable) server.use(require('./middleware/unstable'))
server.use(createConversationsMiddleware(router.db))
server.use(router)

server.listen(PORT, () => {
  const modes = [unstable && 'unstable', e2e && 'e2e'].filter(Boolean)
  const suffix = modes.length > 0 ? ' (' + modes.join(', ') + ' mode)' : ''
  console.log(`Mock API running on http://localhost:${PORT}${suffix}`)
})
