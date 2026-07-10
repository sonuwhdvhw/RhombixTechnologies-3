import { useState, useEffect, useCallback } from 'react'
import { booksApi } from '@/lib/api'
import type { Book } from '@/types'

interface UseBooksOptions {
  search?: string
  category_id?: string
  available?: boolean
  sort?: 'newest' | 'popular' | 'rating' | 'title'
}

export function useBooks(options: UseBooksOptions = {}) {
  const [books, setBooks] = useState<Book[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchBooks = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await booksApi.getAll(options)
      setBooks(data)
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [options.search, options.category_id, options.available, options.sort])

  useEffect(() => {
    fetchBooks()
  }, [fetchBooks])

  return { books, loading, error, refetch: fetchBooks }
}

export function useBook(id: string) {
  const [book, setBook] = useState<Book | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!id) return
    setLoading(true)
    booksApi
      .getById(id)
      .then(setBook)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [id])

  return { book, loading, error }
}
