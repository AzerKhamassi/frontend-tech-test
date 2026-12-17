// Mock API server: json-server with the routes and middlewares of the exercise.
// Run with `npm run start-server`, or `npm run start-server:unstable` to
// simulate the shaky infrastructure (random 503s and latency).
// Options: --port <number> (default 3005, or API_PORT), --unstable.
//
// Started from code rather than the json-server CLI so the middlewares can use
// json-server's live database, instead of a copy of db.json read at startup.

const path = require('path')
const jsonServer = require('json-server')
const routes = require('./routes.json')
const { createConversationsMiddleware } = require('./middleware/conversations')

const portArg = process.argv.indexOf('--port')
const PORT = Number(portArg > -1 ? process.argv[portArg + 1] : process.env.API_PORT) || 3005
const unstable = process.argv.includes('--unstable')

const server = jsonServer.create()
const router = jsonServer.router(path.join(__dirname, 'db.json'))

server.use(jsonServer.defaults({ bodyParser: true }))
server.use(jsonServer.rewriter(routes))
if (unstable) server.use(require('./middleware/unstable'))
server.use(createConversationsMiddleware(router.db))
server.use(router)

server.listen(PORT, () => {
  console.log(`Mock API running on http://localhost:${PORT}${unstable ? ' (unstable mode)' : ''}`)
})
