import React, { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
  BookOpen, Users, BookMarked, AlertTriangle,
  TrendingUp, DollarSign, Plus, ArrowRight,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from 'recharts'
import { StatCard } from '@/components/ui/StatCard'
import { StatCardSkeleton } from '@/components/ui/SkeletonLoader'
import { analyticsApi, borrowApi } from '@/lib/api'
import { useAuth } from '@/hooks/useAuth'
import { staggerContainer, staggerItem, fadeInUp } from '@/animations/variants'
import type { DashboardStats, BorrowTrend, BorrowRecord } from '@/types'
import { format } from 'date-fns'

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload?.length) {
    return (
      <div className="glass-card px-4 py-3 text-xs">
        <p className="font-semibold mb-1" style={{ color: 'var(--text-primary)' }}>{label}</p>
        {payload.map((p: any) => (
          <p key={p.name} style={{ color: p.color }} className="font-medium">
            {p.name}: {p.value}
          </p>
        ))}
      </div>
    )
  }
  return null
}

export const Dashboard: React.FC = () => {
  const { user, isAdmin } = useAuth()
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [trends, setTrends] = useState<BorrowTrend[]>([])
  const [recentBorrows, setRecentBorrows] = useState<BorrowRecord[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      try {
        const [statsData, trendsData, borrows] = await Promise.all([
          analyticsApi.getDashboardStats(),
          analyticsApi.getBorrowTrends(14),
          isAdmin
            ? borrowApi.getAllBorrows().then((b) => b.slice(0, 5))
            : borrowApi.getMyBorrows(user!.id).then((b) => b.slice(0, 5)),
        ])
        setStats(statsData)
        setTrends(trendsData.slice(-14))
        setRecentBorrows(borrows)
      } catch (err) {
        console.error(err)
      } finally {
        setLoading(false)
      }
    }
    if (user) load()
  }, [user, isAdmin])

  const greetingHour = new Date().getHours()
  const greeting =
    greetingHour < 12 ? 'Good morning' : greetingHour < 17 ? 'Good afternoon' : 'Good evening'

  return (
    <div className="space-y-8">
      {/* Header */}
      <motion.div
        variants={fadeInUp}
        initial="initial"
        animate="animate"
        className="flex items-start justify-between"
      >
        <div>
          <h1 className="text-3xl font-black mb-1" style={{ color: 'var(--text-primary)' }}>
            {greeting},{' '}
            <span className="gradient-text">{user?.full_name?.split(' ')[0]}</span> 👋
          </h1>
          <p style={{ color: 'var(--text-secondary)' }}>
            {isAdmin
              ? "Here's what's happening in your library today."
              : "Here's your reading activity overview."}
          </p>
        </div>
        {isAdmin && (
          <Link to="/catalog">
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              className="btn-primary flex items-center gap-2"
            >
              <Plus size={16} />
              Add Book
            </motion.button>
          </Link>
        )}
      </motion.div>

      {/* Stats Grid */}
      <motion.div
        variants={staggerContainer}
        initial="initial"
        animate="animate"
        className="grid grid-cols-2 lg:grid-cols-4 gap-4"
      >
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => <StatCardSkeleton key={i} />)
        ) : stats ? (
          <>
            <StatCard title="Total Books" value={stats.totalBooks} icon={<BookOpen size={20} />} iconColor="text-cobalt-500" trend={stats.booksAddedThisMonth} trendLabel="added this month" trendIsCount />
            <StatCard title={isAdmin ? "Total Members" : "Books Read"} value={isAdmin ? stats.totalMembers : (user?.books_read || 0)} icon={<Users size={20} />} iconColor="text-teal-500" />
            <StatCard title="Active Borrows" value={stats.activeBorrows} icon={<BookMarked size={20} />} iconColor="text-marigold-500" />
            <StatCard title="Overdue" value={stats.overdueCount} icon={<AlertTriangle size={20} />} iconColor="text-coral-500" />
          </>
        ) : null}
      </motion.div>

      {/* Charts + Recent Activity */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Line Chart */}
        <motion.div
          variants={fadeInUp}
          initial="initial"
          animate="animate"
          className="xl:col-span-2 glass-card p-6"
        >
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="font-bold" style={{ color: 'var(--text-primary)' }}>Borrowing Trends</h3>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Last 14 days</p>
            </div>
            <TrendingUp size={18} style={{ color: '#4A2545' }} />
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={trends}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(74,37,69,0.06)" />
              <XAxis
                dataKey="date"
                tick={{ fill: 'var(--ink-muted)', fontSize: 11 }}
                tickFormatter={(d) => format(new Date(d), 'MMM d')}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: 'var(--ink-muted)', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<CustomTooltip />} />
              <Line
                type="monotone"
                dataKey="borrows"
                stroke="#2E5EFF"
                strokeWidth={2.5}
                dot={false}
                activeDot={{ r: 5, fill: '#2E5EFF' }}
                name="Borrows"
              />
              <Line
                type="monotone"
                dataKey="returns"
                stroke="#00B8A9"
                strokeWidth={2.5}
                dot={false}
                activeDot={{ r: 5, fill: '#00B8A9' }}
                name="Returns"
              />
            </LineChart>
          </ResponsiveContainer>
        </motion.div>

        {/* Quick Stats */}
        <motion.div
          variants={staggerContainer}
          initial="initial"
          animate="animate"
          className="space-y-4"
        >
          <motion.div variants={staggerItem} className="glass-card p-5">
            <div className="flex items-center gap-3 mb-3">
              <div className="p-2 rounded-xl" style={{ background: 'rgba(61,170,92,0.12)' }}>
                <TrendingUp size={16} style={{ color: '#3DAA5C' }} />
              </div>
              <div>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Books This Month</p>
                <p className="text-2xl font-black" style={{ color: 'var(--text-primary)' }}>{stats?.booksAddedThisMonth || 0}</p>
              </div>
            </div>
          </motion.div>
          <motion.div variants={staggerItem} className="glass-card p-5">
            <div className="flex items-center gap-3 mb-3">
              <div className="p-2 rounded-xl" style={{ background: 'rgba(255,184,0,0.12)' }}>
                <DollarSign size={16} style={{ color: '#CC9200' }} />
              </div>
              <div>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Pending Fines</p>
                <p className="text-2xl font-black" style={{ color: 'var(--text-primary)' }}>
                  ${stats?.totalFines?.toFixed(2) || '0.00'}
                </p>
              </div>
            </div>
          </motion.div>
          <motion.div variants={staggerItem} className="glass-card p-5"
            style={{ background: 'rgba(201,162,75,0.07)', borderColor: 'rgba(201,162,75,0.18)' }}>
            <p className="text-sm font-bold mb-1" style={{ color: 'var(--text-primary)' }}>Quick Tips</p>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              Books due soon show up in your borrows. Return books on time to avoid fines!
            </p>
          </motion.div>
        </motion.div>
      </div>

      {/* Recent Borrows */}
      <motion.div
        variants={fadeInUp}
        initial="initial"
        animate="animate"
        className="glass-card p-6"
      >
        <div className="flex items-center justify-between mb-5">
          <h3 className="font-bold" style={{ color: 'var(--text-primary)' }}>Recent Activity</h3>
          <Link
            to={isAdmin ? '/issued' : '/my-borrows'}
            className="flex items-center gap-1 text-sm font-medium transition-colors"
            style={{ color: '#2E5EFF' }}
            onMouseEnter={e => (e.currentTarget.style.color = '#1A3FCC')}
            onMouseLeave={e => (e.currentTarget.style.color = '#2E5EFF')}
          >
            View all <ArrowRight size={14} />
          </Link>
        </div>

        {recentBorrows.length === 0 ? (
          <p className="text-sm text-center py-8" style={{ color: 'var(--text-muted)' }}>No recent activity</p>
        ) : (
          <div className="space-y-3">
            {recentBorrows.map((record) => (
              <motion.div
                key={record.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                className="flex items-center gap-4 p-3 rounded-xl transition-all"
                style={{ background: 'rgba(201,162,75,0.03)' }}
                onMouseEnter={e => (e.currentTarget.style.background = 'rgba(201,162,75,0.07)')}
                onMouseLeave={e => (e.currentTarget.style.background = 'rgba(201,162,75,0.03)')}
              >
                <div className="w-10 h-14 rounded-lg overflow-hidden flex-shrink-0"
                  style={{ background: 'var(--paper-200)' }}>
                  {record.book?.cover_url ? (
                    <img src={record.book.cover_url} alt={record.book.title} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <BookOpen size={14} style={{ color: '#4A2545' }} />
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                    {record.book?.title || 'Unknown Book'}
                  </p>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    {record.book?.author} •{' '}
                    {format(new Date(record.created_at), 'MMM d, yyyy')}
                  </p>
                </div>
                <span className={`badge border text-xs font-semibold flex-shrink-0 ${
                  {
                    issued: 'bg-cobalt-500/15 text-cobalt-600 border-cobalt-500/25',
                    returned: 'bg-grass-500/15 text-grass-600 border-grass-500/25',
                    overdue: 'bg-coral-500/15 text-coral-600 border-coral-500/25',
                  }[record.status] || 'bg-plum-600/15 text-plum-600 border-plum-500/25'
                }`}>
                  {record.status}
                </span>
              </motion.div>
            ))}
          </div>
        )}
      </motion.div>
    </div>
  )
}
