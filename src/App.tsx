import React, { useEffect } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { useThemeStore } from '@/store/themeStore'
import { useNotificationStore } from '@/store/notificationStore'
import { Layout } from '@/components/Layout'
import { Landing } from '@/pages/Landing'
import { Auth } from '@/pages/Auth'
import { Dashboard } from '@/pages/Dashboard'
import { Catalog } from '@/pages/Catalog'
import { BookDetail } from '@/pages/BookDetail'
import { MyBorrows } from '@/pages/MyBorrows'
import { Discover } from '@/pages/Discover'
import { Wishlist } from '@/pages/Wishlist'
import { Fines } from '@/pages/Fines'
import { Notifications } from '@/pages/Notifications'
import { Profile } from '@/pages/Profile'
import { Analytics } from '@/pages/Analytics'
import { Members } from '@/pages/Members'
import { IssuedBooksAdmin } from '@/pages/IssuedBooksAdmin'
import { Library } from 'lucide-react'

const ProtectedRoute: React.FC<{ children: React.ReactNode; adminOnly?: boolean }> = ({
  children, adminOnly = false,
}) => {
  const { user, loading } = useAuth()
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--ink-950)' }}>
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 rounded-2xl flex items-center justify-center animate-pulse"
            style={{ background: 'linear-gradient(135deg,#A8832C,#C9A24B)', boxShadow: '0 0 24px rgba(201,162,75,0.35)' }}>
            <Library size={22} style={{ color: '#0B0D14' }} />
          </div>
          <p className="text-sm animate-pulse" style={{ color: 'var(--text-muted)' }}>Loading LibraVerse…</p>
        </div>
      </div>
    )
  }
  if (!user) return <Navigate to="/landing" replace />
  if (adminOnly && user.role !== 'admin') return <Navigate to="/dashboard" replace />
  return <>{children}</>
}

export default function App() {
  const { isDark } = useThemeStore()
  const { user } = useAuth()
  const { fetchNotifications, subscribeToRealtime } = useNotificationStore()

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark)
  }, [isDark])

  useEffect(() => {
    if (!user) return
    fetchNotifications(user.id)
    const unsub = subscribeToRealtime(user.id)
    return unsub
  }, [user?.id])

  return (
    <Routes>
      <Route path="/landing" element={<Landing />} />
      <Route path="/auth" element={<Auth />} />

      <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="catalog" element={<Catalog />} />
        <Route path="books/:id" element={<BookDetail />} />
        <Route path="my-borrows" element={<MyBorrows />} />
        <Route path="discover" element={<Discover />} />
        <Route path="wishlist" element={<Wishlist />} />
        <Route path="fines" element={<Fines />} />
        <Route path="notifications" element={<Notifications />} />
        <Route path="profile" element={<Profile />} />

        <Route path="analytics" element={<ProtectedRoute adminOnly><Analytics /></ProtectedRoute>} />
        <Route path="members" element={<ProtectedRoute adminOnly><Members /></ProtectedRoute>} />
        <Route path="issued" element={<ProtectedRoute adminOnly><IssuedBooksAdmin /></ProtectedRoute>} />
      </Route>

      <Route path="*" element={<Navigate to="/landing" replace />} />
    </Routes>
  )
}
