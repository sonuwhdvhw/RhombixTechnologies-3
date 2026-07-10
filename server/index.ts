import express from 'express'
import cors from 'cors'
import { createClient } from '@supabase/supabase-js'
import Anthropic from '@anthropic-ai/sdk'

const app  = express()
const port = process.env.PORT || 3001

app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:5173' }))
app.use(express.json())

// ─── Clients ──────────────────────────────────────────────────────────────────
const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)
const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY! })

// ─── Proxy allowlist (SSRF prevention) ───────────────────────────────────────
const ALLOWED_HOSTS = new Set([
  'gutenberg.org',
  'www.gutenberg.org',
  'aleph.gutenberg.org',
  'archive.org',
  'www.archive.org',
  'dl.archive.org',
  'api.alquran.cloud',
  'covers.openlibrary.org',
])

function isAllowedHost(rawUrl: string): boolean {
  try {
    const { hostname } = new URL(rawUrl)
    // Allow any *.archive.org subdomain
    if (hostname === 'archive.org' || hostname.endsWith('.archive.org')) return true
    return ALLOWED_HOSTS.has(hostname)
  } catch { return false }
}

/** Infer Content-Type from URL extension when upstream doesn't send one */
function inferContentType(url: string): string {
  if (url.includes('.epub'))        return 'application/epub+zip'
  if (url.includes('.pdf'))         return 'application/pdf'
  if (url.includes('.txt') ||
      url.includes('_djvu.txt'))    return 'text/plain; charset=utf-8'
  if (url.includes('.mobi'))        return 'application/x-mobipocket-ebook'
  return 'application/octet-stream'
}

/** Build djvu.txt fallback URL for an Internet Archive file URL */
function buildDjvuFallback(originalUrl: string): string | null {
  // e.g. https://archive.org/download/{id}/{file}.pdf  →  .../...{id}_djvu.txt
  const match = originalUrl.match(
    /https?:\/\/archive\.org\/download\/([^/]+)\//
  )
  if (!match) return null
  const identifier = match[1]
  return `https://archive.org/download/${identifier}/${identifier}_djvu.txt`
}

const FETCH_TIMEOUT_MS = 15_000
const MIN_BINARY_SIZE  = 1024  // 1 KB — below this for PDF/EPUB we treat as broken

// ─── GET /api/proxy-book-file ─────────────────────────────────────────────────
app.get('/api/proxy-book-file', async (req, res) => {
  const rawUrl   = decodeURIComponent((req.query.url as string) || '')
  const headOnly = req.query.headOnly === 'true'

  if (!rawUrl) {
    return res.status(400).json({ error: 'Missing url parameter' })
  }
  if (!isAllowedHost(rawUrl)) {
    console.error(`[proxy] BLOCKED disallowed host: ${rawUrl}`)
    return res.status(400).json({ error: 'URL host not in allowlist' })
  }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS)

  const tryFetch = async (targetUrl: string, isRetry = false): Promise<void> => {
    let upstreamRes: Response
    try {
      upstreamRes = await fetch(targetUrl, {
        signal: controller.signal,
        method: headOnly ? 'HEAD' : 'GET',
        headers: { 'User-Agent': 'LibraVerse/1.0 (+https://libraverse.app)' },
      })
    } catch (err: any) {
      clearTimeout(timer)
      const msg = err.name === 'AbortError' ? 'Request timed out' : `Network error: ${err.message}`
      console.error(`[proxy] fetch error for ${targetUrl}: ${msg}`)
      res.status(502).json({ error: msg })
      return
    }

    clearTimeout(timer)

    // HEAD-only mode — just report availability
    if (headOnly) {
      res.json({ available: upstreamRes.ok, status: upstreamRes.status })
      return
    }

    // 401/403 from Archive = CDL restricted item
    if ((upstreamRes.status === 401 || upstreamRes.status === 403) &&
        targetUrl.includes('archive.org')) {
      console.error(`[proxy] RESTRICTED (${upstreamRes.status}) — CDL item: ${targetUrl}`)
      res.status(403).json({
        error: 'This edition is not freely available — it requires borrowing on Archive.org',
        code: 'source_restricted',
        status: upstreamRes.status,
      })
      return
    }

    // 404 on Archive → try djvu.txt fallback once
    if (upstreamRes.status === 404 && !isRetry) {
      const fallback = buildDjvuFallback(targetUrl)
      if (fallback) {
        console.log(`[proxy] 404 on ${targetUrl} — trying djvu.txt fallback`)
        await tryFetch(fallback, true)
        return
      }
    }

    if (!upstreamRes.ok) {
      console.error(`[proxy] upstream returned ${upstreamRes.status} for ${targetUrl}`)
      res.status(upstreamRes.status).json({
        error: 'Source file unavailable',
        status: upstreamRes.status,
      })
      return
    }

    // Read as binary Buffer — NEVER as text
    const arrayBuffer = await upstreamRes.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)

    // Determine Content-Type — prefer upstream, fallback to inference
    const upstreamCT = upstreamRes.headers.get('content-type') || ''
    // Don't trust "text/html" from archive.org error pages for binary files
    const isBogusTextForBinary =
      upstreamCT.includes('text/html') &&
      (targetUrl.includes('.epub') || targetUrl.includes('.pdf'))

    const contentType = isBogusTextForBinary || !upstreamCT
      ? inferContentType(targetUrl)
      : upstreamCT.split(';')[0].trim()

    // Size sanity check for binary files
    const isBinary = contentType.includes('epub') || contentType.includes('pdf')
    if (isBinary && buffer.length < MIN_BINARY_SIZE) {
      console.error(`[proxy] suspiciously small binary (${buffer.length}B) from ${targetUrl}`)
      res.status(502).json({ error: 'Source file appears empty or broken' })
      return
    }

    // Clean filename for Content-Disposition
    const fileName = targetUrl.split('/').pop() || 'download'

    res.set('Content-Type', contentType)
    res.set('Content-Length', String(buffer.length))
    res.set('Content-Disposition', `inline; filename="${fileName}"`)
    res.set('Cache-Control', 'public, max-age=3600')
    res.send(buffer)
    console.log(`[proxy] OK ${buffer.length}B ${contentType} — ${targetUrl}`)
  }

  await tryFetch(rawUrl)
})

// ─── Auth middleware ──────────────────────────────────────────────────────────
async function authMiddleware(req: any, res: any, next: any) {
  const token = req.headers.authorization?.replace('Bearer ', '')
  if (!token) return res.status(401).json({ error: 'Unauthorized' })
  const { data, error } = await supabase.auth.getUser(token)
  if (error || !data.user) return res.status(401).json({ error: 'Invalid token' })
  req.userId = data.user.id
  next()
}

// ─── Rate limiter ─────────────────────────────────────────────────────────────
const rateLimitMap = new Map<string, { count: number; resetAt: number }>()
const DAILY_LIMIT  = 20
function checkRateLimit(userId: string): boolean {
  const now   = Date.now()
  const entry = rateLimitMap.get(userId)
  const dayMs = 24 * 60 * 60 * 1000
  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(userId, { count: 1, resetAt: now + dayMs }); return true
  }
  if (entry.count >= DAILY_LIMIT) return false
  entry.count++; return true
}

// ─── POST /api/books/:id/generate-summary ────────────────────────────────────
app.post('/api/books/:id/generate-summary', authMiddleware, async (req: any, res) => {
  const { id } = req.params
  if (!checkRateLimit(req.userId)) {
    return res.status(429).json({ error: 'Daily summary limit reached (20/day). Try again tomorrow.' })
  }
  const { data: book, error: bookErr } = await supabase
    .from('books').select('*').eq('id', id).single()
  if (bookErr || !book) return res.status(404).json({ error: 'Book not found' })

  const NINETY_DAYS = 90 * 24 * 60 * 60 * 1000
  if (book.ai_summary && book.ai_summary_generated_at &&
    Date.now() - new Date(book.ai_summary_generated_at).getTime() < NINETY_DAYS) {
    return res.json({ summary: book.ai_summary, cached: true })
  }

  const prompt = `You are a helpful librarian. Give a brief overview of "${book.title}" by ${book.author}.
Write ONLY from general knowledge. Never quote the book. If you're unsure, say so.
Format:
**Premise:** (2-3 sentences)
**Key Themes:** (3-4 bullets)
**Best For:** (1 sentence)
Under 150 words total.`

  try {
    const message = await anthropic.messages.create({
      model: 'claude-sonnet-4-6', max_tokens: 300,
      messages: [{ role: 'user', content: prompt }],
    })
    const summary = (message.content[0] as any).text as string
    await supabase.from('books').update({
      ai_summary: summary, ai_summary_generated_at: new Date().toISOString(),
    }).eq('id', id)
    res.json({ summary, cached: false })
  } catch (err: any) {
    console.error('Anthropic error:', err.message)
    res.status(500).json({ error: 'AI generation failed. Please try again.' })
  }
})

app.get('/health', (_req, res) => res.json({ ok: true }))
app.listen(port, () => console.log(`LibraVerse API running on port ${port}`))
