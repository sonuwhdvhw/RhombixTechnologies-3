import React from 'react'
import { cn } from '@/lib/utils'

interface BadgeProps {
  children: React.ReactNode
  color?: string
  className?: string
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'info'
}

const variantStyles = {
  default: 'bg-gilt-500/15 text-gilt-300 border-gilt-500/25',
  success: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/25',
  warning: 'bg-gilt-500/15 text-gilt-300 border-gilt-500/25',
  danger:  'bg-garnet-500/15 text-garnet-300 border-garnet-500/25',
  info:    'bg-sapphire-500/15 text-sapphire-300 border-sapphire-500/25',
}

export const Badge: React.FC<BadgeProps> = ({ children, color, className, variant = 'default' }) => {
  const style = color ? { backgroundColor: `${color}22`, color, borderColor: `${color}44` } : {}
  return (
    <span className={cn('badge border text-xs font-semibold', !color && variantStyles[variant], className)} style={style}>
      {children}
    </span>
  )
}

export const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const styles: Record<string, string> = {
    issued:   'bg-sapphire-500/15 text-sapphire-300 border-sapphire-500/25',
    returned: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/25',
    overdue:  'bg-garnet-500/15 text-garnet-300 border-garnet-500/25',
    pending:  'bg-gilt-500/15 text-gilt-300 border-gilt-500/25',
    approved: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/25',
    borrowed: 'bg-sapphire-500/15 text-sapphire-300 border-sapphire-500/25',
    rejected: 'bg-garnet-500/15 text-garnet-300 border-garnet-500/25',
  }
  const labels: Record<string, string> = {
    issued: 'Issued', returned: 'Returned', overdue: 'Overdue',
    pending: 'Pending', approved: 'Approved', borrowed: 'Borrowed', rejected: 'Rejected',
  }
  return (
    <span className={cn('badge border text-xs font-semibold', styles[status] || styles.issued)}>
      {labels[status] || status}
    </span>
  )
}
