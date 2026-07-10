import React, { useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Sidebar } from './Sidebar'
import { Navbar } from './Navbar'
import { MobileBottomNav } from './MobileBottomNav'
import { pageTransition } from '@/animations/variants'

const pageTitles: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/catalog': 'Book Catalog',
  '/books': 'Book Details',
  '/my-borrows': 'My Borrows',
  '/borrows': 'Borrow Management',
  '/wishlist': 'My Wishlist',
  '/fines': 'Fines',
  '/members': 'Members',
  '/analytics': 'Analytics',
  '/notifications': 'Notifications',
  '/profile': 'My Profile',
}

export const Layout: React.FC = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const { pathname } = useLocation()

  const title = Object.entries(pageTitles).find(([path]) =>
    pathname.startsWith(path)
  )?.[1] || 'LibraVerse'

  return (
    <div className="flex min-h-screen relative overflow-hidden" style={{ background: 'var(--ink-950)' }}>
      {/* Background orbs — gilt + jewel tones */}
      <div className="orb w-[500px] h-[500px] top-0 -left-32 -translate-y-1/2" style={{ background: 'rgba(201,162,75,0.16)' }} />
      <div className="orb w-[400px] h-[400px] bottom-0 right-0 translate-x-1/3 translate-y-1/3" style={{ background: 'rgba(27,138,107,0.16)' }} />
      <div className="orb w-[300px] h-[300px] top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" style={{ background: 'rgba(60,95,160,0.16)' }} />

      {/* Desktop Sidebar */}
      <Sidebar />

      {/* Mobile Sidebar */}
      <Sidebar
        isMobile
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      {/* Main content */}
      <div className="flex-1 flex flex-col min-h-screen min-w-0">
        <Navbar
          onMenuClick={() => setSidebarOpen(true)}
          title={title}
        />

        <main className="flex-1 p-4 md:p-6 lg:p-8 pb-24 lg:pb-8 overflow-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={pathname}
              variants={pageTransition}
              initial="initial"
              animate="animate"
              exit="exit"
              className="max-w-7xl mx-auto"
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Mobile bottom nav */}
      <MobileBottomNav />
    </div>
  )
}
