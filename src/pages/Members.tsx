import React, { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Search, Users, BookOpen, X } from 'lucide-react'
import { profilesApi } from '@/lib/api'
import { useDebounce } from '@/hooks/useDebounce'
import { EmptyState } from '@/components/ui/EmptyState'
import { Skeleton } from '@/components/ui/SkeletonLoader'
import { staggerContainer, staggerItem, fadeInUp } from '@/animations/variants'
import type { UserProfile } from '@/types'
import { format } from 'date-fns'

export const Members: React.FC = () => {
  const [members, setMembers] = useState<UserProfile[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounce(search, 300)

  useEffect(() => {
    profilesApi.getAllMembers().then(setMembers).catch(console.error).finally(() => setLoading(false))
  }, [])

  const filtered = members.filter((m) => {
    if (!debouncedSearch) return true
    const q = debouncedSearch.toLowerCase()
    return m.full_name?.toLowerCase().includes(q) || m.email?.toLowerCase().includes(q)
  })

  return (
    <div className="space-y-6">
      <motion.div variants={fadeInUp} initial="initial" animate="animate" className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black mb-1" style={{ color: 'var(--text-primary)' }}>Members</h1>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>{members.length} registered members</p>
        </div>
      </motion.div>

      {/* Search */}
      <motion.div variants={fadeInUp} initial="initial" animate="animate" className="glass-card p-4">
        <div className="relative">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
          <input value={search} onChange={(e) => setSearch(e.target.value)}
            className="input-field pl-11 pr-10" placeholder="Search members by name or email..." />
          {search && (
            <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 transition-colors"
              style={{ color: 'var(--text-muted)' }}
              onMouseEnter={e => (e.currentTarget.style.color = 'var(--text-primary)')}
              onMouseLeave={e => (e.currentTarget.style.color = 'var(--text-muted)')}>
              <X size={16} />
            </button>
          )}
        </div>
      </motion.div>

      {/* Members table */}
      {loading ? (
        <div className="glass-card overflow-hidden">
          <div className="p-4 space-y-3">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="flex items-center gap-4">
                <Skeleton className="w-10 h-10 rounded-xl flex-shrink-0" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-48" /><Skeleton className="h-3 w-32" />
                </div>
                <Skeleton className="h-6 w-16 rounded-full" />
              </div>
            ))}
          </div>
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No members found"
          description="Try adjusting your search."
          icon={
            <div className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4"
              style={{ background: 'rgba(201,162,75,0.12)' }}>
              <Users size={40} style={{ color: '#C9A24B' }} />
            </div>
          }
        />
      ) : (
        <motion.div variants={staggerContainer} initial="initial" animate="animate" className="glass-card overflow-hidden">
          {/* Table header */}
          <div className="hidden sm:grid grid-cols-[2fr_2fr_1fr_1fr_1fr] gap-4 px-6 py-3 text-xs font-semibold uppercase tracking-wider"
            style={{ borderBottom: '1px solid rgba(201,162,75,0.08)', color: 'var(--text-muted)' }}>
            <span>Member</span><span>Email</span><span>Role</span><span>Books Read</span><span>Joined</span>
          </div>

          <div className="divide-y" style={{ borderColor: 'rgba(201,162,75,0.05)' }}>
            {filtered.map((member) => (
              <motion.div key={member.id} variants={staggerItem}
                className="grid grid-cols-1 sm:grid-cols-[2fr_2fr_1fr_1fr_1fr] gap-2 sm:gap-4 px-6 py-4 items-center transition-all"
                onMouseEnter={e => (e.currentTarget.style.background = 'rgba(201,162,75,0.04)')}
                onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
                {/* Avatar + name */}
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl overflow-hidden flex-shrink-0"
                    style={{ background: 'linear-gradient(135deg,rgba(201,162,75,0.2),rgba(27,138,107,0.2))' }}>
                    {member.avatar_url ? (
                      <img src={member.avatar_url} alt={member.full_name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center font-bold text-sm font-display"
                        style={{ color: '#C9A24B' }}>
                        {member.full_name?.charAt(0).toUpperCase() || 'U'}
                      </div>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate" style={{ color: 'var(--text-primary)' }}>{member.full_name}</p>
                    <p className="text-xs sm:hidden truncate" style={{ color: 'var(--text-muted)' }}>{member.email}</p>
                  </div>
                </div>

                <p className="text-sm truncate hidden sm:block" style={{ color: 'var(--text-secondary)' }}>{member.email}</p>

                <span className="badge border text-xs font-semibold w-fit"
                  style={member.role === 'admin'
                    ? { background: 'rgba(201,162,75,0.15)', color: '#E0C27A', borderColor: 'rgba(201,162,75,0.3)' }
                    : { background: 'rgba(27,138,107,0.12)', color: '#2aab87', borderColor: 'rgba(27,138,107,0.25)' }}>
                  {member.role}
                </span>

                <div className="flex items-center gap-1.5 text-sm" style={{ color: 'var(--text-primary)' }}>
                  <BookOpen size={13} style={{ color: '#C9A24B' }} />
                  <span className="font-semibold">{member.books_read || 0}</span>
                </div>

                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  {member.joined_at ? format(new Date(member.joined_at), 'MMM d, yyyy') : '—'}
                </p>
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  )
}
