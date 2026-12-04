import { createServer } from 'node:http'
import { chatMiddleware } from './chat.mjs'

// In production, proxy POST /api/chat on the site's origin to this service.
createServer((req, res) => {
  chatMiddleware(req, res, () => res.writeHead(404).end())
}).listen(Number(process.env.PORT || 3001))
