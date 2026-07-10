import { supabase } from './supabase'

export interface ReadingProgress {
  id?: string
  user_id: string
  book_id: string
  location: string      // epubjs CFI or PDF page number as string
  percent_read: number
  updated_at?: string
}

export const readingProgressApi = {
  async get(userId: string, bookId: string): Promise<ReadingProgress | null> {
    const { data } = await supabase
      .from('reading_progress')
      .select('*')
      .eq('user_id', userId)
      .eq('book_id', bookId)
      .single()
    return data ?? null
  },

  async upsert(progress: Omit<ReadingProgress, 'id' | 'updated_at'>): Promise<void> {
    await supabase
      .from('reading_progress')
      .upsert(
        { ...progress, updated_at: new Date().toISOString() },
        { onConflict: 'user_id,book_id' }
      )
  },
}
