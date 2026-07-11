import React from 'react'
import { motion } from 'framer-motion'
import { Menu, Sun, Moon, Bell } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useThemeStore } from '@/store/themeStore'
import { useNotificationStore } from '@/store/notificationStore'

interface NavbarProps {
  onMenuClick: () => void
  title?: string
}

export const Navbar: React.FC<NavbarProps> = ({ onMenuClick, title }) => {
  const { isDark, toggleTheme } = useThemeStore()
  const { unreadCount } = useNotificationStore()

  return (
    <header className="sticky top-0 z-30 px-4 py-3 flex items-center gap-3 backdrop-blur-md"
      style={{
        background: 'rgba(255,255,255,0.88)',
        borderBottom: '1px solid rgba(74,37,69,0.10)',
        boxShadow: '0 1px 0 rgba(0,0,0,0.04)',
      }}>
      <motion.button whileTap={{ scale: 0.9 }} onClick={onMenuClick}
        className="lg:hidden p-2 rounded-xl transition-all"
        style={{ color: 'var(--ink-muted)' }}
        onMouseEnter={e => (e.currentTarget.style.background = 'rgba(74,37,69,0.06)')}
        onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
        <Menu size={20} />
      </motion.button>

      <h2 className="font-display font-semibold text-base hidden sm:block flex-1"
        style={{ color: 'var(--ink-text)', letterSpacing: '-0.01em' }}>
        {title}
      </h2>
      <div className="flex-1 lg:hidden" />

      <div className="flex items-center gap-2">
        <motion.button whileTap={{ scale: 0.9 }} onClick={toggleTheme}
          className="p-2 rounded-xl transition-all"
          style={{ color: 'var(--ink-muted)' }}
          onMouseEnter={e => (e.currentTarget.style.background = 'rgba(74,37,69,0.06)')}
          onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
          {isDark ? <Sun size={17} /> : <Moon size={17} />}
        </motion.button>

        <Link to="/notifications">
          <motion.button whileTap={{ scale: 0.9 }}
            className="relative p-2 rounded-xl transition-all"
            style={{ color: 'var(--ink-muted)' }}
            onMouseEnter={e => (e.currentTarget.style.background = 'rgba(74,37,69,0.06)')}
            onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
            <Bell size={17} />
            {unreadCount > 0 && (
              <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }}
                className="absolute -top-0.5 -right-0.5 w-4 h-4 text-white text-[9px] font-bold rounded-full flex items-center justify-center"
                style={{ background: '#FF5A5F' }}>
                {unreadCount > 9 ? '9+' : unreadCount}
              </motion.span>
            )}
          </motion.button>
        </Link>
      </div>
    </header>
  )
}
