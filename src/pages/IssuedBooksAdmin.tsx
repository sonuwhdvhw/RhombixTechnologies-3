import React, { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  BookMarked, AlertTriangle, RotateCcw, Search, X,
  Calendar, ChevronDown, CheckCircle, Clock,
} from 'lucide-react'
import { borrowApi } from '@/lib/api'
import { useAuth } from '@/hooks/useAuth'
import { useDebounce } from '@/hooks/useDebounce'
import { StatCard } from '@/components/ui/StatCard'
import { EmptyState } from '@/components/ui/EmptyState'
import { Skeleton } from '@/components/ui/SkeletonLoader'
import { Modal } from '@/components/ui/Modal'
import { staggerContainer, staggerItem, fadeInUp } from '@/animations/variants'
import type { BorrowRecord } from '@/types'
import toast from 'react-hot-toast'
import { format, formatDistance, isPast, differenceInDays, addDays } from 'date-fns'
import { BookOpen, Users, TrendingDown } from 'lucide-react'
import { processOverdueBorrows } from '@/lib/overdue'

export const IssuedBooksAdmin: React.FC = () => {
  const { user } = useAuth()
  const [records, setRecords] = useState<BorrowRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filterOverdue, setFilterOverdue] = useState(false)
  const [extendRecord, setExtendRecord] = useState<BorrowRecord | null>(null)
  const [extendDays, setExtendDays] = useState(7)
  const [customDate, setCustomDate] = useState('')
  const debouncedSearch = useDebounce(search, 300)

  useEffect(() => {
    processOverdueBorrows().catch(console.error)
    borrowApi.getIssuedBooks().then(setRecords).catch(console.error).finally(() => setLoading(false))
  }, [])

  const handleReturn = async (id: string) => {
    try {
      await borrowApi.adminReturn(id)
      setRecords(prev => prev.map(r => r.id === id ? { ...r, status: 'returned', return_date: new Date().toISOString() } : r))
      toast.success('Marked as returned')
    } catch (err: any) { toast.error(err.message) }
  }

  const handleExtend = async () => {
    if (!extendRecord || !user) return
    try {
      const newDate = customDate
        ? new Date(customDate).toISOString()
        : addDays(new Date(extendRecord.due_date), extendDays).toISOString()
      const updated = await borrowApi.updateDueDate(extendRecord.id, newDate, user.id)
      setRecords(prev => prev.map(r => r.id === extendRecord.id ? { ...r, due_date: updated.due_date } : r))
      toast.success(`Due date extended to ${format(new Date(newDate), 'MMM d, yyyy')}`)
      setExtendRecord(null); setCustomDate('')
    } catch (err: any) { toast.error(err.message) }
  }

  const filtered = records.filter(r => {
    const isOverdue = r.status === 'overdue' || (r.status === 'issued' && isPast(new Date(r.due_date)))
    if (filterOverdue && !isOverdue) return false
    if (!debouncedSearch) return true
    const q = debouncedSearch.toLowerCase()
    return r.book?.title?.toLowerCase().includes(q) ||
      r.user?.full_name?.toLowerCase().includes(q) ||
      r.user?.email?.toLowerCase().includes(q)
  })

  const overdueCount = records.filter(r => r.status === 'overdue' || (r.status === 'issued' && isPast(new Date(r.due_date)))).length
  const issuedCount = records.filter(r => r.status === 'issued' && !isPast(new Date(r.due_date))).length

  return (
    <div className="space-y-6">
      <motion.div variants={fadeInUp} initial="initial" animate="animate">
        <h1 className="text-2xl font-black text-slate-100 mb-1">Issued Books</h1>
        <p className="text-slate-400 text-sm">All currently issued books across all members</p>
      </motion.div>

      {/* Stats strip */}
      {!loading && (
        <motion.div variants={staggerContainer} initial="initial" animate="animate"
          className="grid grid-cols-3 gap-4">
          <StatCard title="Currently Issued" value={issuedCount} icon={<BookOpen size={20} />} iconColor="text-violet-400" />
          <StatCard title="Overdue" value={overdueCount} icon={<AlertTriangle size={20} />} iconColor="text-red-400" />
          <StatCard title="Total Active" value={records.length} icon={<Users size={20} />} iconColor="text-cyan-400" />
        </motion.div>
      )}

      {/* Filters */}
      <motion.div variants={fadeInUp} initial="initial" animate="animate" className="glass-card p-4 flex gap-3 flex-wrap">
        <div className="flex-1 relative min-w-48">
          <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />
          <input value={search} onChange={e => setSearch(e.target.value)}
            className="input-field pl-10 pr-8" placeholder="Search by book or member..." />
          {search && <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500"><X size={14} /></button>}
        </div>
        <motion.button whileTap={{ scale: 0.95 }} onClick={() => setFilterOverdue(!filterOverdue)}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border transition-all ${
            filterOverdue ? 'bg-red-500/20 border-red-500/40 text-red-300' : 'bg-white/5 border-white/10 text-slate-400 hover:text-slate-200'}`}>
          <AlertTriangle size={15} /> Overdue only
        </motion.button>
      </motion.div>

      {loading ? (
        <div className="space-y-3">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-28 w-full rounded-2xl" />)}</div>
      ) : filtered.length === 0 ? (
        <EmptyState title="No issued books found" description="All books have been returned or filters match nothing." />
      ) : (
        <motion.div variants={staggerContainer} initial="initial" animate="animate" className="space-y-3">
          <AnimatePresence>
            {filtered.map(record => {
              const isOverdue = record.status === 'overdue' || (record.status === 'issued' && isPast(new Date(record.due_date)))
              const daysLeft = differenceInDays(new Date(record.due_date), new Date())

              return (
                <motion.div key={record.id} variants={staggerItem} layout
                  className={`glass-card p-5 hover:border-violet-500/20 transition-all ${isOverdue ? 'border-red-500/20' : ''}`}>
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-16 rounded-xl overflow-hidden bg-navy-800 flex-shrink-0">
                      {record.book?.cover_url
                        ? <img src={record.book.cover_url} alt={record.book.title} className="w-full h-full object-cover" />
                        : <div className="w-full h-full flex items-center justify-center"><BookMarked size={16} className="text-violet-400" /></div>}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div>
                          <p className="font-bold text-slate-100 truncate">{record.book?.title}</p>
                          <p className="text-sm text-slate-400">{record.book?.author}</p>
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          {isOverdue ? (
                            <span className="badge bg-red-500/20 text-red-300 border border-red-500/30 text-xs">
                              Overdue {Math.abs(daysLeft)}d
                            </span>
                          ) : daysLeft <= 3 ? (
                            <span className="badge bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs">
                              {daysLeft}d left
                            </span>
                          ) : (
                            <span className="badge bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs">
                              {daysLeft}d left
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Member info */}
                      <div className="flex items-center gap-2 mb-3">
                        <div className="w-6 h-6 rounded-full bg-gradient-to-br from-plum-600/50 to-emerald-600/50 flex items-center justify-center text-[10px] text-white font-bold">
                          {record.user?.full_name?.charAt(0) || 'U'}
                        </div>
                        <p className="text-xs text-slate-400">{record.user?.full_name || record.user?.email}</p>
                      </div>

                      <div className="flex flex-wrap gap-4 text-xs text-slate-500 mb-3">
                        <span>Issued: {format(new Date(record.issue_date), 'MMM d, yyyy')}</span>
                        <span className={isOverdue ? 'text-red-400 font-semibold' : ''}>
                          Due: {format(new Date(record.due_date), 'MMM d, yyyy')}
                        </span>
                      </div>

                      <div className="flex gap-2">
                        <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                          onClick={() => { setExtendRecord(record); setExtendDays(7); setCustomDate('') }}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold
                            bg-violet-500/20 text-violet-300 hover:bg-violet-500/30 border border-violet-500/30 transition-all">
                          <Calendar size={13} /> Extend
                        </motion.button>
                        <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                          onClick={() => handleReturn(record.id)}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold
                            bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30 border border-emerald-500/30 transition-all">
                          <CheckCircle size={13} /> Mark Returned
                        </motion.button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )
            })}
          </AnimatePresence>
        </motion.div>
      )}

      {/* Extend due date modal */}
      <Modal isOpen={!!extendRecord} onClose={() => setExtendRecord(null)} title="Extend Due Date" size="sm">
        <div className="space-y-4">
          <p className="text-sm text-slate-300">
            Book: <span className="font-bold text-slate-100">{extendRecord?.book?.title}</span>
          </p>
          <p className="text-xs text-slate-400">
            Current due date: <span className="text-amber-300 font-semibold">
              {extendRecord && format(new Date(extendRecord.due_date), 'MMM d, yyyy')}
            </span>
          </p>

          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-2">Extend by</label>
            <div className="flex gap-2">
              {[7, 14].map(d => (
                <motion.button key={d} whileTap={{ scale: 0.95 }} onClick={() => { setExtendDays(d); setCustomDate('') }}
                  className={`px-4 py-2 rounded-xl text-sm font-semibold border transition-all ${
                    extendDays === d && !customDate ? 'bg-violet-600 text-white border-violet-600' : 'bg-white/5 border-white/10 text-slate-300'}`}>
                  +{d} days
                </motion.button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1.5">Or pick a date</label>
            <input type="date" value={customDate} onChange={e => setCustomDate(e.target.value)}
              min={new Date().toISOString().split('T')[0]}
              className="input-field" />
          </div>

          <div className="flex gap-3">
            <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
              onClick={handleExtend} className="btn-primary flex-1">Confirm Extension</motion.button>
            <button onClick={() => setExtendRecord(null)} className="btn-secondary">Cancel</button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
