import React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Bell, BellOff, CheckCheck, BookMarked, AlertTriangle, DollarSign, Heart, RotateCcw } from 'lucide-react'
import { useNotificationStore } from '@/store/notificationStore'
import { useAuth } from '@/hooks/useAuth'
import { EmptyState } from '@/components/ui/EmptyState'
import { staggerContainer, staggerItem, fadeInUp } from '@/animations/variants'
import { formatDistance } from 'date-fns'
import type { NotificationType } from '@/types'

const notifIcon: Record<NotificationType, React.ReactNode> = {
  borrow_approved:    <BookMarked size={16} style={{ color: '#7295d4' }} />,
  borrow_rejected:    <BookMarked size={16} style={{ color: '#e07090' }} />,
  due_reminder:       <Bell      size={16} style={{ color: '#C9A24B' }} />,
  overdue_alert:      <AlertTriangle size={16} style={{ color: '#e07090' }} />,
  fine_added:         <DollarSign size={16} style={{ color: '#e07090' }} />,
  fine_waived:        <DollarSign size={16} style={{ color: '#2aab87' }} />,
  wishlist_available: <Heart    size={16} style={{ color: '#e07090' }} />,
  return_confirmed:   <RotateCcw size={16} style={{ color: '#2aab87' }} />,
}

const notifBg: Record<NotificationType, React.CSSProperties> = {
  borrow_approved:    { background: 'rgba(60,95,160,0.15)' },
  borrow_rejected:    { background: 'rgba(166,48,76,0.15)' },
  due_reminder:       { background: 'rgba(201,162,75,0.12)' },
  overdue_alert:      { background: 'rgba(166,48,76,0.15)' },
  fine_added:         { background: 'rgba(166,48,76,0.15)' },
  fine_waived:        { background: 'rgba(27,138,107,0.15)' },
  wishlist_available: { background: 'rgba(166,48,76,0.12)' },
  return_confirmed:   { background: 'rgba(27,138,107,0.15)' },
}

export const Notifications: React.FC = () => {
  const { user } = useAuth()
  const { notifications, unreadCount, markRead, markAllRead } = useNotificationStore()

  return (
    <div className="max-w-2xl space-y-6">
      <motion.div variants={fadeInUp} initial="initial" animate="animate" className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black mb-1" style={{ color: 'var(--text-primary)' }}>Notifications</h1>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            {unreadCount > 0 ? `${unreadCount} unread` : 'All caught up!'}
          </p>
        </div>
        {unreadCount > 0 && (
          <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
            onClick={() => user && markAllRead(user.id)}
            className="btn-secondary flex items-center gap-2 text-sm">
            <CheckCheck size={15} /> Mark all read
          </motion.button>
        )}
      </motion.div>

      {notifications.length === 0 ? (
        <EmptyState
          title="No notifications yet"
          description="You'll see borrow updates, due reminders, and fine alerts here."
          icon={
            <motion.div animate={{ y: [0, -8, 0] }} transition={{ duration: 3, repeat: Infinity }}
              className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4"
              style={{ background: 'rgba(201,162,75,0.10)' }}>
              <BellOff size={40} style={{ color: '#C9A24B' }} />
            </motion.div>
          }
        />
      ) : (
        <motion.div variants={staggerContainer} initial="initial" animate="animate" className="space-y-2">
          <AnimatePresence>
            {notifications.map((notif) => (
              <motion.div key={notif.id} variants={staggerItem} layout
                className="glass-card p-4 flex gap-4 items-start cursor-pointer transition-all duration-200"
                style={!notif.is_read
                  ? { borderColor: 'rgba(201,162,75,0.22)', background: 'rgba(201,162,75,0.04)' }
                  : {}}
                onMouseEnter={e => (e.currentTarget.style.borderColor = 'rgba(201,162,75,0.28)')}
                onMouseLeave={e => (e.currentTarget.style.borderColor = notif.is_read ? '' : 'rgba(201,162,75,0.22)')}
                onClick={() => !notif.is_read && markRead(notif.id)}>
                {/* Icon */}
                <div className="p-2.5 rounded-xl flex-shrink-0"
                  style={notifBg[notif.type as NotificationType] || { background: 'rgba(201,162,75,0.10)' }}>
                  {notifIcon[notif.type as NotificationType] || <Bell size={16} style={{ color: '#C9A24B' }} />}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold" style={{ color: notif.is_read ? 'var(--text-secondary)' : 'var(--text-primary)' }}>
                      {notif.title}
                    </p>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      {!notif.is_read && (
                        <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: '#C9A24B' }} />
                      )}
                      <span className="text-xs whitespace-nowrap" style={{ color: 'var(--text-muted)' }}>
                        {formatDistance(new Date(notif.created_at), new Date(), { addSuffix: true })}
                      </span>
                    </div>
                  </div>
                  <p className="text-sm mt-0.5" style={{ color: 'var(--text-secondary)' }}>{notif.message}</p>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      )}
    </div>
  )
}
