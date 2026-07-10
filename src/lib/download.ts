import toast from 'react-hot-toast'

const BACKEND = (import.meta.env.VITE_BACKEND_URL as string | undefined) || ''

/** Build a proxied URL through the backend to bypass browser CORS */
export function proxyUrl(externalUrl: string): string {
  if (!BACKEND) return externalUrl
  return `${BACKEND}/api/proxy-book-file?url=${encodeURIComponent(externalUrl)}`
}

/** Slugify a string to a safe filename segment */
function slugify(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').substring(0, 60)
}

/** Detect reader format from a URL string */
export function detectFormat(url: string): 'epub' | 'pdf' | 'txt' {
  const u = url.toLowerCase()
  if (u.includes('.epub') || u.includes('epub')) return 'epub'
  if (u.includes('.pdf')  || u.includes('pdf'))  return 'pdf'
  return 'txt'
}

/** Pick file extension from URL or Content-Type mime */
function getExtension(url: string, mimeType?: string): string {
  if (mimeType?.includes('epub')) return '.epub'
  if (mimeType?.includes('pdf'))  return '.pdf'
  const u = url.toLowerCase()
  if (u.includes('.epub')) return '.epub'
  if (u.includes('.pdf'))  return '.pdf'
  return '.txt'
}

// ─── Shared fetch error handler ───────────────────────────────────────────────
async function parseProxyError(res: Response): Promise<{ msg: string; code: string }> {
  let msg  = `Server error ${res.status}`
  let code = ''
  try { const j = await res.json(); msg = j.error || msg; code = j.code || '' } catch { /* ok */ }
  return { msg, code }
}

// ─── Session blob cache: externalUrl → { blob, objectUrl, arrayBuffer } ───────
interface CacheEntry { blob: Blob; objectUrl: string; arrayBuffer?: ArrayBuffer }
const blobCache: Record<string, CacheEntry> = {}

/**
 * THE SINGLE shared fetch function used by BOTH Download and Reader.
 * Fetches via proxy, validates the response, caches the result.
 * Throws a user-friendly Error on any failure.
 */
export async function fetchBookBlob(externalUrl: string, bustCache = false): Promise<CacheEntry> {
  if (!bustCache && blobCache[externalUrl]) return blobCache[externalUrl]

  const fetchUrl = proxyUrl(externalUrl)
  let res: Response

  try {
    res = await fetch(fetchUrl)
  } catch (err: any) {
    throw new Error(`Network error — check your connection and try again`)
  }

  if (!res.ok) {
    const { msg, code } = await parseProxyError(res)
    if (code === 'source_restricted') {
      throw new Error(`This edition isn't freely available — use the Borrow option instead`)
    }
    throw new Error(msg)
  }

  const blob = await res.blob()

  // Reject suspiciously small binary files
  const isBinary = blob.type.includes('epub') || blob.type.includes('pdf') ||
    externalUrl.toLowerCase().includes('.epub') || externalUrl.toLowerCase().includes('.pdf')
  if (isBinary && blob.size < 1024) {
    throw new Error('Source file appears empty or broken — try another edition')
  }

  const objectUrl = URL.createObjectURL(blob)
  const entry: CacheEntry = { blob, objectUrl }
  blobCache[externalUrl] = entry
  return entry
}

/**
 * Get or lazily compute the ArrayBuffer for an already-cached blob.
 * epubjs requires ArrayBuffer input (not a blob URL).
 */
export async function fetchBookArrayBuffer(externalUrl: string, bustCache = false): Promise<ArrayBuffer> {
  const entry = await fetchBookBlob(externalUrl, bustCache)
  if (!entry.arrayBuffer) {
    entry.arrayBuffer = await entry.blob.arrayBuffer()
  }
  return entry.arrayBuffer
}

/** Invalidate the cache for a URL (used on retry) */
export function bustBlobCache(externalUrl: string): void {
  const entry = blobCache[externalUrl]
  if (entry) { URL.revokeObjectURL(entry.objectUrl); delete blobCache[externalUrl] }
}

/**
 * Force-save a file to the device Downloads folder.
 * Uses the shared fetchBookBlob so it's always in sync with the reader.
 */
export async function downloadFile(
  externalUrl: string,
  title: string,
  setLoading?: (v: boolean) => void,
): Promise<Blob | null> {
  setLoading?.(true)
  const toastId = toast.loading('Downloading…')

  try {
    const { blob } = await fetchBookBlob(externalUrl)
    const ext      = getExtension(externalUrl, blob.type)
    const filename = `${slugify(title)}${ext}`

    const objectUrl = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = objectUrl; a.download = filename
    document.body.appendChild(a); a.click()
    document.body.removeChild(a); URL.revokeObjectURL(objectUrl)

    toast.success(`"${title}" downloaded to your device.`, { id: toastId })
    setLoading?.(false)
    return blob
  } catch (err: any) {
    console.error('[download]', err.message)
    toast(err.message.includes('freely available')
      ? err.message
      : `Opening in browser — use your browser's save option if it doesn't download automatically.`,
      { id: toastId, icon: '⚠️', duration: 5000 }
    )
    if (!err.message.includes('freely available')) {
      window.open(externalUrl, '_blank', 'noopener,noreferrer')
    }
    setLoading?.(false)
    return null
  }
}
