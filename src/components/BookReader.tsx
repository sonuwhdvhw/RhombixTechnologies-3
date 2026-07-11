/**
 * BookReader — full-screen in-app reader.
 * Uses the SAME fetchBookBlob / fetchBookArrayBuffer as the Download button.
 * Supports: plain text (paginated), PDF (react-pdf), EPUB (epubjs + ArrayBuffer).
 */
import React, { useEffect, useState, useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  X, ChevronLeft, ChevronRight, Sun, Moon,
  Minus, Plus, Download, Loader2, AlertTriangle, RefreshCw,
} from 'lucide-react'
import {
  downloadFile, fetchBookBlob, fetchBookArrayBuffer, bustBlobCache,
} from '@/lib/download'
import { readingProgressApi } from '@/lib/readingProgress'
import { useAuth } from '@/hooks/useAuth'

// ─── Types ────────────────────────────────────────────────────────────────────
export type ReaderFormat = 'epub' | 'pdf' | 'txt'

export interface ReaderBook {
  id: string
  title: string
  author?: string
  url: string
  format: ReaderFormat
  archiveId?: string    // Internet Archive identifier — used for txt fallback
}

/** Build djvu.txt fallback URL */
function buildArchiveTxtUrl(id: string) {
  return `https://archive.org/download/${id}/${id}_djvu.txt`
}

// ─── Shared error/fallback UI ─────────────────────────────────────────────────
const ReaderError: React.FC<{
  message: string; onRetry?: () => void; book: ReaderBook
  isFetchError?: boolean
}> = ({ message, onRetry, book, isFetchError = true }) => {
  const [downloading, setDownloading] = useState(false)
  return (
    <div className="flex-1 flex flex-col items-center justify-center gap-4 p-8 text-center">
      <div className="p-5 rounded-2xl border max-w-md" style={{ background: 'rgba(166,48,76,0.12)', borderColor: 'rgba(166,48,76,0.25)' }}>
        <AlertTriangle size={32} className="text-rose-400 mx-auto mb-3" />
        <p className="text-slate-200 font-semibold text-sm mb-1">{message}</p>
        <p className="text-slate-500 text-xs">
          {isFetchError
            ? 'This book could not be retrieved from its source.'
            : 'The file was fetched but could not be displayed by the reader.'}
        </p>
      </div>
      <div className="flex flex-wrap gap-3 justify-center">
        {onRetry && (
          <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }} onClick={onRetry}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold
              bg-gilt-500/20 text-gilt-300 border border-gilt-500/30 hover:bg-gilt-500/30 transition-all">
            <RefreshCw size={14} /> Try Again
          </motion.button>
        )}
        <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
          disabled={downloading}
          onClick={() => downloadFile(book.url, book.title, setDownloading)}
          className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold
            bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/30 transition-all disabled:opacity-50">
          {downloading ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
          {downloading ? 'Downloading…' : isFetchError ? 'Download Instead' : 'Save Raw File'}
        </motion.button>
      </div>
    </div>
  )
}

// ─── Text Reader ──────────────────────────────────────────────────────────────
const CHARS_PER_PAGE = 2800

function paginateText(text: string): string[] {
  const paras = text.split(/\n{2,}/).filter(p => p.trim())
  const pages: string[] = []
  let cur = ''
  for (const p of paras) {
    if ((cur + p).length > CHARS_PER_PAGE && cur) { pages.push(cur.trim()); cur = p + '\n\n' }
    else cur += p + '\n\n'
  }
  if (cur.trim()) pages.push(cur.trim())
  return pages.length ? pages : ['(No readable content found)']
}

const TextReader: React.FC<{
  url: string; fontSize: number; paperMode: boolean
  initialPage: number; onProgress: (page: number, total: number) => void
  book: ReaderBook
}> = ({ url, fontSize, paperMode, initialPage, onProgress, book }) => {
  const [pages, setPages] = useState<string[]>([])
  const [page, setPage] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [retryKey, setRetryKey] = useState(0)
  const contentRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setLoading(true); setError('')
    if (retryKey > 0) bustBlobCache(url)
    fetchBookBlob(url)
      .then(({ blob }) => blob.text())
      .then(text => {
        const pg = paginateText(text)
        setPages(pg)
        setPage(Math.min(initialPage, Math.max(0, pg.length - 1)))
        setLoading(false)
      })
      .catch(e => { console.error('[text-reader]', e.message); setError(e.message); setLoading(false) })
  }, [url, retryKey])

  useEffect(() => {
    if (pages.length) onProgress(page, pages.length)
    contentRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
  }, [page, pages.length])

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') setPage(p => Math.min(p + 1, pages.length - 1))
      if (e.key === 'ArrowLeft'  || e.key === 'ArrowUp')   setPage(p => Math.max(p - 1, 0))
    }
    window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h)
  }, [pages.length])

  if (loading) return <div className="flex-1 flex items-center justify-center"><Loader2 size={32} className="animate-spin" /></div>
  if (error)   return <ReaderError message={error} book={book} onRetry={() => setRetryKey(k => k + 1)} />

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <div ref={contentRef} className="flex-1 overflow-y-auto px-6 py-8 md:px-16 md:py-12 max-w-3xl mx-auto w-full">
        <AnimatePresence mode="wait">
          <motion.div key={page}
            initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.2 }}
            className={`whitespace-pre-wrap leading-relaxed ${paperMode ? 'text-slate-800' : 'text-slate-200'}`}
            style={{ fontSize: `${fontSize}px` }}>
            {pages[page]}
          </motion.div>
        </AnimatePresence>
      </div>
      <div className={`flex items-center justify-between px-6 py-3 border-t ${paperMode ? 'border-slate-300' : 'border-white/10'}`}>
        <motion.button whileTap={{ scale: 0.9 }} onClick={() => setPage(p => Math.max(p - 1, 0))}
          disabled={page === 0} className="p-2 rounded-xl disabled:opacity-30 hover:bg-white/10 transition-all">
          <ChevronLeft size={20} />
        </motion.button>
        <span className={`text-sm ${paperMode ? 'text-slate-600' : 'text-slate-400'}`}>
          Page {page + 1} of {pages.length}
        </span>
        <motion.button whileTap={{ scale: 0.9 }} onClick={() => setPage(p => Math.min(p + 1, pages.length - 1))}
          disabled={page === pages.length - 1} className="p-2 rounded-xl disabled:opacity-30 hover:bg-white/10 transition-all">
          <ChevronRight size={20} />
        </motion.button>
      </div>
    </div>
  )
}

// ─── PDF Reader ───────────────────────────────────────────────────────────────
const PDFReader: React.FC<{
  url: string; fontSize: number; paperMode: boolean
  initialPage: number; onProgress: (page: number, total: number) => void
  book: ReaderBook
}> = ({ url, paperMode, initialPage, onProgress, book }) => {
  const [PDFMod, setPDFMod] = useState<any>(null)
  const [objectUrl, setObjectUrl] = useState<string | null>(null)
  const [numPages, setNumPages] = useState(0)
  const [pageNum, setPageNum] = useState(initialPage || 1)
  const [loading, setLoading] = useState(true)
  const [fetchErr, setFetchErr] = useState('')
  const [retryKey, setRetryKey] = useState(0)

  // Lazy-load react-pdf once
  useEffect(() => {
    import('react-pdf').then(m => {
      m.pdfjs.GlobalWorkerOptions.workerSrc =
        `//unpkg.com/pdfjs-dist@${m.pdfjs.version}/build/pdf.worker.min.js`
      setPDFMod(m)
    })
  }, [])

  // Fetch via shared proxy — same as Download
  useEffect(() => {
    setLoading(true); setFetchErr('')
    if (retryKey > 0) bustBlobCache(url)
    fetchBookBlob(url)
      .then(({ objectUrl: ou }) => { setObjectUrl(ou); setLoading(false) })
      .catch(e => { console.error('[pdf-reader fetch]', e.message); setFetchErr(e.message); setLoading(false) })
  }, [url, retryKey])

  useEffect(() => { if (numPages) onProgress(pageNum, numPages) }, [pageNum, numPages])
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') setPageNum(p => Math.min(p + 1, numPages))
      if (e.key === 'ArrowLeft')  setPageNum(p => Math.max(p - 1, 1))
    }
    window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h)
  }, [numPages])

  if (loading || !PDFMod) return <div className="flex-1 flex items-center justify-center"><Loader2 size={32} className="animate-spin" /></div>
  if (fetchErr) return <ReaderError message={fetchErr} book={book} onRetry={() => setRetryKey(k => k + 1)} isFetchError />

  const { Document, Page } = PDFMod
  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <div className="flex-1 overflow-auto flex items-start justify-center p-4">
        <Document file={objectUrl}
          onLoadSuccess={({ numPages: n }: any) => { setNumPages(n); setPageNum(Math.min(initialPage || 1, n)) }}
          loading={<Loader2 size={24} className="animate-spin mt-16" />}
          error={
            <ReaderError message="PDF loaded but could not be displayed"
              book={book} onRetry={() => setRetryKey(k => k + 1)} isFetchError={false} />
          }>
          <Page pageNumber={pageNum} renderTextLayer={false} renderAnnotationLayer={false}
            className="shadow-2xl rounded-lg overflow-hidden"
            width={Math.min(720, window.innerWidth - 48)} />
        </Document>
      </div>
      <div className={`flex items-center justify-between px-6 py-3 border-t ${paperMode ? 'border-slate-300' : 'border-white/10'}`}>
        <motion.button whileTap={{ scale: 0.9 }} onClick={() => setPageNum(p => Math.max(p - 1, 1))} disabled={pageNum <= 1}
          className="p-2 rounded-xl disabled:opacity-30 hover:bg-white/10 transition-all"><ChevronLeft size={20} /></motion.button>
        <div className="flex items-center gap-3">
          <input type="number" min={1} max={numPages} value={pageNum}
            onChange={e => setPageNum(Math.min(Math.max(1, +e.target.value), numPages))}
            className="w-16 text-center input-field py-1 text-sm" />
          <span className={`text-sm ${paperMode ? 'text-slate-600' : 'text-slate-400'}`}>/ {numPages}</span>
        </div>
        <motion.button whileTap={{ scale: 0.9 }} onClick={() => setPageNum(p => Math.min(p + 1, numPages))} disabled={pageNum >= numPages}
          className="p-2 rounded-xl disabled:opacity-30 hover:bg-white/10 transition-all"><ChevronRight size={20} /></motion.button>
      </div>
    </div>
  )
}

// ─── EPUB Reader (passes ArrayBuffer directly — epubjs requirement) ───────────
const EpubReader: React.FC<{
  url: string; fontSize: number; paperMode: boolean
  initialLocation: string; onProgress: (loc: string, pct: number) => void
  book: ReaderBook
}> = ({ url, paperMode, fontSize, initialLocation, onProgress, book }) => {
  const containerRef = useRef<HTMLDivElement>(null)
  const [loading, setLoading] = useState(true)
  const [fetchErr, setFetchErr] = useState('')       // error during fetch
  const [renderErr, setRenderErr] = useState('')     // error during epub parse/render
  const [txtFallbackUrl, setTxtFallbackUrl] = useState<string | null>(null)
  const [retryKey, setRetryKey] = useState(0)
  const bookRef = useRef<any>(null)
  const renditionRef = useRef<any>(null)

  useEffect(() => {
    let cancelled = false
    const init = async () => {
      setLoading(true); setFetchErr(''); setRenderErr('')
      if (retryKey > 0) bustBlobCache(url)

      // Step 1: fetch (same path as Download button)
      let arrayBuffer: ArrayBuffer
      try {
        arrayBuffer = await fetchBookArrayBuffer(url)
      } catch (e: any) {
        console.error('[epub fetch]', e.message)
        if (!cancelled) { setFetchErr(e.message); setLoading(false) }
        return
      }
      if (cancelled) return

      // Step 2: parse + render with epubjs
      try {
        const ePub = (await import('epubjs')).default
        // Pass ArrayBuffer directly — NOT a blob:// URL
        const epubBook = ePub(arrayBuffer)
        bookRef.current = epubBook

        await epubBook.ready.catch((e: any) => { throw new Error(`EPUB parse failed: ${e.message}`) })

        const rendition = epubBook.renderTo(containerRef.current!, {
          width: '100%', height: '100%', flow: 'paginated',
        })
        renditionRef.current = rendition

        rendition.themes.register('dark', {
          body: { background: '#0d1526 !important', color: '#e2e8f0 !important',
            'font-size': `${fontSize}px !important`, 'line-height': '1.8 !important' },
        })
        rendition.themes.register('light', {
          body: { background: '#f5f0e8 !important', color: '#1a1a1a !important',
            'font-size': `${fontSize}px !important`, 'line-height': '1.8 !important' },
        })
        rendition.themes.select(paperMode ? 'light' : 'dark')
        rendition.on('relocated', (loc: any) => {
          onProgress(loc?.start?.cfi || '', Math.round((loc?.start?.percentage || 0) * 100))
        })

        await rendition.display(initialLocation || undefined)
          .catch((e: any) => { throw new Error(`EPUB render failed: ${e.message}`) })

        if (!cancelled) setLoading(false)
      } catch (e: any) {
        if (cancelled) return
        console.error('[epub render]', e.message)
        // Auto-fallback to plain-text for Archive.org items
        if (book.archiveId) {
          console.log('[epub] falling back to txt:', book.archiveId)
          setTxtFallbackUrl(buildArchiveTxtUrl(book.archiveId))
          setLoading(false)
        } else {
          setRenderErr(`File downloaded but couldn't be displayed — you can save it to your device`)
          setLoading(false)
        }
      }
    }

    init()
    return () => {
      cancelled = true
      renditionRef.current?.destroy?.()
      bookRef.current?.destroy?.()
    }
  }, [url, retryKey])

  useEffect(() => { renditionRef.current?.themes?.select(paperMode ? 'light' : 'dark') }, [paperMode])
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') renditionRef.current?.next()
      if (e.key === 'ArrowLeft')  renditionRef.current?.prev()
    }
    window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h)
  }, [])

  // txt auto-fallback
  if (txtFallbackUrl) return (
    <>
      <div className="px-4 py-2 border-b text-xs text-center flex-shrink-0" style={{ background: 'rgba(201,162,75,0.08)', borderColor: 'rgba(201,162,75,0.16)', color: '#E0C27A' }}>
        EPUB unavailable — showing plain-text version
      </div>
      <TextReader url={txtFallbackUrl} fontSize={fontSize} paperMode={paperMode}
        initialPage={0} onProgress={(p, t) => onProgress(String(p), Math.round(p / t * 100))}
        book={book} />
    </>
  )

  if (fetchErr)  return <ReaderError message={fetchErr}  book={book} onRetry={() => setRetryKey(k => k + 1)} isFetchError />
  if (renderErr) return <ReaderError message={renderErr} book={book} onRetry={() => setRetryKey(k => k + 1)} isFetchError={false} />

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {loading && <div className="flex-1 flex items-center justify-center"><Loader2 size={32} className="animate-spin" /></div>}
      <div ref={containerRef} className={`flex-1 ${loading ? 'hidden' : 'block'}`} />
      {!loading && (
        <div className={`flex items-center justify-between px-6 py-3 border-t ${paperMode ? 'border-slate-300' : 'border-white/10'}`}>
          <motion.button whileTap={{ scale: 0.9 }} onClick={() => renditionRef.current?.prev()}
            className="p-2 rounded-xl hover:bg-white/10 transition-all"><ChevronLeft size={20} /></motion.button>
          <span className="text-xs text-slate-500">← → or click sides to navigate</span>
          <motion.button whileTap={{ scale: 0.9 }} onClick={() => renditionRef.current?.next()}
            className="p-2 rounded-xl hover:bg-white/10 transition-all"><ChevronRight size={20} /></motion.button>
        </div>
      )}
    </div>
  )
}

// ─── Main BookReader Modal ────────────────────────────────────────────────────
interface BookReaderProps { book: ReaderBook; onClose: () => void }

export const BookReader: React.FC<BookReaderProps> = ({ book, onClose }) => {
  const { user } = useAuth()
  const [paperMode, setPaperMode] = useState(false)
  const [fontSize, setFontSize] = useState(16)
  const [downloading, setDownloading] = useState(false)
  const [progress, setProgress] = useState({ page: 1, total: 1, pct: 0 })
  const [epubLocation, setEpubLocation] = useState('')
  const [initDone, setInitDone] = useState(false)
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (!user) { setInitDone(true); return }
    readingProgressApi.get(user.id, book.id).then(saved => {
      if (saved) { setEpubLocation(saved.location); setProgress(p => ({ ...p, pct: saved.percent_read })) }
      setInitDone(true)
    })
  }, [user, book.id])

  const saveProgress = useCallback((location: string, pct: number) => {
    if (!user || !book.id || book.id.startsWith('ext-')) return
    if (saveTimer.current) clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(() => {
      readingProgressApi.upsert({ user_id: user.id, book_id: book.id, location, percent_read: pct })
    }, 2000)
  }, [user, book.id])

  const handleTextProgress = useCallback((page: number, total: number) => {
    const pct = total > 0 ? Math.round((page / total) * 100) : 0
    setProgress({ page, total, pct }); saveProgress(String(page), pct)
  }, [saveProgress])

  const handleEpubProgress = useCallback((loc: string, pct: number) => {
    setEpubLocation(loc); setProgress(p => ({ ...p, pct })); saveProgress(loc, pct)
  }, [saveProgress])

  const initialPage = Number(epubLocation) || 0
  const bg     = paperMode ? 'bg-[#f5f0e8]' : 'bg-[#0d1526]'
  const text   = paperMode ? 'text-slate-800' : 'text-slate-200'
  const border = paperMode ? 'border-slate-300' : 'border-white/[0.07]'

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className={`fixed inset-0 z-[100] flex flex-col ${bg} ${text}`}>

      {/* Top bar */}
      <div className={`flex items-center justify-between px-4 py-3 border-b ${border} flex-shrink-0`}>
        <div className="flex items-center gap-3 min-w-0">
          <button onClick={onClose}
            className="p-2 rounded-xl transition-all flex-shrink-0"
            style={{ background: 'rgba(74,37,69,0.08)', color: 'var(--ink-text)' }}
            onMouseEnter={e => (e.currentTarget.style.background = 'rgba(74,37,69,0.15)')}
            onMouseLeave={e => (e.currentTarget.style.background = 'rgba(74,37,69,0.08)')}>
            <X size={18} />
          </button>
          <div className="min-w-0">
            <p className="font-bold text-sm truncate">{book.title}</p>
            {book.author && <p className={`text-xs ${paperMode ? 'text-slate-500' : 'text-slate-400'} truncate`}>{book.author}</p>}
          </div>
        </div>
        <div className="flex items-center gap-1 flex-shrink-0">
          <button onClick={() => setFontSize(f => Math.max(12, f - 1))} className="p-2 rounded-xl hover:bg-white/10 transition-all"><Minus size={14} /></button>
          <span className="text-xs w-8 text-center">{fontSize}</span>
          <button onClick={() => setFontSize(f => Math.min(28, f + 1))} className="p-2 rounded-xl hover:bg-white/10 transition-all"><Plus size={14} /></button>
          <button onClick={() => setPaperMode(m => !m)} className="p-2 rounded-xl hover:bg-white/10 transition-all ml-1">
            {paperMode ? <Moon size={16} /> : <Sun size={16} />}
          </button>
          <motion.button whileTap={{ scale: 0.9 }}
            onClick={() => downloadFile(book.url, book.title, setDownloading)}
            disabled={downloading}
            className="ml-1 flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold
              bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/30 transition-all disabled:opacity-50">
            {downloading ? <Loader2 size={12} className="animate-spin" /> : <Download size={12} />}
            {downloading ? 'Saving…' : 'Download'}
          </motion.button>
        </div>
      </div>

      {/* Progress bar */}
      <div className="h-0.5 flex-shrink-0" style={{ background: paperMode ? 'rgba(74,37,69,0.08)' : 'rgba(74,37,69,0.08)' }}>
        <motion.div className="h-full"
          style={{ background: 'linear-gradient(90deg, #4A2545, #2E5EFF, #00B8A9)' }}
          animate={{ width: `${progress.pct}%` }} transition={{ duration: 0.5 }} />
      </div>

      {/* Reader */}
      {!initDone ? (
        <div className="flex-1 flex items-center justify-center">
          <Loader2 size={32} className="animate-spin" style={{ color: '#C9A24B' }} />
        </div>
      ) : book.format === 'txt' ? (
        <TextReader url={book.url} fontSize={fontSize} paperMode={paperMode}
          initialPage={initialPage} onProgress={handleTextProgress} book={book} />
      ) : book.format === 'pdf' ? (
        <PDFReader url={book.url} fontSize={fontSize} paperMode={paperMode}
          initialPage={initialPage} onProgress={handleTextProgress} book={book} />
      ) : (
        <EpubReader url={book.url} fontSize={fontSize} paperMode={paperMode}
          initialLocation={epubLocation} onProgress={handleEpubProgress} book={book} />
      )}

      {/* Bottom bar */}
      <div className={`flex items-center justify-between px-6 py-2 text-xs flex-shrink-0 border-t`}
        style={{ color: 'var(--ink-muted)', borderColor: paperMode ? 'rgba(74,37,69,0.10)' : 'rgba(74,37,69,0.10)' }}>
        <span>{progress.pct}% read</span>
        {progress.pct > 0 && !book.id.startsWith('ext-') && <span style={{ color: '#4A2545' }}>Progress saved ✓</span>}
      </div>
    </motion.div>
  )
}

