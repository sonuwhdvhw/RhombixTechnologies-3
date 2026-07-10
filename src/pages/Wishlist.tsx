import React, { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Heart, BookOpen, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { wishlistApi } from '@/lib/api'
import { useAuth } from '@/hooks/useAuth'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/EmptyState'
import { Skeleton } from '@/components/ui/SkeletonLoader'
import { staggerContainer, staggerItem, fadeInUp } from '@/animations/variants'
import type { Wishlist as WishlistType } from '@/types'
import toast from 'react-hot-toast'

export const Wishlist: React.FC = () => {
  const { user } = useAuth()
  const [items, setItems] = useState<WishlistType[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user) return
    wishlistApi
      .getMyWishlist(user.id)
      .then(setItems)
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [user])

  const handleRemove = async (bookId: string) => {
    if (!user) return
    try {
      await wishlistApi.remove(user.id, bookId)
      setItems((prev) => prev.filter((i) => i.book_id !== bookId))
      toast.success('Removed from wishlist')
    } catch (err: any) {
      toast.error(err.message)
    }
  }

  return (
    <div className="space-y-6">
      <motion.div variants={fadeInUp} initial="initial" animate="animate">
        <h1 className="text-2xl font-black text-slate-100 mb-1">My Wishlist</h1>
        <p className="text-slate-400 text-sm">Books you want to read next</p>
      </motion.div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="glass-card p-4 space-y-3">
              <Skeleton className="h-40 w-full rounded-xl" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-1/2" />
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          title="Your wishlist is empty"
          description="Browse the catalog and heart books you want to read later."
          icon={
            <motion.div
              animate={{ scale: [1, 1.1, 1] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="w-20 h-20 rounded-full bg-rose-500/20 flex items-center justify-center mx-auto mb-4"
            >
              <Heart size={40} className="text-rose-400" />
            </motion.div>
          }
          action={
            <Link to="/catalog" className="btn-primary">
              Browse Catalog
            </Link>
          }
        />
      ) : (
        <motion.div
          variants={staggerContainer}
          initial="initial"
          animate="animate"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
        >
          <AnimatePresence>
            {items.map((item) => (
              <motion.div
                key={item.id}
                variants={staggerItem}
                exit={{ opacity: 0, scale: 0.9 }}
                className="glass-card overflow-hidden group hover:border-violet-500/30 transition-all duration-300 hover:-translate-y-1 hover:shadow-card-hover"
              >
                {/* Cover */}
                <Link to={`/books/${item.book_id}`}>
                  <div className="relative h-44 overflow-hidden bg-navy-800">
                    {item.book?.cover_url ? (
                      <img
                        src={item.book.cover_url}
                        alt={item.book.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-violet-900/40 to-navy-800">
                        <BookOpen size={40} className="text-violet-400/50" />
                      </div>
                    )}
                    {/* Available badge */}
                    {item.book && item.book.available_copies > 0 && (
                      <div className="absolute top-3 left-3 px-2 py-1 bg-emerald-500/80 backdrop-blur-sm rounded-full text-white text-[10px] font-bold">
                        Available now!
                      </div>
                    )}
                  </div>
                </Link>

                <div className="p-4">
                  <Link to={`/books/${item.book_id}`}>
                    <h3 className="font-bold text-slate-100 mb-0.5 line-clamp-1 hover:text-violet-300 transition-colors">
                      {item.book?.title}
                    </h3>
                  </Link>
                  <p className="text-sm text-slate-400 mb-3 truncate">{item.book?.author}</p>

                  <div className="flex items-center justify-between">
                    {item.book?.category && (
                      <Badge color={item.book.category.color}>{item.book.category.name}</Badge>
                    )}
                    <motion.button
                      whileTap={{ scale: 0.85 }}
                      onClick={() => handleRemove(item.book_id)}
                      className="p-2 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-all ml-auto"
                    >
                      <Trash2 size={15} />
                    </motion.button>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      )}
    </div>
  )
}
