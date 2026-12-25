import { spawn } from 'node:child_process'
import { createServer } from 'node:http'
import { writeFileSync, unlinkSync } from 'node:fs'
import { build, loadEnv } from 'vite'

const env = loadEnv('development', process.cwd())
const api = new URL(env.VITE_API_URL || 'http://localhost:3000')
if (!['localhost', '127.0.0.1', '[::1]'].includes(api.hostname)) {
  throw new Error('This temporary check-in server expects a local EduCore API.')
}
const backend = api.href.replace(/\/$/, '')
const result = await build({
  publicDir: false,
  define: {
    'import.meta.env.VITE_API_URL': JSON.stringify('/api'),
    'import.meta.env.VITE_CHECK_IN_ONLY': 'true',
  },
  build: { write: false, rolldownOptions: { input: 'check-in.html' } },
})
const files = new Map()
const mime = { html: 'text/html', js: 'text/javascript', css: 'text/css', woff2: 'font/woff2', svg: 'image/svg+xml' }
for (const item of result.output) {
  const type = mime[item.fileName.split('.').pop()]
  if (type) files.set('/' + item.fileName, { type, data: item.code ?? item.source })
}

// Map exact methods and paths. Never forward cookies, authorization, arbitrary
// destination URLs or redirects to the local API.
const routes = new Map([
  ['GET /api/attendance/policy', '/attendance/policy'],
  ['POST /api/attendance/check-in/verify', '/attendance/check-in/verify'],
  ['POST /api/attendance/check-in', '/attendance/check-in'],
])
const server = createServer(async (req, res) => {
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Referrer-Policy', 'no-referrer')
  res.setHeader('Permissions-Policy', 'camera=(self), microphone=()')
  res.setHeader('Content-Security-Policy', "default-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'")
  const path = req.url.split('?')[0]
  const page = /^\/(?:check-in|c\/\d+\/\d+)?$/.test(path)
  const file = files.get(page ? '/check-in.html' : path)
  if (file && ['GET', 'HEAD'].includes(req.method)) {
    res.writeHead(200, { 'Content-Type': file.type })
    return res.end(file.data)
  }
  const endpoint = routes.get(req.method + ' ' + path)
  if (!endpoint) return res.writeHead(404).end()
  try {
    const headers = {}
    let body
    if (req.method === 'POST') {
      if (req.headers['content-type']?.split(';')[0] !== 'application/json') {
        return res.writeHead(415).end()
      }
      headers['Content-Type'] = 'application/json'
      const chunks = []
      let size = 0
      for await (const chunk of req) {
        size += chunk.length
        if (size > 2048) return res.writeHead(413).end()
        chunks.push(chunk)
      }
      body = Buffer.concat(chunks)
    }
    const reply = await fetch(backend + endpoint, {
      method: req.method, headers, body, redirect: 'error', signal: AbortSignal.timeout(10000),
    })
    if (reply.status >= 500) return res.writeHead(503).end()
    const json = await reply.json()
    res.writeHead(reply.status, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify(json))
  } catch {
    res.writeHead(502).end()
  }
})

server.listen(0, '127.0.0.1')
await new Promise(resolve => server.once('listening', resolve))
const target = 'http://127.0.0.1:' + server.address().port
console.log('Check-in gateway:', target)
const tunnel = spawn('cloudflared', ['tunnel', '--no-autoupdate', '--protocol', 'http2', '--url', target], {
  stdio: ['ignore', 'ignore', 'pipe'],
})
const session = 'qr-session.local'
let origin
let heartbeat
function stop() {
  clearInterval(heartbeat)
  if (origin) {
    try { unlinkSync(session) } catch { /* already removed */ }
  }
  server.close()
  tunnel.kill()
}
tunnel.on('error', err => {
  console.error('Could not start cloudflared:', err.message)
  process.exitCode = 1
  stop()
})
tunnel.stderr.on('data', chunk => {
  const message = chunk.toString()
  const url = message.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/)?.[0]
  if (url) origin = url
  if (origin && !heartbeat && message.includes('Registered tunnel connection')) {
    const announce = () => writeFileSync(session, JSON.stringify({ origin, updated: Date.now() }))
    announce()
    heartbeat = setInterval(announce, 10000)
    console.log('Public check-in:', origin + '/check-in')
  }
  if (message.includes('ERR')) console.error(message.trim())
})
tunnel.on('exit', code => {
  stop()
  if (code) process.exitCode = code
})
process.once('SIGINT', stop)
process.once('SIGTERM', stop)
