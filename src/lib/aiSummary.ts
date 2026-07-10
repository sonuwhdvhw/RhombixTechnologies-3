/**
 * AI Summary client helper.
 * Calls the backend /api/books/:id/generate-summary (never exposes the key).
 * Falls back gracefully if no backend is configured (shows a friendly message).
 */
import { supabase } from './supabase'
import type { Book } from '@/types'

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL as string | undefined

const NINETY_DAYS_MS = 90 * 24 * 60 * 60 * 1000

export function summaryIsStale(book: Book): boolean {
  if (!book.ai_summary || !book.ai_summary_generated_at) return true
  return Date.now() - new Date(book.ai_summary_generated_at).getTime() > NINETY_DAYS_MS
}

export async function generateSummary(bookId: string): Promise<string> {
  if (!BACKEND_URL) {
    throw new Error('AI summaries require the backend API. Add VITE_BACKEND_URL to your .env.')
  }

  // Get current session token
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) throw new Error('Not authenticated')

  const res = await fetch(`${BACKEND_URL}/api/books/${bookId}/generate-summary`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${session.access_token}`,
    },
  })

  if (res.status === 429) throw new Error('Daily summary limit reached (20/day). Try again tomorrow.')
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new Error(body.error || `Server error ${res.status}`)
  }

  const { summary } = await res.json()
  return summary as string
}
