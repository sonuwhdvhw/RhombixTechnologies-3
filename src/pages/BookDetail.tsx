import React, { useEffect, useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ArrowLeft, BookOpen, Star, Users, BookMarked, Heart,
  Calendar, Hash, QrCode, Download, Play, Sparkles,
  Loader2, AlertTriangle, RefreshCw,
} from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { booksApi, borrowApi, wishlistApi, reviewsApi } from '@/lib/api'
import { useAuth } from '@/hooks/useAuth'
import { Badge } from '@/components/ui/Badge'
import { StarRating } from '@/components/ui/StarRating'
import { Modal } from '@/components/ui/Modal'
import { Skeleton } from '@/components/ui/SkeletonLoader'
import { BookReader } from '@/components/BookReader'
import { downloadFile, detectFormat } from '@/lib/download'
import { generateSummary, summaryIsStale } from '@/lib/aiSummary'
import { getGenreStyle } from '@/lib/constants'
import { fadeInUp, staggerContainer, staggerItem } from '@/animations/variants'
import type { Book, Review } from '@/types'
import toast from 'react-hot-toast'
import { format } from 'date-fns'

export const BookDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { user, isAdmin } = useAuth()
  const [book, setBook] = useState<Book | null>(null)
  const [reviews, setReviews] = useState<Review[]>([])
  const [loading, setLoading] = useState(true)
  const [isWishlisted, setIsWishlisted] = useState(false)
  const [showQR, setShowQR] = useState(false)
  const [showReview, setShowReview] = useState(false)
  const [myRating, setMyRating] = useState(0)
  const [myComment, setMyComment] = useState('')
  const [borrowing, setBorrowing] = useState(false)
  const [downloading, setDownloading] = useState(false)
  const [showReader, setShowReader] = useState(false)
  const [aiSummary, setAiSummary] = useState<string | null>(null)
  const [aiLoading, setAiLoading] = useState(false)
  const [aiError, setAiError] = useState('')

  useEffect(() => {
    if (!id) return
    const load = async () => {
      setLoading(true)
      try {
        const [bookData, reviewsData] = await Promise.all([
          booksApi.getById(id),
          reviewsApi.getBookReviews(id),
        ])
        setBook(bookData)
        setReviews(reviewsData)
        if (user && !isAdmin) {
          const wishlisted = await wishlistApi.isWishlisted(user.id, id)
          setIsWishlisted(wishlisted)
          const myReview = reviewsData.find((r) => r.user_id === user.id)
          if (myReview) { setMyRating(myReview.rating); setMyComment(myReview.comment || '') }
          if (bookData.ai_summary) setAiSummary(bookData.ai_summary)
        }
      } catch (err: any) { toast.error(err.message); navigate('/catalog') }
      finally { setLoading(false) }
    }
    load()
  }, [id, user])

  const handleBorrow = async () => {
    if (!user || !book) return
    setBorrowing(true)
    try {
      const record = await borrowApi.issueBorrow(book.id, user.id)
      const due = record.due_date
        ? new Date(record.due_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
        : ''
      toast.success(`"${book.title}" issued — due back ${due}`)
      const updated = await booksApi.getById(book.id)
      setBook(updated)
    } catch (err: any) { toast.error(err.message) }
    finally { setBorrowing(false) }
  }

  const handleWishlist = async () => {
    if (!user || !book) return
    try {
      if (isWishlisted) {
        await wishlistApi.remove(user.id, book.id); setIsWishlisted(false); toast.success('Removed from wishlist')
      } else {
        await wishlistApi.add(user.id, book.id); setIsWishlisted(true); toast.success('Added to wishlist ❤️')
      }
    } catch (err: any) { toast.error(err.message) }
  }

  const handleReview = async () => {
    if (!user || !book || !myRating) return
    try {
      const review = await reviewsApi.upsert({ book_id: book.id, user_id: user.id, rating: myRating, comment: myComment })
      setReviews((prev) => {
        const idx = prev.findIndex((r) => r.user_id === user.id)
        if (idx >= 0) { const arr = [...prev]; arr[idx] = review; return arr }
        return [review, ...prev]
      })
      toast.success('Review submitted!')
      setShowReview(false)
      const updated = await booksApi.getById(book.id)
      setBook(updated)
    } catch (err: any) { toast.error(err.message) }
  }

  const handleGenerateSummary = async () => {
    if (!book) return
    setAiLoading(true); setAiError('')
    try {
      const summary = await generateSummary(book.id)
      setAiSummary(summary)
      setBook(prev => prev ? { ...prev, ai_summary: summary } : prev)
    } catch (err: any) { setAiError(err.message); toast.error(err.message) }
    finally { setAiLoading(false) }
  }

  if (loading) {
    return (
      <div className="max-w-5xl space-y-6">
        <Skeleton className="h-8 w-32" />
        <div className="flex gap-8">
          <Skeleton className="w-48 h-72 flex-shrink-0 rounded-2xl" />
          <div className="flex-1 space-y-4">
            <Skeleton className="h-8 w-3/4" /><Skeleton className="h-5 w-1/2" />
            <Skeleton className="h-4 w-1/3" /><Skeleton className="h-20 w-full" />
          </div>
        </div>
      </div>
    )
  }

  if (!book) return null

  const bookUrl = `${window.location.origin}/books/${book.id}`
  const genre = getGenreStyle(book.category?.slug)

  return (
    <motion.div variants={fadeInUp} initial="initial" animate="animate" className="max-w-5xl space-y-8">
      {/* Back */}
      <Link to="/catalog" className="inline-flex items-center gap-2 transition-colors"
        style={{ color: 'var(--text-secondary)' }}
        onMouseEnter={e => (e.currentTarget.style.color = '#E0C27A')}
        onMouseLeave={e => (e.currentTarget.style.color = 'var(--text-secondary)')}>
        <ArrowLeft size={16} />
        <span className="text-sm">Back to Catalog</span>
      </Link>

      {/* Main */}
      <div className="flex flex-col md:flex-row gap-8">
        {/* Cover */}
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="flex-shrink-0">
          <div className="w-48 h-72 rounded-2xl overflow-hidden relative shadow-[0_16px_48px_rgba(0,0,0,0.45)]" style={{ boxShadow: '0 18px 48px rgba(0,0,0,0.45), inset 0 0 0 1px rgba(201,162,75,0.12)' }}>
            {book.cover_url ? (
              <img src={book.cover_url} alt={book.title} className="w-full h-full object-cover" />
            ) : (
              <div className={`w-full h-full flex items-center justify-center bg-gradient-to-br ${genre.gradient}`}>
                <BookOpen size={60} className="text-white/40" />
              </div>
            )}
          </div>

          <div className="mt-4 space-y-2">
            {!isAdmin && book.available_copies > 0 && book.source !== 'external' && (
              <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                onClick={handleBorrow} disabled={borrowing} className="w-full btn-primary disabled:opacity-50">
                {borrowing ? 'Issuing...' : 'Borrow Now'}
              </motion.button>
            )}
            {book.source === 'external' && book.external_id && (
              <>
                <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                  onClick={() => setShowReader(true)}
                  className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold transition-all"
                  style={{ background: 'rgba(60,95,160,0.16)', border: '1px solid rgba(60,95,160,0.35)', color: '#7295d4' }}>
                  <Play size={14} /> Read In-App
                </motion.button>
                <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                  disabled={downloading}
                  onClick={() => book.cover_url && downloadFile(book.cover_url, book.title, setDownloading)}
                  className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold transition-all disabled:opacity-50"
                  style={{ background: 'rgba(27,138,107,0.18)', border: '1px solid rgba(27,138,107,0.35)', color: '#2aab87' }}>
                  {downloading ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
                  {downloading ? 'Downloading...' : 'Download'}
                </motion.button>
              </>
            )}
            {!isAdmin && (
              <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                onClick={handleWishlist}
                className="w-full py-2.5 rounded-xl text-sm font-semibold transition-all border flex items-center justify-center gap-2"
                style={isWishlisted
                  ? { background: 'rgba(166,48,76,0.18)', borderColor: 'rgba(166,48,76,0.35)', color: '#e07090' }
                  : { background: 'rgba(201,162,75,0.05)', borderColor: 'rgba(201,162,75,0.12)', color: 'var(--text-secondary)' }}>
                <Heart size={15} fill={isWishlisted ? 'currentColor' : 'none'} />
                {isWishlisted ? 'Wishlisted' : 'Add to Wishlist'}
              </motion.button>
            )}
            <motion.button whileTap={{ scale: 0.95 }} onClick={() => setShowQR(true)}
              className="w-full btn-secondary flex items-center justify-center gap-2">
              <QrCode size={15} /> Show QR Code
            </motion.button>
          </div>
        </motion.div>

        {/* Details */}
        <motion.div variants={staggerContainer} initial="initial" animate="animate" className="flex-1 min-w-0">
          <motion.div variants={staggerItem}>
            {book.category && <Badge color={book.category.color} className="mb-3">{book.category.name}</Badge>}
          </motion.div>

          <motion.h1 variants={staggerItem} className="font-display text-3xl font-bold mb-2"
            style={{ color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
            {book.title}
          </motion.h1>
          <motion.p variants={staggerItem} className="text-lg mb-4" style={{ color: 'var(--text-secondary)' }}>
            by {book.author}
          </motion.p>

          <motion.div variants={staggerItem} className="flex items-center gap-4 mb-4">
            <StarRating rating={book.average_rating} size={18} />
            <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>{book.average_rating.toFixed(1)}</span>
            <span className="text-sm" style={{ color: 'var(--text-muted)' }}>({book.rating_count} ratings)</span>
          </motion.div>

          <motion.div variants={staggerItem} className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-6">
            {[
              { label: 'Available', value: `${book.available_copies}/${book.total_copies}` },
              { label: 'Borrows', value: book.borrow_count, icon: <Users size={13} /> },
              book.publish_year ? { label: 'Published', value: book.publish_year, icon: <Calendar size={13} /> } : null,
              { label: 'ISBN', value: book.isbn, icon: <Hash size={13} />, mono: true },
            ].filter(Boolean).map((item: any) => (
              <div key={item.label} className="glass-card p-3">
                <p className="text-xs mb-0.5" style={{ color: 'var(--text-muted)' }}>{item.label}</p>
                <p className={`text-sm font-bold flex items-center gap-1 ${item.mono ? 'font-mono' : ''}`}
                  style={{ color: 'var(--text-primary)' }}>
                  {item.icon}{item.value}
                </p>
              </div>
            ))}
          </motion.div>

          {book.description && (
            <motion.div variants={staggerItem}>
              <h3 className="text-sm font-bold mb-2" style={{ color: 'var(--text-secondary)' }}>Description</h3>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>{book.description}</p>
            </motion.div>
          )}

          {!isAdmin && (
            <motion.button variants={staggerItem} whileHover={{ scale: 1.02 }}
              onClick={() => setShowReview(true)} className="mt-6 btn-secondary flex items-center gap-2">
              <Star size={15} />
              {myRating ? 'Update Review' : 'Write Review'}
            </motion.button>
          )}
        </motion.div>
      </div>

      {/* Reviews */}
      <motion.div variants={fadeInUp} initial="initial" animate="animate" className="glass-card p-6">
        <h2 className="font-bold mb-4" style={{ color: 'var(--text-primary)' }}>Reviews ({reviews.length})</h2>
        {reviews.length === 0 ? (
          <p className="text-sm text-center py-6" style={{ color: 'var(--text-muted)' }}>No reviews yet. Be the first!</p>
        ) : (
          <div className="space-y-4">
            {reviews.map((review) => (
              <div key={review.id} className="p-4 rounded-xl" style={{ background: 'rgba(201,162,75,0.04)', border: '1px solid rgba(201,162,75,0.08)' }}>
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
                    style={{ background: 'linear-gradient(135deg,rgba(201,162,75,0.3),rgba(27,138,107,0.3))', color: '#E0C27A' }}>
                    {review.user?.full_name?.charAt(0) || 'U'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{review.user?.full_name}</p>
                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{format(new Date(review.created_at), 'MMM d, yyyy')}</p>
                  </div>
                  <StarRating rating={review.rating} size={14} />
                </div>
                {review.comment && <p className="text-sm pl-11" style={{ color: 'var(--text-secondary)' }}>{review.comment}</p>}
              </div>
            ))}
          </div>
        )}
      </motion.div>

      {/* AI Key Insights */}
      {!isAdmin && book.source === 'local' && (
        <motion.div variants={fadeInUp} initial="initial" animate="animate"
          className="glass-card p-6" style={{ borderColor: 'rgba(201,162,75,0.15)' }}>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl" style={{ background: 'rgba(201,162,75,0.12)' }}>
                <Sparkles size={18} style={{ color: '#C9A24B' }} />
              </div>
              <div>
                <h2 className="font-bold" style={{ color: 'var(--text-primary)' }}>AI Key Insights</h2>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>On-demand overview — not the real text</p>
              </div>
            </div>
            {aiSummary && !summaryIsStale(book) && (
              <motion.button whileTap={{ scale: 0.95 }} onClick={handleGenerateSummary} disabled={aiLoading}
                className="p-2 rounded-xl hover:bg-white/5 transition-all" style={{ color: 'var(--text-muted)' }} title="Refresh summary">
                <RefreshCw size={14} className={aiLoading ? 'animate-spin' : ''} />
              </motion.button>
            )}
          </div>

          {!aiSummary && !aiLoading && (
            <div className="text-center py-4">
              <p className="text-sm mb-4" style={{ color: 'var(--text-secondary)' }}>
                Get a brief AI-written overview of key themes and who this book is for.
              </p>
              <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                onClick={handleGenerateSummary} className="btn-secondary flex items-center gap-2 mx-auto">
                <Sparkles size={14} /> Generate Summary
              </motion.button>
            </div>
          )}

          {aiLoading && (
            <div className="space-y-3 py-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-3 rounded animate-pulse" style={{ width: `${70 + i * 7}%`, background: 'rgba(201,162,75,0.07)' }} />
              ))}
            </div>
          )}

          {aiError && !aiLoading && (
            <div className="flex items-center gap-2 text-sm py-2" style={{ color: '#e07090' }}>
              <AlertTriangle size={14} /> {aiError}
            </div>
          )}

          {aiSummary && !aiLoading && (
            <div className="space-y-3">
              <div className="text-sm leading-relaxed whitespace-pre-line" style={{ color: 'var(--text-secondary)' }}>
                {aiSummary}
              </div>
              <div className="flex items-start gap-2 p-3 rounded-xl" style={{ background: 'rgba(201,162,75,0.08)', border: '1px solid rgba(201,162,75,0.18)' }}>
                <AlertTriangle size={12} className="flex-shrink-0 mt-0.5" style={{ color: '#C9A24B' }} />
                <p className="text-xs leading-relaxed" style={{ color: 'rgba(224,194,122,0.75)' }}>
                  AI-generated overview based on general knowledge — may be incomplete or imperfect.
                  Borrow the book for the full, authoritative content.
                </p>
              </div>
            </div>
          )}
        </motion.div>
      )}

      {/* QR Modal */}
      <Modal isOpen={showQR} onClose={() => setShowQR(false)} title="Book QR Code" size="sm">
        <div className="flex flex-col items-center gap-4">
          <div className="p-4 bg-white rounded-2xl"><QRCodeSVG value={bookUrl} size={200} /></div>
          <p className="text-xs text-center" style={{ color: 'var(--text-secondary)' }}>Scan to open this book's page</p>
          <p className="text-xs break-all text-center" style={{ color: 'var(--text-muted)' }}>{bookUrl}</p>
        </div>
      </Modal>

      {/* Review Modal */}
      <Modal isOpen={showReview} onClose={() => setShowReview(false)} title="Write a Review" size="sm">
        <div className="space-y-4">
          <div className="flex justify-center"><StarRating rating={myRating} size={32} interactive onRate={setMyRating} /></div>
          <textarea value={myComment} onChange={(e) => setMyComment(e.target.value)}
            rows={4} className="input-field resize-none" placeholder="Share your thoughts about this book..." />
          <div className="flex gap-3">
            <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
              onClick={handleReview} disabled={!myRating} className="btn-primary flex-1 disabled:opacity-50">
              Submit Review
            </motion.button>
            <button onClick={() => setShowReview(false)} className="btn-secondary">Cancel</button>
          </div>
        </div>
      </Modal>

      {/* In-App Reader */}
      <AnimatePresence>
        {showReader && book && (
          <BookReader
            book={{ id: book.id, title: book.title, author: book.author, url: book.cover_url || '', format: detectFormat(book.cover_url || '') }}
            onClose={() => setShowReader(false)}
          />
        )}
      </AnimatePresence>
    </motion.div>
  )
}
