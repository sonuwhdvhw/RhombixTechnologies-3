import React, { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
  BookOpen, Users, BookMarked, AlertTriangle, TrendingUp,
} from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
  LineChart, Line, PieChart, Pie, Cell, Legend,
} from 'recharts'
import { StatCard } from '@/components/ui/StatCard'
import { StatCardSkeleton } from '@/components/ui/SkeletonLoader'
import { analyticsApi } from '@/lib/api'
import { staggerContainer, staggerItem, fadeInUp } from '@/animations/variants'
import type { DashboardStats, BorrowTrend, GenrePopularity, TopBook } from '@/types'
import { format } from 'date-fns'

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload?.length) {
    return (
      <div className="glass-card px-4 py-3 text-xs shadow-xl">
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

const PIE_COLORS = ['#2E5EFF', '#00B8A9', '#FFB800', '#FF5A5F', '#4A2545', '#3DAA5C', '#6B3A63']

export const Analytics: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [trends, setTrends] = useState<BorrowTrend[]>([])
  const [genres, setGenres] = useState<GenrePopularity[]>([])
  const [topBooks, setTopBooks] = useState<TopBook[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      try {
        const [s, t, g, b] = await Promise.all([
          analyticsApi.getDashboardStats(),
          analyticsApi.getBorrowTrends(30),
          analyticsApi.getGenrePopularity(),
          analyticsApi.getTopBooks(8),
        ])
        setStats(s)
        setTrends(t)
        setGenres(g)
        setTopBooks(b)
      } catch (err) {
        console.error(err)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  return (
    <div className="space-y-8">
      {/* Header */}
      <motion.div variants={fadeInUp} initial="initial" animate="animate">
        <h1 className="text-2xl font-black mb-1" style={{ color: 'var(--text-primary)' }}>Analytics</h1>
        <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>Library performance overview</p>
      </motion.div>

      {/* Stat cards */}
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
            <StatCard title="Total Books" value={stats.totalBooks} icon={<BookOpen size={20} />} iconColor="text-cobalt-500" />
            <StatCard title="Total Members" value={stats.totalMembers} icon={<Users size={20} />} iconColor="text-teal-500" />
            <StatCard title="Active Borrows" value={stats.activeBorrows} icon={<BookMarked size={20} />} iconColor="text-marigold-500" />
            <StatCard title="Overdue" value={stats.overdueCount} icon={<AlertTriangle size={20} />} iconColor="text-coral-500" />
          </>
        ) : null}
      </motion.div>

      {/* Charts row 1 */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Borrowing Trends */}
        <motion.div variants={fadeInUp} initial="initial" animate="animate" className="glass-card p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="font-bold" style={{ color: 'var(--text-primary)' }}>Borrowing Trends</h3>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Last 30 days</p>
            </div>
            <TrendingUp size={18} style={{ color: '#4A2545' }} />
          </div>
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={trends}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(74,37,69,0.06)" />
              <XAxis
                dataKey="date"
                tick={{ fill: 'var(--ink-muted)', fontSize: 10 }}
                tickFormatter={(d) => format(new Date(d + 'T00:00:00'), 'MMM d')}
                axisLine={false} tickLine={false} interval={4}
              />
              <YAxis tick={{ fill: 'var(--ink-muted)', fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Line type="monotone" dataKey="borrows" stroke="#2E5EFF" strokeWidth={2.5} dot={false} activeDot={{ r: 5 }} name="Borrows" />
              <Line type="monotone" dataKey="returns" stroke="#00B8A9" strokeWidth={2.5} dot={false} activeDot={{ r: 5 }} name="Returns" />
            </LineChart>
          </ResponsiveContainer>
        </motion.div>

        {/* Genre Popularity */}
        <motion.div variants={fadeInUp} initial="initial" animate="animate" className="glass-card p-6">
          <div className="mb-6">
            <h3 className="font-bold" style={{ color: 'var(--text-primary)' }}>Genre Popularity</h3>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>By total borrows</p>
          </div>
          {genres.length > 0 ? (
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie
                  data={genres}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={3}
                  dataKey="count"
                  nameKey="genre"
                >
                  {genres.map((entry, index) => (
                    <Cell
                      key={entry.genre}
                      fill={entry.color || PIE_COLORS[index % PIE_COLORS.length]}
                      opacity={0.85}
                    />
                  ))}
                </Pie>
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload?.length) {
                      return (
                        <div className="glass-card px-3 py-2 text-xs">
                          <p className="font-semibold" style={{ color: 'var(--text-primary)' }}>{payload[0].name}</p>
                          <p style={{ color: '#2E5EFF' }}>{payload[0].value} borrows</p>
                        </div>
                      )
                    }
                    return null
                  }}
                />
                <Legend
                  formatter={(value) => (
                    <span style={{ color: 'var(--text-secondary)', fontSize: 11 }}>{value}</span>
                  )}
                />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-60 text-sm" style={{ color: 'var(--text-muted)' }}>
              Not enough data yet
            </div>
          )}
        </motion.div>
      </div>

      {/* Top Books bar chart */}
      <motion.div variants={fadeInUp} initial="initial" animate="animate" className="glass-card p-6">
        <div className="mb-6">
          <h3 className="font-bold" style={{ color: 'var(--text-primary)' }}>Most Borrowed Books</h3>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Top 8 books by borrow count</p>
        </div>
        {topBooks.length > 0 ? (
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={topBooks} layout="vertical" margin={{ left: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(201,162,75,0.06)" horizontal={false} />
              <XAxis type="number" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis
                type="category"
                dataKey="title"
                tick={{ fill: 'var(--text-secondary)', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                width={140}
                tickFormatter={(v: string) => v.length > 20 ? v.substring(0, 20) + '…' : v}
              />
              <Tooltip content={<CustomTooltip />} />
              <defs>
                <linearGradient id="barGradient" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#4A2545" />
                  <stop offset="100%" stopColor="#2E5EFF" />
                </linearGradient>
              </defs>
              <Bar dataKey="borrow_count" name="Borrows" radius={[0, 6, 6, 0]} fill="url(#barGradient)" opacity={0.9} />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className="flex items-center justify-center h-60 text-sm" style={{ color: 'var(--text-muted)' }}>
            No borrow data yet
          </div>
        )}
      </motion.div>

      {/* Top books list */}
      {topBooks.length > 0 && (
        <motion.div variants={staggerContainer} initial="initial" animate="animate" className="glass-card p-6">
          <h3 className="font-bold mb-5" style={{ color: 'var(--text-primary)' }}>Top Books Leaderboard</h3>
          <div className="space-y-3">
            {topBooks.slice(0, 5).map((book, i) => (
              <motion.div
                key={book.title}
                variants={staggerItem}
                className="flex items-center gap-4"
              >
                <span className={`text-lg font-black w-7 text-center flex-shrink-0 ${
                  i === 0 ? 'text-marigold-500' : i === 1 ? 'text-cobalt-400' : i === 2 ? 'text-teal-500' : ''
                }`} style={ i >= 3 ? { color: 'var(--ink-muted)' } : {}}>                  {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`}
                </span>
                {book.cover_url && (
                  <img src={book.cover_url} alt={book.title} className="w-8 h-12 rounded object-cover flex-shrink-0" />
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold truncate" style={{ color: 'var(--text-primary)' }}>{book.title}</p>
                  <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>{book.author}</p>
                </div>
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <BookMarked size={13} style={{ color: '#4A2545' }} />
                  <span className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>{book.borrow_count}</span>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  )
}
