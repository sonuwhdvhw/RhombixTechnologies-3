import React from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  LayoutDashboard, BookOpen, Users, BarChart2, BookMarked,
  Bell, User, LogOut, Library, Heart, Clock, DollarSign,
  X, Globe, BookCheck,
} from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { useNotificationStore } from '@/store/notificationStore'
import toast from 'react-hot-toast'

interface SidebarProps { isOpen?: boolean; onClose?: () => void; isMobile?: boolean }

// Spine colors: each section gets a jewel-tone spine accent
const adminLinks = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard',    spine: '#C9A24B' },
  { to: '/catalog',   icon: BookOpen,        label: 'Book Catalog',  spine: '#3C5FA0' },
  { to: '/issued',    icon: BookCheck,       label: 'Issued Books',  spine: '#1B8A6B' },
  { to: '/members',   icon: Users,           label: 'Members',       spine: '#6B2F8C' },
  { to: '/fines',     icon: DollarSign,      label: 'Fines',         spine: '#A6304C' },
  { to: '/analytics', icon: BarChart2,       label: 'Analytics',     spine: '#C9A24B' },
]

const memberLinks = [
  { to: '/dashboard',  icon: LayoutDashboard, label: 'Dashboard',   spine: '#C9A24B' },
  { to: '/catalog',    icon: BookOpen,        label: 'Browse Books', spine: '#3C5FA0' },
  { to: '/discover',   icon: Globe,           label: 'Discover',     spine: '#1B8A6B' },
  { to: '/my-borrows', icon: Clock,           label: 'My Borrows',   spine: '#6B2F8C' },
  { to: '/wishlist',   icon: Heart,           label: 'Wishlist',     spine: '#A6304C' },
  { to: '/fines',      icon: DollarSign,      label: 'My Fines',     spine: '#C9A24B' },
  { to: '/notifications', icon: Bell,         label: 'Notifications',spine: '#3C5FA0' },
]

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose, isMobile }) => {
  const { user, signOut, isAdmin } = useAuth()
  const { unreadCount } = useNotificationStore()
  const navigate = useNavigate()
  const links = isAdmin ? adminLinks : memberLinks

  const handleSignOut = async () => {
    await signOut()
    toast.success('Signed out')
    navigate('/auth')
  }

  const content = (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="flex items-center justify-between px-5 py-5 border-b"
        style={{ borderColor: 'rgba(201,162,75,0.12)' }}>
        <motion.div className="flex items-center gap-3" whileHover={{ scale: 1.02 }}>
          <div className="w-9 h-9 rounded-xl flex items-center justify-center"
            style={{ background: 'linear-gradient(135deg, #A8832C, #C9A24B)', boxShadow: '0 0 14px rgba(201,162,75,0.3)' }}>
            <Library size={17} style={{ color: '#0B0D14' }} />
          </div>
          <div>
            <h1 className="font-display font-bold text-lg leading-none" style={{ color: '#E0C27A', letterSpacing: '-0.02em' }}>
              LibraVerse
            </h1>
            <p className="text-[9px] uppercase tracking-[0.18em] mt-0.5" style={{ color: 'var(--text-muted)' }}>
              {isAdmin ? 'Librarian' : 'Reader'}
            </p>
          </div>
        </motion.div>
        {isMobile && (
          <button onClick={onClose} className="p-1.5 rounded-lg transition-all"
            style={{ color: 'var(--text-muted)' }}>
            <X size={16} />
          </button>
        )}
      </div>

      {/* Spine shelf navigation */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto scrollbar-hide">
        <p className="text-[9px] uppercase tracking-[0.18em] px-4 mb-3 font-semibold"
          style={{ color: 'var(--text-muted)' }}>Library</p>

        {links.map(({ to, icon: Icon, label, spine }) => (
          <NavLink key={to} to={to} onClick={isMobile ? onClose : undefined}>
            {({ isActive }) => (
              <motion.div
                className={`spine-item ${isActive ? 'active' : ''}`}
                whileHover={{ x: isActive ? 3 : 2 }}
                transition={{ type: 'spring', stiffness: 400, damping: 28 }}
                style={isActive ? {
                  '--spine-color': spine,
                  borderColor: `${spine}25`,
                  background: `${spine}12`,
                } as React.CSSProperties : {}}
              >
                {/* Spine edge line */}
                <div className="absolute left-0 top-2 bottom-2 w-0.5 rounded-full transition-all duration-250"
                  style={{ background: isActive ? `linear-gradient(180deg, ${spine}, ${spine}88)` : 'transparent', boxShadow: isActive ? `0 0 8px ${spine}80` : 'none' }} />

                <Icon size={16} style={{ color: isActive ? spine : 'var(--text-secondary)', flexShrink: 0 }} />
                <span className="flex-1 text-sm font-medium" style={{ color: isActive ? '#E0C27A' : 'var(--text-secondary)' }}>
                  {label}
                </span>
                {label === 'Notifications' && unreadCount > 0 && (
                  <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }}
                    className="text-[9px] font-bold w-4 h-4 rounded-full flex items-center justify-center"
                    style={{ background: '#A6304C', color: 'white' }}>
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </motion.span>
                )}
              </motion.div>
            )}
          </NavLink>
        ))}
      </nav>

      {/* User card */}
      <div className="px-3 py-4 border-t space-y-1" style={{ borderColor: 'rgba(201,162,75,0.10)' }}>
        <NavLink to="/profile" onClick={isMobile ? onClose : undefined}>
          {({ isActive }) => (
            <div className={`spine-item ${isActive ? 'active' : ''}`}>
              <div className="absolute left-0 top-2 bottom-2 w-0.5 rounded-full"
                style={{ background: isActive ? '#C9A24B' : 'transparent' }} />
              <User size={16} style={{ color: isActive ? '#C9A24B' : 'var(--text-secondary)' }} />
              <span style={{ color: isActive ? '#E0C27A' : 'var(--text-secondary)' }}>Profile</span>
            </div>
          )}
        </NavLink>

        <div className="mt-2 px-3 py-3 rounded-xl" style={{ background: 'rgba(201,162,75,0.06)', border: '1px solid rgba(201,162,75,0.12)' }}>
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl overflow-hidden flex-shrink-0"
              style={{ background: 'linear-gradient(135deg, #A8832C40, #1B8A6B40)' }}>
              {user?.avatar_url
                ? <img src={user.avatar_url} alt={user.full_name} className="w-full h-full object-cover" />
                : <div className="w-full h-full flex items-center justify-center text-sm font-bold font-display"
                    style={{ color: '#C9A24B' }}>
                    {user?.full_name?.charAt(0).toUpperCase() || 'R'}
                  </div>}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold truncate" style={{ color: 'var(--text-primary)' }}>{user?.full_name}</p>
              <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>{user?.email}</p>
            </div>
          </div>
          <motion.button whileTap={{ scale: 0.97 }} onClick={handleSignOut}
            className="w-full mt-2.5 flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm transition-all"
            style={{ color: '#e07090' }}
            onMouseEnter={e => (e.currentTarget.style.background = 'rgba(166,48,76,0.12)')}
            onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
            <LogOut size={13} /><span>Sign Out</span>
          </motion.button>
        </div>
      </div>
    </div>
  )

  if (isMobile) {
    return (
      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/70 backdrop-blur-sm z-40" onClick={onClose} />
            <motion.aside initial={{ x: -280 }} animate={{ x: 0 }} exit={{ x: -280 }}
              transition={{ type: 'spring', damping: 28, stiffness: 220 }}
              className="fixed left-0 top-0 bottom-0 w-72 z-50 flex flex-col"
              style={{ background: 'var(--ink-900)', borderRight: '1px solid rgba(201,162,75,0.10)' }}>
              {content}
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    )
  }

  return (
    <aside className="hidden lg:flex flex-col w-64 xl:w-68 h-screen sticky top-0 flex-shrink-0"
      style={{ background: 'var(--ink-900)', borderRight: '1px solid rgba(201,162,75,0.10)' }}>
      {content}
    </aside>
  )
}
