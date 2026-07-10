import React from 'react'
import { motion } from 'framer-motion'

interface EmptyStateProps {
  title: string
  description?: string
  action?: React.ReactNode
  icon?: React.ReactNode
}

const FloatingBookSVG: React.FC = () => (
  <motion.svg
    width="120"
    height="120"
    viewBox="0 0 120 120"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    animate={{ y: [0, -12, 0] }}
    transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
  >
    <defs>
      <linearGradient id="bookGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#6B2F8C" stopOpacity="0.8" />
        <stop offset="100%" stopColor="#1B8A6B" stopOpacity="0.8" />
      </linearGradient>
    </defs>
    {/* Book shadow */}
    <ellipse cx="60" cy="105" rx="30" ry="6" fill="rgba(124,58,237,0.2)" />
    {/* Book body */}
    <rect x="25" y="25" width="70" height="75" rx="6" fill="url(#bookGrad)" opacity="0.9" />
    {/* Book spine */}
    <rect x="25" y="25" width="12" height="75" rx="6" fill="rgba(255,255,255,0.15)" />
    {/* Book pages */}
    <rect x="40" y="35" width="45" height="4" rx="2" fill="rgba(255,255,255,0.5)" />
    <rect x="40" y="45" width="40" height="3" rx="1.5" fill="rgba(255,255,255,0.3)" />
    <rect x="40" y="53" width="42" height="3" rx="1.5" fill="rgba(255,255,255,0.3)" />
    <rect x="40" y="61" width="35" height="3" rx="1.5" fill="rgba(255,255,255,0.3)" />
    <rect x="40" y="69" width="38" height="3" rx="1.5" fill="rgba(255,255,255,0.3)" />
    {/* Stars */}
    <motion.circle
      cx="15"
      cy="30"
      r="3"
      fill="#1B8A6B"
      opacity="0.6"
      animate={{ scale: [1, 1.5, 1], opacity: [0.6, 1, 0.6] }}
      transition={{ duration: 2, repeat: Infinity, delay: 0.5 }}
    />
    <motion.circle
      cx="105"
      cy="45"
      r="2"
      fill="#A6304C"
      opacity="0.6"
      animate={{ scale: [1, 1.5, 1], opacity: [0.6, 1, 0.6] }}
      transition={{ duration: 2.5, repeat: Infinity, delay: 1 }}
    />
    <motion.circle
      cx="20"
      cy="80"
      r="2"
      fill="#C9A24B"
      opacity="0.4"
      animate={{ scale: [1, 1.3, 1], opacity: [0.4, 0.8, 0.4] }}
      transition={{ duration: 3, repeat: Infinity, delay: 0.2 }}
    />
  </motion.svg>
)

export const EmptyState: React.FC<EmptyStateProps> = ({
  title, description, action, icon,
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center justify-center py-20 px-4 text-center"
    >
      <div className="mb-6">
        {icon || <FloatingBookSVG />}
      </div>
      <h3 className="text-xl font-bold font-display mb-2" style={{ color: 'var(--text-primary)' }}>{title}</h3>
      {description && (
        <p className="text-sm max-w-sm mb-6" style={{ color: 'var(--text-secondary)' }}>{description}</p>
      )}
      {action && <div className="mt-2">{action}</div>}
    </motion.div>
  )
}
