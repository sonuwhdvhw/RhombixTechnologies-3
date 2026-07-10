import React, { useState, useCallback, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, X, Download, BookOpen, Globe, Loader2, BookMarked, Play, ChevronRight } from 'lucide-react'
import { useDebounce } from '@/hooks/useDebounce'
import { useAuth } from '@/hooks/useAuth'
import { booksApi, borrowApi } from '@/lib/api'
import { getGenreStyle } from '@/lib/constants'
import { downloadFile, detectFormat } from '@/lib/download'
import { staggerContainer, staggerItem, fadeInUp } from '@/animations/variants'
import { EmptyState } from '@/components/ui/EmptyState'
import { BookReader } from '@/components/BookReader'
import type { OpenLibraryBook, GutenbergBook } from '@/types'
import toast from 'react-hot-toast'

const COVERS_BASE = 'https://covers.openlibrary.org/b/id'
const getCoverUrl = (id?: number) => id ? `${COVERS_BASE}/${id}-L.jpg` : null

// ─── Session cache ──────────────────────────────────────────────────────────
const shelfCache: Record<string, any[]> = {}

// ─── Types ──────────────────────────────────────────────────────────────────
interface FreeResult {
  found: boolean; downloadUrl?: string
  format?: 'epub'|'pdf'|'txt'; source?: 'gutenberg'|'archive'; archiveId?: string
}
interface ShelfBook {
  title: string; author: string; coverUrl?: string
  downloadUrl: string; format: 'epub'|'pdf'|'txt'
  archiveId?: string; gutenbergId?: number
}

// ─── Gutenberg free check ───────────────────────────────────────────────────
async function checkGutenberg(title: string): Promise<FreeResult> {
  try {
    const data = await fetch(`https://gutendex.com/books?search=${encodeURIComponent(title)}`).then(r=>r.json())
    const b: GutenbergBook = data.results?.[0]
    if (!b) return { found: false }
    const f = b.formats || {}
    const url = f['application/pdf']||f['application/epub+zip']||f['text/plain; charset=utf-8']||f['text/plain']
    if (!url) return { found: false }
    return { found: true, downloadUrl: url, format: detectFormat(url), source: 'gutenberg' }
  } catch { return { found: false } }
}

// ─── Archive restriction check ──────────────────────────────────────────────
const RESTRICTED = new Set(['inlibrary','printdisabled','lendinglibrary','borrowable'])
const metaCache: Record<string,{isRestricted:boolean;files:any[];metadata:any}> = {}

async function fetchArchiveMeta(id: string) {
  if (metaCache[id]) return metaCache[id]
  const d = await fetch(`https://archive.org/metadata/${id}`).then(r=>r.json())
  const md = d?.metadata||{}; const files:any[] = d?.files||[]
  const cols:string[] = Array.isArray(md.collection)?md.collection:md.collection?[md.collection]:[]
  const result = {
    isRestricted: md['access-restricted-item']==='true'||cols.some(c=>RESTRICTED.has(c.toLowerCase())),
    files, metadata: md
  }
  metaCache[id] = result; return result
}

async function checkArchive(title: string): Promise<FreeResult> {
  try {
    const d = await fetch(`https://archive.org/advancedsearch.php?q=${encodeURIComponent(title)}+AND+mediatype:texts&fl[]=identifier,title,creator&rows=5&output=json`).then(r=>r.json())
    const item = d?.response?.docs?.[0]
    if (!item?.identifier) return { found: false }
    const { isRestricted, files } = await fetchArchiveMeta(item.identifier)
    if (isRestricted) return { found: false }
    const f = files.find((f:any)=>f.name?.endsWith('.epub'))||files.find((f:any)=>f.name?.endsWith('.pdf')&&!f.name.includes('_text'))||files.find((f:any)=>f.name?.endsWith('_djvu.txt')||f.name?.endsWith('.txt'))
    const url = f?`https://archive.org/download/${item.identifier}/${f.name}`:`https://archive.org/download/${item.identifier}/${item.identifier}_djvu.txt`
    return { found: true, downloadUrl: url, format: detectFormat(url), source: 'archive', archiveId: item.identifier }
  } catch { return { found: false } }
}

async function checkFreeSource(title: string): Promise<FreeResult> {
  const g = await checkGutenberg(title); return g.found ? g : checkArchive(title)
}

// ─── Shelf fetchers ─────────────────────────────────────────────────────────
async function fetchGutenbergShelf(q: string, limit=18): Promise<ShelfBook[]> {
  if (shelfCache[q]) return shelfCache[q]
  try {
    const data = await fetch(`https://gutendex.com/books?${q}&languages=en`).then(r=>r.json())
    const books = (data.results||[]).slice(0,limit).map((b:any)=>{
      const f=b.formats||{}
      const url=f['application/pdf']||f['application/epub+zip']||f['text/plain; charset=utf-8']||f['text/plain']||''
      return { title:b.title, author:b.authors?.[0]?.name||'Unknown', coverUrl:f['image/jpeg']||undefined, downloadUrl:url, format:detectFormat(url), gutenbergId:b.id }
    }).filter((b:ShelfBook)=>b.downloadUrl)
    shelfCache[q]=books; return books
  } catch { return [] }
}

async function fetchArchiveShelf(q: string, limit=18): Promise<ShelfBook[]> {
  const key=`arc:${q}`; if (shelfCache[key]) return shelfCache[key]
  try {
    const d = await fetch(`https://archive.org/advancedsearch.php?q=${encodeURIComponent(q)}+AND+mediatype:texts&fl[]=identifier,title,creator&sort[]=downloads+desc&rows=50&output=json`).then(r=>r.json())
    const docs:any[] = d.response?.docs||[]; const out:ShelfBook[] = []
    for (const doc of docs) {
      if (out.length>=limit) break
      try {
        const { isRestricted, files } = await fetchArchiveMeta(doc.identifier)
        if (isRestricted) continue
        const f=files.find((f:any)=>f.name?.endsWith('.epub'))||files.find((f:any)=>f.name?.endsWith('.pdf')&&!f.name.includes('_text'))||files.find((f:any)=>f.name?.endsWith('_djvu.txt'))
        const url=f?`https://archive.org/download/${doc.identifier}/${f.name}`:`https://archive.org/download/${doc.identifier}/${doc.identifier}_djvu.txt`
        out.push({ title:doc.title||'Unknown', author:doc.creator||'Unknown', coverUrl:`https://archive.org/services/img/${doc.identifier}`, downloadUrl:url, format:detectFormat(url), archiveId:doc.identifier })
      } catch { continue }
    }
    shelfCache[key]=out; return out
  } catch { return [] }
}

// ─── Shelf card with Read / Download / Borrow actions ───────────────────────
const ShelfCard: React.FC<{
  book: ShelfBook
  onRead:(b:ShelfBook)=>void
  onBorrow:(b:ShelfBook)=>void
  accentClass?:string
}> = ({ book, onRead, onBorrow, accentClass='from-violet-700/50 to-violet-900' }) => {
  const [dl, setDl] = useState(false)
  const [imgErr, setImgErr] = useState(false)
  return (
    <div className="flex-shrink-0 w-32 group">
      <div className={`relative h-44 rounded-xl overflow-hidden mb-2 border border-gilt-500/10 group-hover:border-gilt-500/30 transition-all bg-gradient-to-br ${accentClass}`}>
        {book.coverUrl && !imgErr
          ? <img src={book.coverUrl} alt={book.title} className="w-full h-full object-cover opacity-90 group-hover:scale-105 transition-transform duration-500" onError={()=>setImgErr(true)} />
          : <div className="w-full h-full flex items-center justify-center"><BookOpen size={28} className="text-white/30"/></div>}
        {/* 3-icon action bar — hover on desktop, always visible on mobile */}
        <div className="absolute inset-x-0 bottom-0 p-1.5 flex gap-1 bg-gradient-to-t from-black/80 via-black/40 to-transparent opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity duration-200">
          <motion.button whileTap={{scale:0.9}} title="Read"
            onClick={e=>{e.stopPropagation();onRead(book)}}
            className="flex-1 flex items-center justify-center py-1.5 rounded-lg bg-gilt-500/80 hover:bg-gilt-500 text-ink-950 backdrop-blur-sm transition-all">
            <Play size={11}/>
          </motion.button>
          <motion.button whileTap={{scale:0.9}} title="Download" disabled={dl}
            onClick={e=>{e.stopPropagation();downloadFile(book.downloadUrl,book.title,setDl)}}
            className="flex-1 flex items-center justify-center py-1.5 rounded-lg bg-emerald-500/80 hover:bg-emerald-500 text-white backdrop-blur-sm transition-all disabled:opacity-50">
            {dl?<Loader2 size={11} className="animate-spin"/>:<Download size={11}/>}
          </motion.button>
          <motion.button whileTap={{scale:0.9}} title="Borrow"
            onClick={e=>{e.stopPropagation();onBorrow(book)}}
            className="flex-1 flex items-center justify-center py-1.5 rounded-lg bg-sapphire-500/80 hover:bg-sapphire-500 text-white backdrop-blur-sm transition-all">
            <BookMarked size={11}/>
          </motion.button>
        </div>
      </div>
      <p className="text-xs font-semibold line-clamp-2 leading-tight px-0.5" style={{ color: 'var(--text-primary)' }}>{book.title}</p>
      <p className="text-[10px] truncate px-0.5 mt-0.5" style={{ color: 'var(--text-muted)' }}>{book.author}</p>
    </div>
  )
}

// ─── Global shelf definitions ────────────────────────────────────────────────
interface ShelfDef { label:string; icon:string; source:'gutenberg'|'archive'; query:string; accentClass:string }
const GLOBAL_SHELVES: ShelfDef[] = [
  { label:'Classic Fiction',            icon:'📖', source:'gutenberg', query:'topic=fiction&sort=popular',              accentClass:'from-violet-700/50 to-violet-900' },
  { label:'Poetry',                     icon:'🌸', source:'gutenberg', query:'topic=poetry&sort=popular',               accentClass:'from-rose-600/40 to-rose-900' },
  { label:'Philosophy & Ideas',         icon:'🧠', source:'gutenberg', query:'topic=philosophy&sort=popular',           accentClass:'from-indigo-600/40 to-indigo-900' },
  { label:'Science & Nature',           icon:'🔬', source:'gutenberg', query:'topic=science&sort=popular',              accentClass:'from-cyan-600/40 to-cyan-900' },
  { label:'History & Biography',        icon:'🏛️', source:'gutenberg', query:'topic=history&sort=popular',              accentClass:'from-amber-600/40 to-amber-900' },
  { label:"Children's Classics",        icon:'🧸', source:'gutenberg', query:"topic=children%27s+literature&sort=popular", accentClass:'from-yellow-600/40 to-yellow-900' },
  { label:'Mystery & Detective',        icon:'🔍', source:'gutenberg', query:'topic=mystery+fiction&sort=popular',      accentClass:'from-slate-600/60 to-slate-900' },
  { label:'Arabic & Islamic Lit.',      icon:'🕌', source:'archive',   query:'Arabic Islamic literature classical',     accentClass:'from-emerald-700/40 to-emerald-900' },
  { label:'Persian & South Asian',      icon:'🏺', source:'archive',   query:'Persian Farsi classical literature',      accentClass:'from-orange-600/40 to-orange-900' },
  { label:'World Poetry in Translation',icon:'🌍', source:'archive',   query:'world poetry translation multilingual',   accentClass:'from-pink-600/40 to-pink-900' },
]

// ─── Lazy global shelf (IntersectionObserver) ────────────────────────────────
const GlobalShelf: React.FC<{
  shelf: ShelfDef
  onRead:(b:ShelfBook)=>void
  onBorrow:(b:ShelfBook)=>void
}> = ({ shelf, onRead, onBorrow }) => {
  const [books, setBooks] = useState<ShelfBook[]>([])
  const [loading, setLoading] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const SHOW = 10

  useEffect(() => {
    const el = ref.current; if (!el) return
    const obs = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !loaded) {
        setLoading(true)
        const fn = shelf.source==='gutenberg' ? fetchGutenbergShelf(shelf.query) : fetchArchiveShelf(shelf.query)
        fn.then(b=>{ setBooks(b); setLoaded(true); setLoading(false) }).catch(()=>setLoading(false))
        obs.disconnect()
      }
    }, { rootMargin:'200px' })
    obs.observe(el); return ()=>obs.disconnect()
  }, [loaded, shelf.query, shelf.source])

  const visible = expanded ? books : books.slice(0, SHOW)

  return (
    <div ref={ref} className="glass-card p-5 border border-gilt-500/10">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <span className="text-2xl">{shelf.icon}</span>
          <div>
            <h3 className="font-bold" style={{ color: 'var(--text-primary)' }}>{shelf.label}</h3>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{shelf.source==='gutenberg'?'Project Gutenberg · Public Domain':'Internet Archive · Public Domain'}</p>
          </div>
        </div>
        {books.length>SHOW && (
          <button onClick={()=>setExpanded(e=>!e)} className="text-xs font-semibold flex items-center gap-1" style={{ color: '#E0C27A' }}>
            {expanded?'Show less':`See all ${books.length}`}
            <ChevronRight size={12} className={`transition-transform ${expanded?'rotate-90':''}`}/>
          </button>
        )}
      </div>
      {loading ? (
        <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
          {Array.from({length:8}).map((_,i)=>(
            <div key={i} className="w-32 flex-shrink-0 space-y-2">
              <div className="h-44 rounded-xl bg-white/[0.04] animate-pulse"/>
              <div className="h-3 bg-white/[0.04] rounded animate-pulse"/>
              <div className="h-3 bg-white/[0.04] rounded w-2/3 animate-pulse"/>
            </div>
          ))}
        </div>
      ) : loaded && books.length===0 ? (
        <p className="text-sm py-4 text-center" style={{ color: 'var(--text-muted)' }}>No public-domain books found.</p>
      ) : (
        <div className={expanded?'grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-3':'flex gap-3 overflow-x-auto pb-2 scrollbar-hide'}>
          {visible.map((book,i)=>(
            <ShelfCard key={book.gutenbergId||book.archiveId||i} book={book} onRead={onRead} onBorrow={onBorrow} accentClass={shelf.accentClass}/>
          ))}
        </div>
      )}
    </div>
  )
}

// ─── Quran Card ──────────────────────────────────────────────────────────────
const QuranCard: React.FC<{onOpen:()=>void}> = ({onOpen}) => (
  <motion.div initial={{opacity:0,y:20}} animate={{opacity:1,y:0}}
    className="glass-card p-5 border border-gilt-500/20 hover:border-gilt-500/40 hover:shadow-[0_0_24px_rgba(201,162,75,0.18)] transition-all duration-300 cursor-pointer"
    onClick={onOpen}>
    <div className="flex items-center gap-4">
      <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-gilt-500 to-emerald-600 flex items-center justify-center shadow-[0_0_16px_rgba(201,162,75,0.22)] flex-shrink-0 text-2xl">📖</div>
      <div className="flex-1">
        <div className="flex items-center gap-2 mb-1">
          <h3 className="font-black text-lg" style={{ color: 'var(--text-primary)' }}>Holy Quran</h3>
          <span className="badge bg-gilt-500/20 text-gilt-300 border border-gilt-500/30 text-xs">Always Free</span>
          <span className="badge bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs">In-App Reader</span>
        </div>
        <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>Arabic + English + Urdu · 114 Surahs · Progress saved</p>
      </div>
      <motion.button whileHover={{scale:1.05}} whileTap={{scale:0.95}} className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold bg-gilt-500/20 text-gilt-300 border border-gilt-500/30 hover:bg-gilt-500/30 transition-all flex-shrink-0">
        <Play size={14}/> Read Now
      </motion.button>
    </div>
  </motion.div>
)

// ─── Quran Reader ────────────────────────────────────────────────────────────
const QURAN_EDITIONS = [
  {key:'quran-uthmani',label:'Arabic (Uthmani)'},{key:'en.sahih',label:"English (Sahih Int'l)"},{key:'ur.jalandhry',label:'Urdu (Jalandhry)'},
]
interface QVerse{number:number;text:string;numberInSurah:number}
interface QSurah{number:number;name:string;englishName:string;numberOfAyahs:number;verses:QVerse[]}

const QuranReader: React.FC<{onClose:()=>void}> = ({onClose}) => {
  const [edition,setEdition] = useState('en.sahih')
  const [surahNum,setSurahNum] = useState(1)
  const [surahList,setSurahList] = useState<{number:number;englishName:string}[]>([])
  const [surah,setSurah] = useState<QSurah|null>(null)
  const [arabic,setArabic] = useState<QVerse[]>([])
  const [loading,setLoading] = useState(true)
  const [fontSize,setFontSize] = useState(18)
  useEffect(()=>{ fetch('https://api.alquran.cloud/v1/surah').then(r=>r.json()).then(d=>setSurahList(d.data||[])) },[])
  useEffect(()=>{
    setLoading(true)
    Promise.all([
      fetch(`https://api.alquran.cloud/v1/surah/${surahNum}/quran-uthmani`).then(r=>r.json()),
      fetch(`https://api.alquran.cloud/v1/surah/${surahNum}/${edition}`).then(r=>r.json()),
    ]).then(([ar,tr])=>{ setArabic(ar.data?.ayahs||[]); setSurah(tr.data?{...tr.data,verses:tr.data.ayahs||[]}:null); setLoading(false) }).catch(()=>setLoading(false))
  },[surahNum,edition])
  return (
    <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="fixed inset-0 z-[100] flex flex-col bg-[#0a0f1e]">
      <div className="flex items-center justify-between px-4 py-3 border-b border-amber-500/20 flex-shrink-0">
        <div className="flex items-center gap-3">
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-white/10 transition-all"><X size={18} className="text-slate-300"/></button>
          <span className="text-2xl">📖</span>
          <div><p className="font-black text-amber-300">Holy Quran</p><p className="text-xs text-slate-500">Al-Quran Cloud API</p></div>
        </div>
        <div className="flex items-center gap-2">
          <select value={surahNum} onChange={e=>setSurahNum(+e.target.value)} className="input-field py-1.5 text-xs w-44">
            {surahList.map(s=><option key={s.number} value={s.number}>{s.number}. {s.englishName}</option>)}
          </select>
          <select value={edition} onChange={e=>setEdition(e.target.value)} className="input-field py-1.5 text-xs w-40">
            {QURAN_EDITIONS.map(e=><option key={e.key} value={e.key}>{e.label}</option>)}
          </select>
          <button onClick={()=>setFontSize(f=>Math.max(14,f-1))} className="p-1.5 rounded hover:bg-white/10"><span className="text-xs font-bold text-slate-300">A-</span></button>
          <button onClick={()=>setFontSize(f=>Math.min(32,f+1))} className="p-1.5 rounded hover:bg-white/10"><span className="text-xs font-bold text-slate-300">A+</span></button>
        </div>
      </div>
      {loading
        ? <div className="flex-1 flex items-center justify-center"><Loader2 size={32} className="animate-spin text-amber-400"/></div>
        : <div className="flex-1 overflow-y-auto px-4 py-6 max-w-3xl mx-auto w-full space-y-6">
            <div className="text-center mb-8"><h2 className="text-2xl font-black text-amber-300">{surah?.englishName}</h2><p className="text-slate-400 text-sm">{surah?.name} · {surah?.numberOfAyahs} Ayahs</p></div>
            {arabic.map((av,i)=>{ const tv=surah?.verses[i]; return (
              <div key={av.number} className="glass-card p-5 border border-amber-500/10 space-y-3">
                <span className="w-8 h-8 rounded-full bg-amber-500/20 text-amber-300 text-xs font-bold flex items-center justify-center">{av.numberInSurah}</span>
                <p dir="rtl" className="text-right text-slate-100 leading-loose" style={{fontSize:`${fontSize+4}px`,fontFamily:'"Scheherazade New",serif'}}>{av.text}</p>
                {tv&&<p className="text-slate-400 leading-relaxed" style={{fontSize:`${fontSize-2}px`}}>{tv.text}</p>}
              </div>
            )})}
          </div>}
    </motion.div>
  )
}

// ─── Existing Regional Shelf (unchanged) ─────────────────────────────────────
const REGIONAL_SHELVES = [
  {label:'Urdu Novels',query:'Urdu novels fiction',icon:'📚'},
  {label:'Urdu Poetry',query:'Urdu poetry divan',icon:'🌹'},
  {label:'Persian Classics',query:'Persian classical literature',icon:'🏛️'},
  {label:'Islamic History',query:'Islamic history Urdu',icon:'🕌'},
]
interface ArchiveItem{identifier:string;title:string;creator?:string;year?:string}

const RegionalShelf: React.FC<{
  shelf:typeof REGIONAL_SHELVES[0]
  onRead:(url:string,fmt:'epub'|'pdf'|'txt',title:string,archiveId?:string)=>void
}> = ({shelf,onRead}) => {
  const [items,setItems] = useState<ArchiveItem[]>([])
  const [loading,setLoading] = useState(false)
  const [expanded,setExpanded] = useState(false)
  useEffect(()=>{
    if (!expanded||items.length) return
    setLoading(true)
    fetch(`https://archive.org/advancedsearch.php?q=${encodeURIComponent(shelf.query)}+AND+mediatype:texts&fl[]=identifier,title,creator,year&rows=12&output=json`)
      .then(r=>r.json()).then(d=>{ setItems(d.response?.docs||[]); setLoading(false) }).catch(()=>setLoading(false))
  },[expanded,shelf.query])

  const handleRead = async (item:ArchiveItem) => {
    try {
      const {isRestricted,files} = await fetchArchiveMeta(item.identifier)
      if (isRestricted) { toast.error('This edition is borrow-only on Archive.org.'); return }
      const f=files.find((f:any)=>f.name?.endsWith('.epub'))||files.find((f:any)=>f.name?.endsWith('.pdf'))||files.find((f:any)=>f.name?.endsWith('_djvu.txt')||f.name?.endsWith('.txt'))
      const url=f?`https://archive.org/download/${item.identifier}/${f.name}`:`https://archive.org/download/${item.identifier}/${item.identifier}_djvu.txt`
      onRead(url,detectFormat(url),item.title,item.identifier)
    } catch { toast.error('Could not load book') }
  }

  return (
    <div className="glass-card p-5 border border-blue-500/20">
      <button onClick={()=>setExpanded(e=>!e)} className="w-full flex items-center justify-between mb-0">
        <div className="flex items-center gap-3">
          <span className="text-2xl">{shelf.icon}</span>
          <div><h3 className="font-bold text-slate-100">{shelf.label}</h3><p className="text-xs text-slate-500">Internet Archive · Public Domain</p></div>
        </div>
        <ChevronRight size={16} className={`text-slate-400 transition-transform ${expanded?'rotate-90':''}`}/>
      </button>
      <AnimatePresence>
        {expanded && (
          <motion.div initial={{height:0,opacity:0}} animate={{height:'auto',opacity:1}} exit={{height:0,opacity:0}} className="overflow-hidden mt-4">
            {loading
              ? <div className="flex gap-3 overflow-x-auto pb-2">{Array.from({length:6}).map((_,i)=><div key={i} className="w-28 h-36 bg-white/[0.04] rounded-xl animate-pulse flex-shrink-0"/>)}</div>
              : <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
                  {items.map(item=>(
                    <motion.div key={item.identifier} whileHover={{scale:1.04}} onClick={()=>handleRead(item)} className="flex-shrink-0 w-28 cursor-pointer group">
                      <div className="h-36 rounded-xl bg-gradient-to-br from-sapphire-600/40 to-sapphire-900 flex items-center justify-center mb-2 border border-sapphire-500/20 group-hover:border-sapphire-500/50 transition-all overflow-hidden">
                        <img src={`https://archive.org/services/img/${item.identifier}`} alt={item.title} className="w-full h-full object-cover opacity-80" onError={e=>{(e.target as HTMLImageElement).style.display='none'}}/>
                        <BookOpen size={28} className="text-blue-400/60 absolute"/>
                      </div>
                      <p className="text-xs font-medium line-clamp-2 leading-tight" style={{ color: 'var(--text-primary)' }}>{item.title}</p>
                      {item.creator&&<p className="text-[10px] truncate" style={{ color: 'var(--text-muted)' }}>{item.creator}</p>}
                    </motion.div>
                  ))}
                </div>}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

// ─── Search result card ───────────────────────────────────────────────────────
const DiscoverCard: React.FC<{
  olBook:OpenLibraryBook; freeResult:FreeResult|null; checking:boolean
  onBorrow:()=>void; onRead:(url:string,fmt:'epub'|'pdf'|'txt',archiveId?:string)=>void
}> = ({olBook,freeResult,checking,onBorrow,onRead}) => {
  const cover=getCoverUrl(olBook.cover_i); const genre=getGenreStyle(olBook.subject?.[0]?.toLowerCase())
  const [imgErr,setImgErr]=useState(false); const [dl,setDl]=useState(false)
  return (
    <motion.div variants={staggerItem} className="glass-card overflow-hidden group hover:shadow-card-hover hover:-translate-y-1 transition-all duration-300">
      <div className="relative h-48 overflow-hidden bg-ink-800">
        {cover&&!imgErr?<img src={cover} alt={olBook.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" onError={()=>setImgErr(true)}/>
          :<div className={`w-full h-full flex items-center justify-center bg-gradient-to-br ${genre.gradient}`}><BookOpen size={40} className="text-white/40"/></div>}
        <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity" style={{background:`linear-gradient(to top,${genre.overlay},transparent 60%)`}}/>
        <div className="absolute top-2 left-2 flex flex-wrap gap-1">
          <span className="badge bg-sapphire-500/80 text-white text-[10px] backdrop-blur-sm border-0"><Globe size={8} className="mr-0.5"/> Global</span>
          {freeResult?.found&&<span className={`badge text-white text-[10px] backdrop-blur-sm border-0 ${freeResult.source==='archive'?'bg-sapphire-500/80':'bg-emerald-500/80'}`}>Free {freeResult.source==='archive'?'· Archive':'· Gutenberg'}</span>}
        </div>
      </div>
      <div className="p-3">
        <h3 className="font-bold line-clamp-2 text-xs leading-snug mb-0.5" style={{ color: 'var(--text-primary)' }}>{olBook.title}</h3>
        <p className="text-[11px] truncate mb-3" style={{ color: 'var(--text-secondary)' }}>{olBook.author_name?.[0]||'Unknown'}</p>
        {checking?<div className="flex items-center gap-1.5 text-xs" style={{ color: 'var(--text-muted)' }}><Loader2 size={11} className="animate-spin"/> Checking...</div>
          :freeResult?.found&&freeResult.downloadUrl?(
            <div className="flex gap-1.5">
              <motion.button whileHover={{scale:1.03}} whileTap={{scale:0.97}} onClick={()=>onRead(freeResult.downloadUrl!,freeResult.format||'txt',freeResult.archiveId)} className="flex-1 flex items-center justify-center gap-1 py-2 rounded-lg text-xs font-semibold bg-gilt-500/20 text-gilt-300 border border-gilt-500/30 hover:bg-gilt-500/30 transition-all"><Play size={11}/> Read</motion.button>
              <motion.button whileHover={{scale:1.03}} whileTap={{scale:0.97}} disabled={dl} onClick={()=>downloadFile(freeResult.downloadUrl!,olBook.title,setDl)} className="flex-1 flex items-center justify-center gap-1 py-2 rounded-lg text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/30 transition-all disabled:opacity-50">{dl?<Loader2 size={11} className="animate-spin"/>:<Download size={11}/>}{dl?'…':'Save'}</motion.button>
            </div>
          ):<motion.button whileHover={{scale:1.02}} whileTap={{scale:0.98}} onClick={onBorrow} className="w-full btn-primary py-2 text-xs">Borrow / Add</motion.button>}
      </div>
    </motion.div>
  )
}

// ─── Main Discover Page ───────────────────────────────────────────────────────
export const Discover: React.FC = () => {
  const { user } = useAuth()
  const [query,setQuery] = useState('')
  const [results,setResults] = useState<OpenLibraryBook[]>([])
  const [loading,setLoading] = useState(false)
  const [error,setError] = useState('')
  const [page,setPage] = useState(1)
  const [hasMore,setHasMore] = useState(false)
  const [freeResults,setFreeResults] = useState<Record<string,FreeResult|null>>({})
  const [checking,setChecking] = useState<Record<string,boolean>>({})
  const [readerBook,setReaderBook] = useState<{url:string;fmt:'epub'|'pdf'|'txt';title:string;author?:string;archiveId?:string}|null>(null)
  const [showQuran,setShowQuran] = useState(false)
  const debouncedQ = useDebounce(query,500)
  const abortRef = useRef<AbortController|null>(null)

  const searchOpenLibrary = useCallback(async (q:string,pageNum:number,append=false)=>{
    if (!q.trim()) { setResults([]); return }
    if (abortRef.current) abortRef.current.abort()
    abortRef.current = new AbortController()
    setLoading(true); setError('')
    try {
      const res = await fetch(`https://openlibrary.org/search.json?q=${encodeURIComponent(q)}&page=${pageNum}&limit=20&fields=key,title,author_name,cover_i,first_publish_year,isbn,subject`,{signal:abortRef.current.signal})
      const data = await res.json()
      const books:OpenLibraryBook[] = data.docs||[]
      setResults(prev=>append?[...prev,...books]:books)
      setHasMore((data.numFound||0)>pageNum*20)
      books.forEach(b=>{
        if (freeResults[b.key]!==undefined) return
        setChecking(prev=>({...prev,[b.key]:true}))
        checkFreeSource(b.title).then(r=>{ setFreeResults(prev=>({...prev,[b.key]:r})); setChecking(prev=>({...prev,[b.key]:false})) })
      })
    } catch(e:any) { if (e.name!=='AbortError') setError('Search failed. Please try again.') }
    finally { setLoading(false) }
  },[])

  useEffect(()=>{ setPage(1); setResults([]); searchOpenLibrary(debouncedQ,1,false) },[debouncedQ])

  const handleBorrow = async (olBook:OpenLibraryBook) => {
    if (!user) return
    try {
      toast.loading('Adding to library and issuing...',{id:'dborrow'})
      const book = await booksApi.upsertExternal({ title:olBook.title, author:olBook.author_name?.[0]||'Unknown', isbn:olBook.isbn?.[0], cover_url:getCoverUrl(olBook.cover_i)||undefined, publish_year:olBook.first_publish_year, total_copies:1, available_copies:1, source:'external', external_id:olBook.key })
      await borrowApi.issueBorrow(book.id,user.id)
      toast.success(`"${book.title}" issued! Due in 14 days.`,{id:'dborrow'})
    } catch(err:any) { toast.error(err.message,{id:'dborrow'}) }
  }

  const handleBorrowShelf = async (b:ShelfBook) => {
    if (!user) return
    try {
      toast.loading('Issuing book...',{id:`sb-${b.title}`})
      const book = await booksApi.upsertExternal({ title:b.title, author:b.author, cover_url:b.coverUrl, total_copies:1, available_copies:1, source:'external', external_id:b.archiveId||`gut-${b.gutenbergId}` })
      await borrowApi.issueBorrow(book.id,user.id)
      toast.success(`"${b.title}" issued! Due in 14 days.`,{id:`sb-${b.title}`})
    } catch(err:any) { toast.error(err.message,{id:`sb-${b.title}`}) }
  }

  const handleRead = (url:string,fmt:'epub'|'pdf'|'txt',title:string,authorOrArchiveId?:string,archiveId?:string) => {
    const isArchiveId = authorOrArchiveId&&!authorOrArchiveId.includes(' ')
    setReaderBook({ url,fmt,title, author:isArchiveId?undefined:authorOrArchiveId, archiveId:archiveId||(isArchiveId?authorOrArchiveId:undefined) })
  }
  const handleReadShelf = (b:ShelfBook) => setReaderBook({ url:b.downloadUrl, fmt:b.format, title:b.title, author:b.author, archiveId:b.archiveId })

  return (
    <div className="space-y-6">
      <motion.div variants={fadeInUp} initial="initial" animate="animate">
        <h1 className="text-2xl font-black mb-1" style={{ color: 'var(--text-primary)' }}>Discover Books</h1>
        <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>Search millions of real books · Free downloads via Gutenberg &amp; Internet Archive · In-App Reader</p>
      </motion.div>

      {/* Quran pinned card */}
      <motion.div variants={fadeInUp} initial="initial" animate="animate">
        <QuranCard onOpen={()=>setShowQuran(true)}/>
      </motion.div>

      {/* Search bar */}
      <motion.div variants={fadeInUp} initial="initial" animate="animate" className="glass-card p-4">
        <div className="relative">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }}/>
          <input value={query} onChange={e=>setQuery(e.target.value)} className="input-field pl-11 pr-10 text-base" placeholder="Search any book — title, author, subject..."/>
          {query&&<button onClick={()=>setQuery('')} className="absolute right-4 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }}><X size={16}/></button>}
        </div>
        <p className="text-xs mt-2 ml-1" style={{ color: 'var(--text-muted)' }}>🟢 <span className="font-semibold" style={{ color: '#2aab87' }}>Free</span> = public domain (Gutenberg or Internet Archive) · 🔵 <span className="font-semibold" style={{ color: '#7295d4' }}>Archive</span> = Internet Archive</p>
      </motion.div>

      {/* Shelves — shown when no search */}
      {!query.trim() && (
        <div className="space-y-4">
          {/* Existing Urdu shelf */}
          <h2 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>Browse Urdu &amp; Regional Literature</h2>
          {REGIONAL_SHELVES.map(shelf=>(
            <RegionalShelf key={shelf.query} shelf={shelf} onRead={(url,fmt,title,archiveId)=>handleRead(url,fmt,title,undefined,archiveId)}/>
          ))}
          {/* New global shelves */}
          <h2 className="text-lg font-bold mt-6" style={{ color: 'var(--text-primary)' }}>World Library — Public Domain</h2>
          {GLOBAL_SHELVES.map(shelf=>(
            <GlobalShelf key={shelf.query} shelf={shelf} onRead={handleReadShelf} onBorrow={handleBorrowShelf}/>
          ))}
        </div>
      )}

      {!query.trim() && <EmptyState title="Search for any book" description="Type a title, author, or subject to explore millions of real-world books."/>}

      {/* Search results skeleton */}
      {loading&&results.length===0&&(
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {Array.from({length:10}).map((_,i)=>(
            <div key={i} className="glass-card overflow-hidden">
              <div className="h-48 bg-white/[0.04] animate-pulse"/>
              <div className="p-3 space-y-2"><div className="h-3 bg-white/[0.04] rounded animate-pulse"/><div className="h-3 bg-white/[0.04] rounded w-2/3 animate-pulse"/></div>
            </div>
          ))}
        </div>
      )}

      {error&&<p className="text-red-400 text-sm text-center py-8">{error}</p>}

      {results.length>0&&(
        <>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{results.length} results for "<span style={{ color: 'var(--text-secondary)' }}>{query}</span>"</p>
          <motion.div variants={staggerContainer} initial="initial" animate="animate" className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            <AnimatePresence>
              {results.map(book=>(
                <DiscoverCard key={book.key} olBook={book} freeResult={freeResults[book.key]??null} checking={!!checking[book.key]}
                  onBorrow={()=>handleBorrow(book)}
                  onRead={(url,fmt,archiveId)=>handleRead(url,fmt,book.title,book.author_name?.[0],archiveId)}/>
              ))}
            </AnimatePresence>
          </motion.div>
          {hasMore&&(
            <div className="flex justify-center mt-4">
              <motion.button whileHover={{scale:1.02}} whileTap={{scale:0.98}} onClick={()=>{ const n=page+1; setPage(n); searchOpenLibrary(debouncedQ,n,true) }} disabled={loading} className="btn-secondary flex items-center gap-2">
                {loading&&<Loader2 size={15} className="animate-spin"/>} Load more
              </motion.button>
            </div>
          )}
        </>
      )}

      {/* In-App Reader */}
      <AnimatePresence>
        {readerBook&&(
          <BookReader book={{ id:`ext-${readerBook.url}`, title:readerBook.title, author:readerBook.author, url:readerBook.url, format:readerBook.fmt, archiveId:readerBook.archiveId }} onClose={()=>setReaderBook(null)}/>
        )}
        {showQuran&&<QuranReader onClose={()=>setShowQuran(false)}/>}
      </AnimatePresence>
    </div>
  )
}
