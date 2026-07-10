import React, { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { DollarSign, CheckCircle, XCircle, BookOpen, AlertTriangle } from 'lucide-react'
import { finesApi } from '@/lib/api'
import { useAuth } from '@/hooks/useAuth'
import { EmptyState } from '@/components/ui/EmptyState'
import { Skeleton } from '@/components/ui/SkeletonLoader'
import { staggerContainer, staggerItem, fadeInUp } from '@/animations/variants'
import type { Fine } from '@/types'
import toast from 'react-hot-toast'
import { format } from 'date-fns'

export const Fines: React.FC = () => {
  const { user, isAdmin } = useAuth()
  const [fines, setFines] = useState<Fine[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user) return
    const load = isAdmin ? finesApi.getAllFines() : finesApi.getMyFines(user.id)
    load.then(setFines).catch(console.error).finally(() => setLoading(false))
  }, [user, isAdmin])

  const handleWaive = async (id: string) => {
    try {
      await finesApi.waive(id)
      setFines(prev => prev.map(f => f.id === id ? { ...f, is_waived: true } : f))
      toast.success('Fine waived')
    } catch (err: any) { toast.error(err.message) }
  }

  const handleMarkPaid = async (id: string) => {
    try {
      await finesApi.markPaid(id)
      setFines(prev => prev.map(f => f.id === id ? { ...f, is_paid: true, paid_at: new Date().toISOString() } : f))
      toast.success('Fine marked as paid')
    } catch (err: any) { toast.error(err.message) }
  }

  const totalPending = fines.filter(f => !f.is_paid && !f.is_waived).reduce((s, f) => s + f.amount, 0)
  const totalPaid    = fines.filter(f => f.is_paid).reduce((s, f) => s + f.amount, 0)

  return (
    <div className="space-y-6">
      <motion.div variants={fadeInUp} initial="initial" animate="animate">
        <h1 className="text-2xl font-black mb-1" style={{ color: 'var(--text-primary)' }}>
          {isAdmin ? 'Fines Management' : 'My Fines'}
        </h1>
        <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
          {isAdmin ? 'Manage all member fines' : 'Track your overdue fines'}
        </p>
      </motion.div>

      {/* Summary cards */}
      {!loading && (
        <motion.div variants={staggerContainer} initial="initial" animate="animate"
          className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          <motion.div variants={staggerItem} className="glass-card p-5">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl" style={{ background: 'rgba(166,48,76,0.15)' }}>
                <AlertTriangle size={18} style={{ color: '#e07090' }} />
              </div>
              <div>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Pending Fines</p>
                <p className="text-2xl font-black font-mono" style={{ color: '#e07090' }}>${totalPending.toFixed(2)}</p>
              </div>
            </div>
          </motion.div>

          <motion.div variants={staggerItem} className="glass-card p-5">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl" style={{ background: 'rgba(27,138,107,0.15)' }}>
                <CheckCircle size={18} style={{ color: '#2aab87' }} />
              </div>
              <div>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Total Paid</p>
                <p className="text-2xl font-black font-mono" style={{ color: '#2aab87' }}>${totalPaid.toFixed(2)}</p>
              </div>
            </div>
          </motion.div>

          <motion.div variants={staggerItem} className="glass-card p-5 col-span-2 sm:col-span-1">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl" style={{ background: 'rgba(201,162,75,0.12)' }}>
                <DollarSign size={18} style={{ color: '#C9A24B' }} />
              </div>
              <div>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Total Records</p>
                <p className="text-2xl font-black" style={{ color: 'var(--text-primary)' }}>{fines.length}</p>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}

      {/* Fines list */}
      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 w-full rounded-2xl" />)}
        </div>
      ) : fines.length === 0 ? (
        <EmptyState
          title="No fines found"
          description="Great job! You have no outstanding fines."
          icon={
            <motion.div animate={{ scale: [1, 1.05, 1] }} transition={{ duration: 2, repeat: Infinity }}
              className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4"
              style={{ background: 'rgba(27,138,107,0.15)' }}>
              <CheckCircle size={40} style={{ color: '#2aab87' }} />
            </motion.div>
          }
        />
      ) : (
        <motion.div variants={staggerContainer} initial="initial" animate="animate" className="space-y-3">
          {fines.map((fine) => (
            <motion.div key={fine.id} variants={staggerItem}
              className={`glass-card p-5 transition-all ${fine.is_waived ? 'opacity-60' : ''}`}
              onMouseEnter={e => (e.currentTarget.style.borderColor = 'rgba(201,162,75,0.22)')}
              onMouseLeave={e => (e.currentTarget.style.borderColor = '')}>
              <div className="flex items-start gap-4">
                {/* Cover */}
                <div className="w-10 h-14 rounded-lg overflow-hidden flex-shrink-0"
                  style={{ background: 'var(--ink-800)' }}>
                  {fine.borrow_record?.book?.cover_url ? (
                    <img src={fine.borrow_record.book.cover_url} alt={fine.borrow_record.book.title}
                      className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <BookOpen size={14} style={{ color: '#C9A24B' }} />
                    </div>
                  )}
                </div>

                {/* Details */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-bold truncate" style={{ color: 'var(--text-primary)' }}>
                        {fine.borrow_record?.book?.title || 'Unknown Book'}
                      </p>
                      {isAdmin && fine.user && (
                        <p className="text-xs mb-1" style={{ color: 'var(--text-secondary)' }}>
                          Member: {fine.user.full_name}
                        </p>
                      )}
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        {fine.days_overdue} days overdue · {format(new Date(fine.created_at), 'MMM d, yyyy')}
                      </p>
                    </div>

                    <div className="flex flex-col items-end gap-2">
                      <span className="text-xl font-black font-mono"
                        style={{ color: fine.is_waived ? 'var(--text-muted)' : fine.is_paid ? '#2aab87' : '#e07090',
                          textDecoration: fine.is_waived ? 'line-through' : 'none' }}>
                        ${fine.amount.toFixed(2)}
                      </span>
                      {fine.is_waived ? (
                        <span className="badge border text-xs"
                          style={{ background: 'rgba(90,84,80,0.2)', color: 'var(--text-muted)', borderColor: 'rgba(90,84,80,0.3)' }}>
                          Waived
                        </span>
                      ) : fine.is_paid ? (
                        <span className="badge border text-xs"
                          style={{ background: 'rgba(27,138,107,0.15)', color: '#2aab87', borderColor: 'rgba(27,138,107,0.3)' }}>
                          Paid
                        </span>
                      ) : (
                        <span className="badge border text-xs"
                          style={{ background: 'rgba(166,48,76,0.15)', color: '#e07090', borderColor: 'rgba(166,48,76,0.3)' }}>
                          Pending
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Admin actions */}
                  {isAdmin && !fine.is_waived && !fine.is_paid && (
                    <div className="flex gap-2 mt-3">
                      <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                        onClick={() => handleMarkPaid(fine.id)}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all"
                        style={{ background: 'rgba(27,138,107,0.15)', color: '#2aab87', borderColor: 'rgba(27,138,107,0.3)' }}
                        onMouseEnter={e => (e.currentTarget.style.background = 'rgba(27,138,107,0.25)')}
                        onMouseLeave={e => (e.currentTarget.style.background = 'rgba(27,138,107,0.15)')}>
                        <CheckCircle size={13} /> Mark Paid
                      </motion.button>
                      <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                        onClick={() => handleWaive(fine.id)}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all"
                        style={{ background: 'rgba(90,84,80,0.15)', color: 'var(--text-secondary)', borderColor: 'rgba(90,84,80,0.25)' }}
                        onMouseEnter={e => (e.currentTarget.style.background = 'rgba(90,84,80,0.25)')}
                        onMouseLeave={e => (e.currentTarget.style.background = 'rgba(90,84,80,0.15)')}>
                        <XCircle size={13} /> Waive Fine
                      </motion.button>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
        </motion.div>
      )}
    </div>
  )
}
