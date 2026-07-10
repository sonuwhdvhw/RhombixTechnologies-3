import React, { useState, useCallback, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Search, Grid, List, SlidersHorizontal, Plus, X,
} from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { BookCard } from '@/components/BookCard'
import { BookCardSkeleton } from '@/components/ui/SkeletonLoader'
import { EmptyState } from '@/components/ui/EmptyState'
import { Modal } from '@/components/ui/Modal'
import { useDebounce } from '@/hooks/useDebounce'
import { booksApi, borrowApi, wishlistApi, categoriesApi } from '@/lib/api'
import { useAuth } from '@/hooks/useAuth'
import { staggerContainer, staggerItem } from '@/animations/variants'
import type { Book, Category } from '@/types'
import toast from 'react-hot-toast'

const bookSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  author: z.string().min(1, 'Author is required'),
  isbn: z.string().min(1, 'ISBN is required'),
  category_id: z.string().optional(),
  description: z.string().optional(),
  cover_url: z.string().url('Must be a valid URL').optional().or(z.literal('')),
  publish_year: z.number().min(1000).max(new Date().getFullYear()).optional(),
  total_copies: z.number().min(1).default(1),
  available_copies: z.number().min(0).default(1),
})
type BookFormData = z.infer<typeof bookSchema>

type SortOption = 'newest' | 'popular' | 'rating' | 'title'
type ViewMode = 'grid' | 'list'

export const Catalog: React.FC = () => {
  const { user, isAdmin } = useAuth()
  const [books, setBooks] = useState<Book[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [viewMode, setViewMode] = useState<ViewMode>('grid')
  const [search, setSearch] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('')
  const [sort, setSort] = useState<SortOption>('newest')
  const [onlyAvailable, setOnlyAvailable] = useState(false)
  const [wishlistedIds, setWishlistedIds] = useState<Set<string>>(new Set())
  const [showAddModal, setShowAddModal] = useState(false)
  const [editingBook, setEditingBook] = useState<Book | null>(null)
  const [filterOpen, setFilterOpen] = useState(false)

  const debouncedSearch = useDebounce(search, 400)

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<BookFormData>({ resolver: zodResolver(bookSchema) })

  const fetchBooks = useCallback(async () => {
    setLoading(true)
    try {
      const data = await booksApi.getAll({
        search: debouncedSearch || undefined,
        category_id: selectedCategory || undefined,
        available: onlyAvailable || undefined,
        sort,
      })
      setBooks(data)
    } catch (err: any) {
      toast.error(err.message)
    } finally {
      setLoading(false)
    }
  }, [debouncedSearch, selectedCategory, onlyAvailable, sort])

  useEffect(() => {
    fetchBooks()
  }, [fetchBooks])

  useEffect(() => {
    categoriesApi.getAll().then(setCategories).catch(console.error)
  }, [])

  // Pre-populate wishlisted book IDs so hearts render correctly on load
  useEffect(() => {
    if (!user || isAdmin) return
    wishlistApi.getMyWishlist(user.id).then((items) => {
      setWishlistedIds(new Set(items.map((i) => i.book_id)))
    }).catch(console.error)
  }, [user?.id, isAdmin])

  const handleBorrow = async (bookId: string) => {
    if (!user) return
    try {
      const record = await borrowApi.issueBorrow(bookId, user.id)
      const title = record.book?.title || 'Book'
      const due = record.due_date ? new Date(record.due_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : ''
      toast.success(`"${title}" issued to you — due back ${due}`)
      fetchBooks()
    } catch (err: any) {
      toast.error(err.message)
    }
  }

  const handleWishlist = async (bookId: string) => {
    if (!user) return
    try {
      if (wishlistedIds.has(bookId)) {
        await wishlistApi.remove(user.id, bookId)
        setWishlistedIds((prev) => { const s = new Set(prev); s.delete(bookId); return s })
        toast.success('Removed from wishlist')
      } else {
        await wishlistApi.add(user.id, bookId)
        setWishlistedIds((prev) => new Set(prev).add(bookId))
        toast.success('Added to wishlist ❤️')
      }
    } catch (err: any) {
      toast.error(err.message)
    }
  }

  const openEditModal = (book: Book) => {
    setEditingBook(book)
    reset({
      title: book.title,
      author: book.author,
      isbn: book.isbn,
      category_id: book.category_id || '',
      description: book.description || '',
      cover_url: book.cover_url || '',
      publish_year: book.publish_year,
      total_copies: book.total_copies,
      available_copies: book.available_copies,
    })
    setShowAddModal(true)
  }

  const openAddModal = () => {
    setEditingBook(null)
    reset({
      title: '', author: '', isbn: '', description: '', cover_url: '',
      total_copies: 1, available_copies: 1,
    })
    setShowAddModal(true)
  }

  const onSubmitBook = async (data: BookFormData) => {
    try {
      if (editingBook) {
        await booksApi.update(editingBook.id, data)
        toast.success('Book updated!')
      } else {
        await booksApi.create({
          ...data,
          average_rating: 0,
          rating_count: 0,
          borrow_count: 0,
        } as any)
        toast.success('Book added!')
      }
      setShowAddModal(false)
      fetchBooks()
    } catch (err: any) {
      toast.error(err.message)
    }
  }

  const handleDelete = async (book: Book) => {
    if (!confirm(`Delete "${book.title}"?`)) return
    try {
      await booksApi.delete(book.id)
      toast.success('Book deleted')
      fetchBooks()
    } catch (err: any) {
      toast.error(err.message)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black" style={{ color: 'var(--text-primary)' }}>Book Catalog</h1>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>{books.length} books found</p>
        </div>
        {isAdmin && (
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={openAddModal}
            className="btn-primary flex items-center gap-2"
          >
            <Plus size={16} /> Add Book
          </motion.button>
        )}
      </div>

      {/* Search + Filters */}
      <div className="glass-card p-4 space-y-4">
        <div className="flex gap-3">
          {/* Search */}
          <div className="flex-1 relative">
            <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input-field pl-11 pr-10"
              placeholder="Search by title, author, or ISBN..."
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
              >
                <X size={16} />
              </button>
            )}
          </div>

          {/* View toggle */}
          <div className="flex gap-1 p-1 rounded-xl border" style={{ background: 'rgba(201,162,75,0.05)', borderColor: 'rgba(201,162,75,0.12)' }}>
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={() => setViewMode('grid')}
              className={`p-2 rounded-lg transition-all`}
              style={viewMode === 'grid'
                ? { background: 'linear-gradient(135deg,#A8832C,#C9A24B)', color: '#0B0D14' }
                : { color: 'var(--text-muted)' }}
            >
              <Grid size={16} />
            </motion.button>
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={() => setViewMode('list')}
              className={`p-2 rounded-lg transition-all`}
              style={viewMode === 'list'
                ? { background: 'linear-gradient(135deg,#A8832C,#C9A24B)', color: '#0B0D14' }
                : { color: 'var(--text-muted)' }}
            >
              <List size={16} />
            </motion.button>
          </div>

          {/* Filter toggle */}
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={() => setFilterOpen(!filterOpen)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl border text-sm font-semibold transition-all`}
            style={filterOpen
              ? { background: 'rgba(201,162,75,0.15)', borderColor: 'rgba(201,162,75,0.4)', color: '#E0C27A' }
              : { background: 'rgba(255,255,255,0.04)', borderColor: 'rgba(255,255,255,0.08)', color: 'var(--text-muted)' }}
          >
            <SlidersHorizontal size={16} />
            <span className="hidden sm:inline">Filters</span>
          </motion.button>
        </div>

        {/* Filter row */}
        <AnimatePresence>
          {filterOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="flex flex-wrap gap-3 overflow-hidden"
            >
              {/* Category filter */}
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="input-field w-auto min-w-36"
              >
                <option value="">All Genres</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>

              {/* Sort */}
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as SortOption)}
                className="input-field w-auto min-w-40"
              >
                <option value="newest">Newest First</option>
                <option value="popular">Most Popular</option>
                <option value="rating">Highest Rated</option>
                <option value="title">Title A–Z</option>
              </select>

              {/* Availability */}
              <label className="flex items-center gap-2 px-4 py-3 rounded-xl border cursor-pointer transition-all"
                style={{ background: 'rgba(201,162,75,0.04)', borderColor: 'rgba(201,162,75,0.12)' }}
                onMouseEnter={e => (e.currentTarget.style.borderColor = 'rgba(201,162,75,0.3)')}
                onMouseLeave={e => (e.currentTarget.style.borderColor = 'rgba(201,162,75,0.12)')}>
                <input
                  type="checkbox"
                  checked={onlyAvailable}
                  onChange={(e) => setOnlyAvailable(e.target.checked)}
                  className="w-4 h-4"
                  style={{ accentColor: '#C9A24B' }}
                />
                <span className="text-sm" style={{ color: 'var(--text-secondary)' }}>Available only</span>
              </label>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Category pills */}
        <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-1">
          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={() => setSelectedCategory('')}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all whitespace-nowrap flex-shrink-0`}
            style={!selectedCategory
              ? { background: 'linear-gradient(135deg,#A8832C,#C9A24B)', color: '#0B0D14' }
              : { background: 'rgba(255,255,255,0.04)', color: 'var(--text-muted)', border: '1px solid rgba(201,162,75,0.10)' }}
          >
            All
          </motion.button>
          {categories.map((cat) => (
            <motion.button
              key={cat.id}
              whileTap={{ scale: 0.95 }}
              onClick={() => setSelectedCategory(selectedCategory === cat.id ? '' : cat.id)}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all whitespace-nowrap flex-shrink-0 border`}
              style={selectedCategory === cat.id ? {
                backgroundColor: `${cat.color}30`,
                borderColor: `${cat.color}60`,
                color: cat.color,
              } : { background: 'rgba(255,255,255,0.04)', color: 'var(--text-muted)', borderColor: 'rgba(201,162,75,0.10)' }}
            >
              {cat.name}
            </motion.button>
          ))}
        </div>
      </div>

      {/* Book Grid/List */}
      <AnimatePresence mode="wait">
        {loading ? (
          <motion.div
            key="skeleton"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className={viewMode === 'grid'
              ? 'grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4'
              : 'space-y-3'
            }
          >
            {Array.from({ length: 10 }).map((_, i) => <BookCardSkeleton key={i} />)}
          </motion.div>
        ) : books.length === 0 ? (
          <EmptyState
            title="No books found"
            description="Try adjusting your search or filters to find what you're looking for."
            action={
              search ? (
                <button onClick={() => setSearch('')} className="btn-secondary">
                  Clear Search
                </button>
              ) : undefined
            }
          />
        ) : (
          <motion.div
            key={`${viewMode}-${debouncedSearch}`}
            variants={staggerContainer}
            initial="initial"
            animate="animate"
            className={viewMode === 'grid'
              ? 'grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4'
              : 'space-y-3'
            }
          >
            {books.map((book) => (
              <BookCard
                key={book.id}
                book={book}
                viewMode={viewMode}
                onBorrow={!isAdmin ? handleBorrow : undefined}
                onWishlist={!isAdmin ? handleWishlist : undefined}
                isWishlisted={wishlistedIds.has(book.id)}
              />
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Add/Edit Book Modal */}
      <Modal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        title={editingBook ? 'Edit Book' : 'Add New Book'}
        size="lg"
      >
        <form onSubmit={handleSubmit(onSubmitBook)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5">Title *</label>
              <input {...register('title')} className="input-field" placeholder="Book title" />
              {errors.title && <p className="text-xs text-red-400 mt-1">{errors.title.message}</p>}
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5">Author *</label>
              <input {...register('author')} className="input-field" placeholder="Author name" />
              {errors.author && <p className="text-xs text-red-400 mt-1">{errors.author.message}</p>}
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5">ISBN *</label>
              <input {...register('isbn')} className="input-field" placeholder="978-..." />
              {errors.isbn && <p className="text-xs text-red-400 mt-1">{errors.isbn.message}</p>}
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5">Category</label>
              <select {...register('category_id')} className="input-field">
                <option value="">Select category</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5">Total Copies</label>
              <input
                {...register('total_copies', { valueAsNumber: true })}
                type="number" min="1"
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5">Available Copies</label>
              <input
                {...register('available_copies', { valueAsNumber: true })}
                type="number" min="0"
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5">Publish Year</label>
              <input
                {...register('publish_year', { valueAsNumber: true })}
                type="number" min="1000" max={new Date().getFullYear()}
                className="input-field"
                placeholder="2023"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5">Cover Image URL</label>
              <input
                {...register('cover_url')}
                className="input-field"
                placeholder="https://..."
              />
              {errors.cover_url && <p className="text-xs text-red-400 mt-1">{errors.cover_url.message}</p>}
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1.5">Description</label>
            <textarea
              {...register('description')}
              rows={3}
              className="input-field resize-none"
              placeholder="Brief description..."
            />
          </div>
          <div className="flex gap-3 pt-2">
            <motion.button
              type="submit"
              disabled={isSubmitting}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="btn-primary flex-1 disabled:opacity-50"
            >
              {isSubmitting ? 'Saving...' : editingBook ? 'Update Book' : 'Add Book'}
            </motion.button>
            <button
              type="button"
              onClick={() => setShowAddModal(false)}
              className="btn-secondary"
            >
              Cancel
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
