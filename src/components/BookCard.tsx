import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { BookOpen, Heart, Star, Users, ChevronRight, BookMarked, Globe } from 'lucide-react'
import { staggerItem } from '@/animations/variants'
import { Badge } from '@/components/ui/Badge'
import { getGenreStyle } from '@/lib/constants'
import type { Book } from '@/types'

interface BookCardProps {
  book: Book
  viewMode?: 'grid' | 'list'
  onWishlist?: (bookId: string) => void
  isWishlisted?: boolean
  onBorrow?: (bookId: string) => void
}

export const BookCard: React.FC<BookCardProps> = ({
  book, viewMode = 'grid', onWishlist, isWishlisted = false, onBorrow,
}) => {
  const [imgError, setImgError] = useState(false)
  const isAvailable = book.available_copies > 0
  const genre = getGenreStyle(book.category?.slug)

  if (viewMode === 'list') {
    return (
      <motion.div
        variants={staggerItem}
        className="glass-card p-4 flex gap-4 items-center transition-all duration-300 hover:shadow-card-hover group"
        style={{ '--genre-overlay': genre.overlay } as React.CSSProperties}
      >
        <Link to={`/books/${book.id}`} className="flex-shrink-0">
          <div className="w-16 h-20 rounded-xl overflow-hidden relative" style={{ background: 'var(--ink-800)' }}>
            {book.cover_url && !imgError ? (
              <img src={book.cover_url} alt={book.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                onError={() => setImgError(true)} />
            ) : (
              <div className={`w-full h-full flex items-center justify-center bg-gradient-to-br ${genre.gradient}`}>
                <BookOpen size={24} className="text-white/70" />
              </div>
            )}
            {/* Genre glow overlay */}
            <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
              style={{ background: `linear-gradient(135deg, ${genre.overlay}, transparent)` }} />
          </div>
        </Link>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <Link to={`/books/${book.id}`}>
                <h3 className="font-bold truncate transition-colors"
                  style={{ color: 'var(--text-primary)' }}
                  onMouseEnter={e => (e.currentTarget.style.color = '#E0C27A')}
                  onMouseLeave={e => (e.currentTarget.style.color = 'var(--text-primary)')}>
                  {book.title}
                </h3>
              </Link>
              <p className="text-sm truncate" style={{ color: 'var(--text-secondary)' }}>{book.author}</p>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              {book.source === 'external' && (
                <span className="badge border text-xs" style={{ background: 'rgba(27,138,107,0.2)', color: '#4ec9a6', borderColor: 'rgba(27,138,107,0.35)' }}>
                  <Globe size={10} /> Global
                </span>
              )}
              {book.category && <Badge color={book.category.color}>{book.category.name}</Badge>}
              <Badge variant={isAvailable ? 'success' : 'danger'}>
                {isAvailable ? `${book.available_copies} avail.` : 'Unavailable'}
              </Badge>
            </div>
          </div>
          <div className="flex items-center gap-4 mt-2">
            <div className="flex items-center gap-1">
              <Star size={13} style={{ color: '#C9A24B', fill: '#C9A24B' }} />
              <span className="text-xs font-medium" style={{ color: 'var(--text-primary)' }}>{book.average_rating.toFixed(1)}</span>
              <span className="text-xs" style={{ color: 'var(--text-muted)' }}>({book.rating_count})</span>
            </div>
            <div className="flex items-center gap-1" style={{ color: 'var(--text-muted)' }}>
              <Users size={12} /><span className="text-xs">{book.borrow_count} borrows</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          {onWishlist && (
            <motion.button whileTap={{ scale: 0.85 }} onClick={() => onWishlist(book.id)}
              className={`p-2 rounded-lg transition-all ${isWishlisted
                ? 'text-rose-400 bg-rose-500/20'
                : 'hover:bg-rose-500/10'}`}
              style={{ color: isWishlisted ? undefined : 'var(--text-secondary)' }}
              onMouseEnter={e => { if (!isWishlisted) e.currentTarget.style.color = '#e07090' }}
              onMouseLeave={e => { if (!isWishlisted) e.currentTarget.style.color = 'var(--text-secondary)' }}>
              <Heart size={16} fill={isWishlisted ? 'currentColor' : 'none'} />
            </motion.button>
          )}
          {onBorrow && isAvailable && (
            <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
              onClick={() => onBorrow(book.id)} className="btn-primary py-2 px-4 text-xs">
              Borrow
            </motion.button>
          )}
          <Link to={`/books/${book.id}`}>
            <motion.button whileHover={{ x: 3 }}
              className="p-2 rounded-lg transition-all hover:bg-white/5"
              style={{ color: 'var(--text-secondary)' }}
              onMouseEnter={e => (e.currentTarget.style.color = '#E0C27A')}
              onMouseLeave={e => (e.currentTarget.style.color = 'var(--text-secondary)')}>
              <ChevronRight size={16} />
            </motion.button>
          </Link>
        </div>
      </motion.div>
    )
  }

  return (
    <motion.div
      variants={staggerItem}
      className="glass-card overflow-hidden group cursor-pointer transition-all duration-300
        hover:shadow-card-hover hover:-translate-y-1"
      style={{ '--gilt-border-hover': 'rgba(201,162,75,0.28)' } as React.CSSProperties}
      onMouseEnter={e => (e.currentTarget.style.borderColor = 'rgba(201,162,75,0.28)')}
      onMouseLeave={e => (e.currentTarget.style.borderColor = '')}
    >
      <Link to={`/books/${book.id}`} className="block">
        <div className="relative h-52 overflow-hidden" style={{ background: 'var(--ink-800)' }}>
          {book.cover_url && !imgError ? (
            <img src={book.cover_url} alt={book.title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
              onError={() => setImgError(true)} />
          ) : (
            <div className={`w-full h-full flex flex-col items-center justify-center bg-gradient-to-br ${genre.gradient}`}>
              <BookMarked size={48} className="text-white/40 mb-2" />
              <p className="text-xs text-white/40">No Cover</p>
            </div>
          )}

          {/* Genre-colored gradient overlay on hover */}
          <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-400"
            style={{ background: `linear-gradient(to top, ${genre.overlay} 0%, transparent 60%)` }} />

          {!isAvailable && (
            <div className="absolute inset-0 bg-black/60 backdrop-blur-[1px] flex items-center justify-center">
              <span className="px-3 py-1 bg-red-500/80 text-white text-xs font-bold rounded-full">Unavailable</span>
            </div>
          )}

          {onWishlist && (
            <motion.button whileTap={{ scale: 0.8 }}
              onClick={(e) => { e.preventDefault(); onWishlist(book.id) }}
              className={`absolute top-3 right-3 p-2 rounded-full backdrop-blur-sm transition-all
                ${isWishlisted ? 'bg-garnet-500/30 text-garnet-200' : 'bg-ink-950/50 text-gilt-300 opacity-0 group-hover:opacity-100'}`}>
              <Heart size={14} fill={isWishlisted ? 'currentColor' : 'none'} />
            </motion.button>
          )}

          {book.source === 'external' && (
            <div className="absolute top-3 left-3">
              <span className="badge text-white text-[10px] backdrop-blur-sm border-0"
                style={{ background: 'rgba(27,138,107,0.8)' }}>
                <Globe size={9} className="mr-0.5" /> Global
              </span>
            </div>
          )}

          <div className="absolute bottom-3 left-3 flex items-center gap-1 px-2 py-1 rounded-full bg-black/50 backdrop-blur-sm">
            <Star size={11} style={{ color: '#C9A24B', fill: '#C9A24B' }} />
            <span className="text-xs text-white font-semibold">{book.average_rating.toFixed(1)}</span>
          </div>
        </div>
      </Link>

      <div className="p-4">
        <Link to={`/books/${book.id}`}>
          <h3 className="font-bold mb-0.5 line-clamp-1 transition-colors"
            style={{ color: 'var(--text-primary)' }}
            onMouseEnter={e => (e.currentTarget.style.color = '#E0C27A')}
            onMouseLeave={e => (e.currentTarget.style.color = 'var(--text-primary)')}>
            {book.title}
          </h3>
        </Link>
        <p className="text-sm mb-3 truncate" style={{ color: 'var(--text-secondary)' }}>{book.author}</p>

        <div className="flex flex-wrap gap-1.5 mb-4">
          {book.category && <Badge color={book.category.color}>{book.category.name}</Badge>}
          <Badge variant={isAvailable ? 'success' : 'danger'}>
            {isAvailable ? `${book.available_copies}/${book.total_copies}` : 'Out'}
          </Badge>
        </div>

        {onBorrow && isAvailable && (
          <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
            onClick={() => onBorrow(book.id)}
            className="w-full py-2.5 rounded-xl text-sm font-semibold btn-primary">
            Borrow Now
          </motion.button>
        )}
        {!isAvailable && onWishlist && (
          <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
            onClick={() => onWishlist(book.id)}
            className={`w-full py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-1.5 border transition-all ${
              isWishlisted ? 'border-garnet-500/30 text-garnet-300' : 'border-gilt-500/10 hover:border-gilt-500/30 hover:text-gilt-300'}`}
            style={{ background: isWishlisted ? 'rgba(166,48,76,0.18)' : 'rgba(201,162,75,0.05)', color: isWishlisted ? undefined : 'var(--text-secondary)' }}>
            <Heart size={13} fill={isWishlisted ? 'currentColor' : 'none'} />
            {isWishlisted ? 'Wishlisted' : 'Add to Wishlist'}
          </motion.button>
        )}
      </div>
    </motion.div>
  )
}
