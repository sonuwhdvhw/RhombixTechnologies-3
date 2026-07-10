/**
 * Client-side overdue detection helper.
 * Calls the Supabase RPC to process overdue borrows and create fines.
 * Can be triggered by admins or called on admin dashboard load.
 */
import { supabase } from './supabase'

export async function processOverdueBorrows(): Promise<{ processed: boolean; error?: string }> {
  const { error } = await supabase.rpc('process_overdue_borrows')
  if (error) {
    console.warn('Overdue processing error:', error.message)
    return { processed: false, error: error.message }
  }
  return { processed: true }
}
