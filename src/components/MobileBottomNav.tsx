import React from 'react'
import { NavLink } from 'react-router-dom'
import { motion } from 'framer-motion'
import { LayoutDashboard, BookOpen, Globe, Clock, User, BookCheck, Users } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'

const memberLinks = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Home' },
  { to: '/catalog', icon: BookOpen, label: 'Catalog' },
  { to: '/discover', icon: Globe, label: 'Discover' },
  { to: '/my-borrows', icon: Clock, label: 'Borrows' },
  { to: '/profile', icon: User, label: 'Profile' },
]

const adminLinks = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Home' },
  { to: '/catalog', icon: BookOpen, label: 'Catalog' },
  { to: '/issued', icon: BookCheck, label: 'Issued' },
  { to: '/members', icon: Users, label: 'Members' },
  { to: '/analytics', icon: LayoutDashboard, label: 'Analytics' },
]

export const MobileBottomNav: React.FC = () => {
  const { isAdmin } = useAuth()
  const links = isAdmin ? adminLinks : memberLinks

  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 backdrop-blur-xl
      flex items-center justify-around px-2 pt-2 pb-4"
      style={{ background: 'rgba(20,23,31,0.96)', borderTop: '1px solid rgba(201,162,75,0.15)' }}>
      {links.map(({ to, icon: Icon, label }) => (
        <NavLink key={to} to={to} className="flex-1">
          {({ isActive }) => (
            <motion.div whileTap={{ scale: 0.85 }} className="flex flex-col items-center gap-1 py-1">
              <div className="p-1.5 rounded-xl transition-all"
                style={{ background: isActive ? 'rgba(201,162,75,0.15)' : 'transparent', color: isActive ? '#C9A24B' : 'var(--text-muted)' }}>
                <Icon size={20} />
              </div>
              <span className="text-[10px] font-semibold transition-colors"
                style={{ color: isActive ? '#E0C27A' : 'var(--text-muted)' }}>
                {label}
              </span>
              {isActive && (
                <motion.div layoutId="bottomNavIndicator"
                  className="w-1 h-1 rounded-full"
                  style={{ background: '#C9A24B' }} />
              )}
            </motion.div>
          )}
        </NavLink>
      ))}
    </nav>
  )
}
