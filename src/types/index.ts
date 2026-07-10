export type UserRole = 'admin' | 'member'

export interface UserProfile {
  id: string
  email: string
  full_name: string
  avatar_url?: string
  role: UserRole
  phone?: string
  address?: string
  joined_at: string
  books_read: number
  favorite_genre?: string
  is_active: boolean
}

export interface Category {
  id: string
  name: string
  slug: string
  description?: string
  color: string
  icon?: string
  book_count?: number
  created_at: string
}

export type BookSource = 'local' | 'external'

export interface Book {
  id: string
  title: string
  author: string
  isbn?: string
  description?: string
  cover_url?: string
  publish_year?: number
  total_copies: number
  available_copies: number
  category_id?: string
  category?: Category
  average_rating: number
  rating_count: number
  borrow_count: number
  source: BookSource
  external_id?: string
  ai_summary?: string
  ai_summary_generated_at?: string
  created_at: string
  updated_at: string
}

// Instant-issue: no pending/approval
export type BorrowStatus = 'issued' | 'returned' | 'overdue'

export interface BorrowRecord {
  id: string
  book_id: string
  user_id: string
  status: BorrowStatus
  issue_date: string
  due_date: string
  return_date?: string
  extended_by?: string
  condition_notes?: string
  created_at: string
  book?: Book
  user?: UserProfile
}

export interface Fine {
  id: string
  borrow_record_id: string
  user_id: string
  amount: number
  days_overdue: number
  is_paid: boolean
  is_waived: boolean
  paid_at?: string
  created_at: string
  borrow_record?: BorrowRecord
  user?: UserProfile
}

export interface Wishlist {
  id: string
  user_id: string
  book_id: string
  created_at: string
  book?: Book
  notified: boolean
}

export interface Review {
  id: string
  book_id: string
  user_id: string
  rating: number
  comment?: string
  created_at: string
  updated_at: string
  user?: UserProfile
}

export type NotificationType =
  | 'borrow_issued'
  | 'return_confirmed'
  | 'due_reminder'
  | 'due_extended'
  | 'overdue_alert'
  | 'fine_added'
  | 'fine_waived'
  | 'wishlist_available'

export interface Notification {
  id: string
  user_id: string
  type: NotificationType
  title: string
  message: string
  is_read: boolean
  link?: string
  created_at: string
}

export interface DashboardStats {
  totalBooks: number
  totalMembers: number
  activeBorrows: number
  overdueCount: number
  totalFines: number
  booksAddedThisMonth: number
}

export interface BorrowTrend {
  date: string
  borrows: number
  returns: number
}

export interface GenrePopularity {
  genre: string
  count: number
  color: string
}

export interface TopBook {
  title: string
  author: string
  borrow_count: number
  cover_url?: string
}

// Open Library search result shape
export interface OpenLibraryBook {
  key: string
  title: string
  author_name?: string[]
  cover_i?: number
  first_publish_year?: number
  isbn?: string[]
  subject?: string[]
  language?: string[]
}

export interface GutenbergBook {
  id: number
  title: string
  authors: { name: string }[]
  formats: Record<string, string>
  download_count: number
}
