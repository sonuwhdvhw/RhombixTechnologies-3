import { supabase } from './supabase'
import { DEFAULT_BORROW_DAYS, FINE_PER_DAY } from './constants'
import type {
  Book, Category, BorrowRecord, Fine, Wishlist, Review,
  Notification, UserProfile, DashboardStats, BorrowTrend,
  GenrePopularity, TopBook,
} from '@/types'

// ─── BOOKS ─────────────────────────────────────────────────────────────────

export const booksApi = {
  async getAll(params?: {
    search?: string
    category_id?: string
    available?: boolean
    sort?: 'newest' | 'popular' | 'rating' | 'title'
    source?: 'local' | 'external'
  }) {
    let q = supabase.from('books').select('*, category:categories(*)')
    if (params?.search) {
      q = q.or(`title.ilike.%${params.search}%,author.ilike.%${params.search}%,isbn.ilike.%${params.search}%`)
    }
    if (params?.category_id) q = q.eq('category_id', params.category_id)
    if (params?.available)   q = q.gt('available_copies', 0)
    if (params?.source)      q = q.eq('source', params.source)
    switch (params?.sort) {
      case 'newest':  q = q.order('created_at', { ascending: false }); break
      case 'popular': q = q.order('borrow_count', { ascending: false }); break
      case 'rating':  q = q.order('average_rating', { ascending: false }); break
      case 'title':   q = q.order('title', { ascending: true }); break
      default:        q = q.order('created_at', { ascending: false })
    }
    const { data, error } = await q
    if (error) throw error
    return data as Book[]
  },

  async getById(id: string) {
    const { data, error } = await supabase
      .from('books').select('*, category:categories(*)')
      .eq('id', id).single()
    if (error) throw error
    return data as Book
  },

  async create(book: Omit<Book, 'id' | 'created_at' | 'updated_at' | 'average_rating' | 'rating_count' | 'borrow_count'>) {
    const { data, error } = await supabase
      .from('books').insert(book).select().single()
    if (error) throw error
    return data as Book
  },

  async update(id: string, book: Partial<Book>) {
    const { data, error } = await supabase
      .from('books').update({ ...book, updated_at: new Date().toISOString() })
      .eq('id', id).select().single()
    if (error) throw error
    return data as Book
  },

  async delete(id: string) {
    const { error } = await supabase.from('books').delete().eq('id', id)
    if (error) throw error
  },

  // Upsert an external book (from Open Library / Gutenberg) into local books table
  // source is ALWAYS forced to 'external' here — never overridable by caller
  async upsertExternal(book: Omit<Book, 'id' | 'created_at' | 'updated_at' | 'average_rating' | 'rating_count' | 'borrow_count'>) {
    const extId = book.external_id

    // If we have an external_id, check if it already exists first
    if (extId) {
      const { data: existing } = await supabase
        .from('books').select('*').eq('external_id', extId).maybeSingle()
      if (existing) return existing as Book
    }

    // Always force source = 'external' — RLS policy requires this for member inserts
    const payload = {
      ...book,
      source: 'external' as const,  // hardcoded — never 'local' through this path
    }

    const { data, error } = await supabase
      .from('books').insert(payload).select().single()

    if (error) {
      // Duplicate isbn — find and return existing book
      if (error.code === '23505' && book.isbn) {
        const { data: existing } = await supabase
          .from('books').select('*').eq('isbn', book.isbn).maybeSingle()
        if (existing) return existing as Book
      }
      console.error('[upsertExternal] error:', error)
      throw new Error(error.message)
    }
    return data as Book
  },
}

// ─── CATEGORIES ────────────────────────────────────────────────────────────

export const categoriesApi = {
  async getAll() {
    const { data, error } = await supabase
      .from('categories').select('*').order('name')
    if (error) throw error
    return data as Category[]
  },
  async create(cat: Omit<Category, 'id' | 'created_at' | 'book_count'>) {
    const { data, error } = await supabase
      .from('categories').insert(cat).select().single()
    if (error) throw error
    return data as Category
  },
}

// ─── BORROW RECORDS (instant-issue) ────────────────────────────────────────

export const borrowApi = {
  /** Instantly issue a book — no approval step */
  async issueBorrow(bookId: string, userId: string): Promise<BorrowRecord> {
    const now    = new Date()
    const dueDate = new Date()
    dueDate.setDate(dueDate.getDate() + DEFAULT_BORROW_DAYS)

    const payload = {
      book_id:    bookId,
      user_id:    userId,
      status:     'issued',
      issue_date: now.toISOString(),
      due_date:   dueDate.toISOString(),
    }

    console.log('[borrow] inserting:', payload)

    const { data, error } = await supabase
      .from('borrow_records')
      .insert(payload)
      .select('*, book:books(*, category:categories(*))')
      .single()

    if (error) {
      console.error('[borrow] Supabase error:', error)
      // If column doesn't exist yet (old schema), give a clear message
      if (error.message?.includes('column') || error.message?.includes('issue_date')) {
        throw new Error('Database schema is outdated — run the migration SQL in Supabase. See console for details.')
      }
      throw new Error(error.message)
    }
    return data as BorrowRecord
  },

  async returnBook(id: string, conditionNotes?: string): Promise<BorrowRecord> {
    const { data, error } = await supabase
      .from('borrow_records')
      .update({
        status: 'returned',
        return_date: new Date().toISOString(),
        condition_notes: conditionNotes,
      })
      .eq('id', id)
      .select('*, book:books(*)')
      .single()
    if (error) throw error
    return data as BorrowRecord
  },

  /** Admin: extend or shorten due date */
  async updateDueDate(id: string, newDueDate: string, adminId: string): Promise<BorrowRecord> {
    const { data, error } = await supabase
      .from('borrow_records')
      .update({ due_date: newDueDate, extended_by: adminId })
      .eq('id', id)
      .select('*, book:books(*), user:profiles(*)')
      .single()
    if (error) throw error
    return data as BorrowRecord
  },

  /** Admin: manually mark returned */
  async adminReturn(id: string): Promise<BorrowRecord> {
    return borrowApi.returnBook(id)
  },

  async getMyBorrows(userId: string): Promise<BorrowRecord[]> {
    const { data, error } = await supabase
      .from('borrow_records')
      .select('*, book:books(*, category:categories(*))')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
    if (error) throw error
    return data as BorrowRecord[]
  },

  async getAllBorrows(filters?: { status?: string; userId?: string }): Promise<BorrowRecord[]> {
    let q = supabase
      .from('borrow_records')
      .select('*, book:books(*), user:profiles(*)')
      .order('created_at', { ascending: false })
    if (filters?.status) q = q.eq('status', filters.status)
    if (filters?.userId) q = q.eq('user_id', filters.userId)
    const { data, error } = await q
    if (error) throw error
    return data as BorrowRecord[]
  },

  async getIssuedBooks(): Promise<BorrowRecord[]> {
    const { data, error } = await supabase
      .from('borrow_records')
      .select('*, book:books(*, category:categories(*)), user:profiles(*)')
      .in('status', ['issued', 'overdue'])
      .order('due_date', { ascending: true })
    if (error) throw error
    return data as BorrowRecord[]
  },
}

// ─── FINES ────────────────────────────────────────────────────────────────

export const finesApi = {
  async getMyFines(userId: string): Promise<Fine[]> {
    const { data, error } = await supabase
      .from('fines')
      .select('*, borrow_record:borrow_records(*, book:books(*))')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
    if (error) throw error
    return data as Fine[]
  },
  async getAllFines(): Promise<Fine[]> {
    const { data, error } = await supabase
      .from('fines')
      .select('*, borrow_record:borrow_records(*, book:books(*)), user:profiles(*)')
      .order('created_at', { ascending: false })
    if (error) throw error
    return data as Fine[]
  },
  async waive(id: string) {
    const { data, error } = await supabase
      .from('fines').update({ is_waived: true }).eq('id', id).select().single()
    if (error) throw error
    return data as Fine
  },
  async markPaid(id: string) {
    const { data, error } = await supabase
      .from('fines')
      .update({ is_paid: true, paid_at: new Date().toISOString() })
      .eq('id', id).select().single()
    if (error) throw error
    return data as Fine
  },
  calculateFine: (daysOverdue: number) => Math.max(0, daysOverdue * FINE_PER_DAY),
}

// ─── WISHLIST ─────────────────────────────────────────────────────────────

export const wishlistApi = {
  async getMyWishlist(userId: string): Promise<Wishlist[]> {
    const { data, error } = await supabase
      .from('wishlists')
      .select('*, book:books(*, category:categories(*))')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
    if (error) throw error
    return data as Wishlist[]
  },
  async add(userId: string, bookId: string): Promise<Wishlist> {
    const { data, error } = await supabase
      .from('wishlists').insert({ user_id: userId, book_id: bookId })
      .select('*, book:books(*)').single()
    if (error) throw error
    return data as Wishlist
  },
  async remove(userId: string, bookId: string) {
    const { error } = await supabase.from('wishlists')
      .delete().eq('user_id', userId).eq('book_id', bookId)
    if (error) throw error
  },
  async isWishlisted(userId: string, bookId: string): Promise<boolean> {
    const { data } = await supabase.from('wishlists').select('id')
      .eq('user_id', userId).eq('book_id', bookId).single()
    return !!data
  },
}

// ─── REVIEWS ─────────────────────────────────────────────────────────────

export const reviewsApi = {
  async getBookReviews(bookId: string): Promise<Review[]> {
    const { data, error } = await supabase
      .from('reviews').select('*, user:profiles(*)')
      .eq('book_id', bookId).order('created_at', { ascending: false })
    if (error) throw error
    return data as Review[]
  },
  async upsert(review: { book_id: string; user_id: string; rating: number; comment?: string }): Promise<Review> {
    const { data, error } = await supabase
      .from('reviews')
      .upsert(review, { onConflict: 'book_id,user_id' })
      .select('*, user:profiles(*)').single()
    if (error) throw error
    return data as Review
  },
}

// ─── NOTIFICATIONS ────────────────────────────────────────────────────────

export const notificationsApi = {
  async getMyNotifications(userId: string): Promise<Notification[]> {
    const { data, error } = await supabase
      .from('notifications').select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false }).limit(50)
    if (error) throw error
    return data as Notification[]
  },
  async markRead(id: string) {
    const { error } = await supabase
      .from('notifications').update({ is_read: true }).eq('id', id)
    if (error) throw error
  },
  async markAllRead(userId: string) {
    const { error } = await supabase
      .from('notifications').update({ is_read: true }).eq('user_id', userId)
    if (error) throw error
  },
}

// ─── PROFILES ────────────────────────────────────────────────────────────

export const profilesApi = {
  async getProfile(userId: string): Promise<UserProfile> {
    const { data, error } = await supabase
      .from('profiles').select('*').eq('id', userId).single()
    if (error) throw error
    return data as UserProfile
  },
  async updateProfile(userId: string, updates: Partial<UserProfile>): Promise<UserProfile> {
    const { data, error } = await supabase
      .from('profiles').update(updates).eq('id', userId).select().single()
    if (error) throw error
    return data as UserProfile
  },
  async getAllMembers(): Promise<UserProfile[]> {
    const { data, error } = await supabase
      .from('profiles').select('*').order('joined_at', { ascending: false })
    if (error) throw error
    return data as UserProfile[]
  },
  async uploadAvatar(userId: string, file: File): Promise<string> {
    const ext = file.name.split('.').pop()
    const path = `avatars/${userId}.${ext}`
    const { error } = await supabase.storage.from('avatars').upload(path, file, { upsert: true })
    if (error) throw error
    const { data } = supabase.storage.from('avatars').getPublicUrl(path)
    return data.publicUrl
  },
  async banMember(userId: string, ban: boolean): Promise<UserProfile> {
    const { data, error } = await supabase
      .from('profiles').update({ is_active: !ban }).eq('id', userId).select().single()
    if (error) throw error
    return data as UserProfile
  },
}

// ─── ANALYTICS ────────────────────────────────────────────────────────────

export const analyticsApi = {
  async getDashboardStats(): Promise<DashboardStats> {
    const [books, members, active, overdue, fines, newBooks] = await Promise.all([
      supabase.from('books').select('id', { count: 'exact', head: true }),
      supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'member'),
      supabase.from('borrow_records').select('id', { count: 'exact', head: true }).in('status', ['issued']),
      supabase.from('borrow_records').select('id', { count: 'exact', head: true }).eq('status', 'overdue'),
      supabase.from('fines').select('amount').eq('is_paid', false).eq('is_waived', false),
      supabase.from('books').select('id', { count: 'exact', head: true })
        .gte('created_at', new Date(new Date().setDate(1)).toISOString()),
    ])
    return {
      totalBooks: books.count || 0,
      totalMembers: members.count || 0,
      activeBorrows: active.count || 0,
      overdueCount: overdue.count || 0,
      totalFines: (fines.data || []).reduce((s, f) => s + f.amount, 0),
      booksAddedThisMonth: newBooks.count || 0,
    }
  },

  async getBorrowTrends(days = 30): Promise<BorrowTrend[]> {
    const start = new Date()
    start.setDate(start.getDate() - days)
    const { data } = await supabase
      .from('borrow_records').select('issue_date, return_date, status')
      .gte('issue_date', start.toISOString())

    const map: Record<string, { borrows: number; returns: number }> = {}
    for (let i = 0; i < days; i++) {
      const d = new Date(start); d.setDate(d.getDate() + i)
      map[d.toISOString().split('T')[0]] = { borrows: 0, returns: 0 }
    }
    ;(data || []).forEach((r: any) => {
      const bd = r.issue_date?.split('T')[0]; if (map[bd]) map[bd].borrows++
      if (r.return_date) {
        const rd = r.return_date.split('T')[0]; if (map[rd]) map[rd].returns++
      }
    })
    return Object.entries(map).map(([date, v]) => ({ date, ...v }))
  },

  async getTopBooks(limit = 10): Promise<TopBook[]> {
    const { data, error } = await supabase.from('books')
      .select('title, author, borrow_count, cover_url')
      .order('borrow_count', { ascending: false }).limit(limit)
    if (error) throw error
    return data as TopBook[]
  },

  async getGenrePopularity(): Promise<GenrePopularity[]> {
    const { data } = await supabase.from('borrow_records')
      .select('book:books(category:categories(name, color))')
    const map: Record<string, { count: number; color: string }> = {}
    ;(data || []).forEach((r: any) => {
      const cat = r.book?.category
      if (cat?.name) {
        if (!map[cat.name]) map[cat.name] = { count: 0, color: cat.color }
        map[cat.name].count++
      }
    })
    return Object.entries(map).map(([genre, { count, color }]) => ({ genre, count, color }))
      .sort((a, b) => b.count - a.count)
  },
}
