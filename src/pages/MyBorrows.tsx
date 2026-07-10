import React, { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { BookOpen, CheckCircle, AlertTriangle, RotateCcw } from 'lucide-react'
import { borrowApi } from '@/lib/api'
import { useAuth } from '@/hooks/useAuth'
import { EmptyState } from '@/components/ui/EmptyState'
import { Modal } from '@/components/ui/Modal'
import { Skeleton } from '@/components/ui/SkeletonLoader'
import { staggerContainer, staggerItem, fadeInUp } from '@/animations/variants'
import type { BorrowRecord } from '@/types'
import toast from 'react-hot-toast'
import { format, isPast, differenceInDays } from 'date-fns'
import { getGenreStyle } from '@/lib/constants'

const DaysLeftBadge: React.FC<{ dueDate: string; status: string }> = ({ dueDate, status }) => {
  if (status === 'returned') return null
  const due = new Date(dueDate)
  const overdue = isPast(due)
  const days = Math.abs(differenceInDays(due, new Date()))
  if (overdue) return (
    <span className="badge border text-xs animate-pulse"
      style={{ background: 'rgba(166,48,76,0.2)', color: '#e07090', borderColor: 'rgba(166,48,76,0.35)' }}>
      Overdue {days}d
    </span>
  )
  if (days <= 3) return (
    <span className="badge border text-xs"
      style={{ background: 'rgba(201,162,75,0.15)', color: '#E0C27A', borderColor: 'rgba(201,162,75,0.3)' }}>
      {days}d left
    </span>
  )
  return (
    <span className="badge border text-xs"
      style={{ background: 'rgba(27,138,107,0.15)', color: '#2aab87', borderColor: 'rgba(27,138,107,0.3)' }}>
      {days}d left
    </span>
  )
}

const TimelineItem: React.FC<{ record: BorrowRecord; onReturn: () => void }> = ({ record, onReturn }) => {
  const isOverdue = record.status === 'issued' && isPast(new Date(record.due_date))
  const canReturn = record.status === 'issued' || record.status === 'overdue'
  const genre = getGenreStyle(record.book?.category?.slug)

  const iconStyle = record.status === 'returned'
    ? { background: 'rgba(27,138,107,0.18)', color: '#2aab87' }
    : isOverdue || record.status === 'overdue'
      ? { background: 'rgba(166,48,76,0.18)', color: '#e07090' }
      : { background: 'rgba(201,162,75,0.12)', color: '#C9A24B' }

  const statusBadgeStyle = record.status === 'returned'
    ? { background: 'rgba(27,138,107,0.15)', color: '#2aab87', borderColor: 'rgba(27,138,107,0.3)' }
    : isOverdue || record.status === 'overdue'
      ? { background: 'rgba(166,48,76,0.15)', color: '#e07090', borderColor: 'rgba(166,48,76,0.3)' }
      : { background: 'rgba(60,95,160,0.15)', color: '#7295d4', borderColor: 'rgba(60,95,160,0.3)' }

  return (
    <motion.div variants={staggerItem} className="flex gap-4">
      <div className="flex flex-col items-center">
        <div className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0" style={iconStyle}>
          {record.status === 'returned' ? <CheckCircle size={18} /> :
           isOverdue || record.status === 'overdue' ? <AlertTriangle size={18} /> : <BookOpen size={18} />}
        </div>
        <div className="w-px flex-1 mt-2" style={{ background: 'rgba(201,162,75,0.12)' }} />
      </div>

      <div className="flex-1 glass-card p-4 mb-4 transition-all"
        onMouseEnter={e => (e.currentTarget.style.borderColor = 'rgba(201,162,75,0.22)')}
        onMouseLeave={e => (e.currentTarget.style.borderColor = '')}>
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex gap-3 min-w-0">
            <div className="w-12 h-16 rounded-lg overflow-hidden flex-shrink-0 relative"
              style={{ background: 'var(--ink-800)' }}>
              {record.book?.cover_url ? (
                <img src={record.book.cover_url} alt={record.book.title} className="w-full h-full object-cover" />
              ) : (
                <div className={`w-full h-full flex items-center justify-center bg-gradient-to-br ${genre.gradient}`}>
                  <BookOpen size={14} className="text-white/60" />
                </div>
              )}
            </div>
            <div className="min-w-0">
              <p className="font-bold truncate" style={{ color: 'var(--text-primary)' }}>{record.book?.title}</p>
              <p className="text-sm truncate" style={{ color: 'var(--text-secondary)' }}>{record.book?.author}</p>
            </div>
          </div>
          <div className="flex flex-col gap-1 items-end">
            <span className="badge border text-xs font-semibold" style={statusBadgeStyle}>
              {record.status === 'returned' ? 'Returned' : isOverdue ? 'Overdue' : 'Issued'}
            </span>
            {record.status !== 'returned' && <DaysLeftBadge dueDate={record.due_date} status={record.status} />}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-3 text-xs">
          <div>
            <p style={{ color: 'var(--text-muted)' }}>Issued</p>
            <p className="font-medium font-mono" style={{ color: 'var(--text-primary)' }}>{format(new Date(record.issue_date), 'MMM d, yyyy')}</p>
          </div>
          <div>
            <p style={{ color: 'var(--text-muted)' }}>Due Date</p>
            <p className="font-medium font-mono" style={{ color: isOverdue ? '#e07090' : 'var(--text-primary)' }}>
              {format(new Date(record.due_date), 'MMM d, yyyy')}
            </p>
          </div>
          {record.return_date && (
            <div>
              <p style={{ color: 'var(--text-muted)' }}>Returned</p>
              <p className="font-medium font-mono" style={{ color: '#2aab87' }}>{format(new Date(record.return_date), 'MMM d, yyyy')}</p>
            </div>
          )}
        </div>

        {canReturn && (
          <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }} onClick={onReturn}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all"
            style={{ background: 'rgba(27,138,107,0.15)', color: '#2aab87', borderColor: 'rgba(27,138,107,0.3)' }}
            onMouseEnter={e => (e.currentTarget.style.background = 'rgba(27,138,107,0.25)')}
            onMouseLeave={e => (e.currentTarget.style.background = 'rgba(27,138,107,0.15)')}>
            <RotateCcw size={13} /> Return Book
          </motion.button>
        )}
      </div>
    </motion.div>
  )
}

export const MyBorrows: React.FC = () => {
  const { user } = useAuth()
  const [records, setRecords] = useState<BorrowRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [returning, setReturning] = useState<BorrowRecord | null>(null)
  const [conditionNotes, setConditionNotes] = useState('')
  const [filter, setFilter] = useState('all')

  useEffect(() => {
    if (!user) return
    borrowApi.getMyBorrows(user.id).then(setRecords).catch(console.error).finally(() => setLoading(false))
  }, [user])

  const handleReturn = async () => {
    if (!returning) return
    try {
      await borrowApi.returnBook(returning.id, conditionNotes)
      setRecords(prev => prev.map(r => r.id === returning.id
        ? { ...r, status: 'returned', return_date: new Date().toISOString() } : r))
      toast.success('Book returned successfully!')
      setReturning(null); setConditionNotes('')
    } catch (err: any) { toast.error(err.message) }
  }

  const filters = ['all', 'issued', 'returned', 'overdue']
  const filtered = filter === 'all' ? records : records.filter(r => {
    if (filter === 'overdue') return (r.status === 'overdue' || (r.status === 'issued' && isPast(new Date(r.due_date))))
    return r.status === filter
  })

  return (
    <div className="space-y-6">
      <motion.div variants={fadeInUp} initial="initial" animate="animate">
        <h1 className="text-2xl font-black mb-1" style={{ color: 'var(--text-primary)' }}>My Borrowed Books</h1>
        <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>Your complete borrowing timeline</p>
      </motion.div>

      <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-1">
        {filters.map(f => (
          <motion.button key={f} whileTap={{ scale: 0.95 }} onClick={() => setFilter(f)}
            className="px-4 py-2 rounded-xl text-xs font-semibold capitalize whitespace-nowrap transition-all"
            style={filter === f
              ? { background: 'linear-gradient(135deg,#A8832C,#C9A24B)', color: '#0B0D14' }
              : { background: 'rgba(255,255,255,0.04)', color: 'var(--text-muted)', border: '1px solid rgba(201,162,75,0.10)' }}>
            {f}
          </motion.button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-4">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-32 w-full" />)}</div>
      ) : filtered.length === 0 ? (
        <EmptyState title="No borrows found"
          description="You haven't borrowed any books yet. Browse the catalog to get started!"
          action={<a href="/catalog" className="btn-primary">Browse Catalog</a>} />
      ) : (
        <motion.div variants={staggerContainer} initial="initial" animate="animate" className="relative">
          {filtered.map(record => (
            <TimelineItem key={record.id} record={record} onReturn={() => setReturning(record)} />
          ))}
        </motion.div>
      )}

      <Modal isOpen={!!returning} onClose={() => setReturning(null)} title="Return Book" size="sm">
        <div className="space-y-4">
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            Returning: <span className="font-bold" style={{ color: 'var(--text-primary)' }}>{returning?.book?.title}</span>
          </p>
          <div>
            <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Condition Notes (optional)
            </label>
            <textarea value={conditionNotes} onChange={e => setConditionNotes(e.target.value)}
              rows={3} className="input-field resize-none" placeholder="Any damage or notes about the book's condition..." />
          </div>
          <div className="flex gap-3">
            <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
              onClick={handleReturn} className="btn-primary flex-1">Confirm Return</motion.button>
            <button onClick={() => setReturning(null)} className="btn-secondary">Cancel</button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
