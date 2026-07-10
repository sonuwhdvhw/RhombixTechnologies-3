import React from 'react'
import { motion } from 'framer-motion'
import { useCountUp } from '@/hooks/useCountUp'
import { staggerItem } from '@/animations/variants'
import { TrendingUp, TrendingDown } from 'lucide-react'

interface StatCardProps {
  title: string; value: number; prefix?: string; suffix?: string
  icon: React.ReactNode; iconColor?: string
  trend?: number; trendLabel?: string; trendIsCount?: boolean; decimals?: number
}

export const StatCard: React.FC<StatCardProps> = ({
  title, value, prefix = '', suffix = '', icon, iconColor = 'text-gilt-300',
  trend, trendLabel, trendIsCount = false, decimals = 0,
}) => {
  const count = useCountUp(Math.round(value))
  const displayValue = decimals > 0 ? value.toFixed(decimals) : count.toLocaleString()

  return (
    <motion.div variants={staggerItem}
      className="relative glass-card p-6 transition-all duration-300 hover:-translate-y-1 group cursor-default overflow-hidden">
      <div className="flex items-start justify-between mb-4">
        <p className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>{title}</p>
        <motion.div className={`p-2.5 rounded-xl ${iconColor} group-hover:scale-110 transition-transform duration-300`}
          style={{ background: 'rgba(201,162,75,0.08)' }} whileHover={{ rotate: 5 }}>
          {icon}
        </motion.div>
      </div>

      <div className="mb-2">
        <span className="font-display text-4xl font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
          {prefix}{displayValue}{suffix}
        </span>
      </div>

      {trend !== undefined && (
        <div className="flex items-center gap-1">
          {trend >= 0
            ? <TrendingUp size={13} style={{ color: '#1B8A6B' }} />
            : <TrendingDown size={13} style={{ color: '#A6304C' }} />}
          <span className="text-xs font-semibold font-mono" style={{ color: trend >= 0 ? '#1B8A6B' : '#A6304C' }}>
            {trend >= 0 ? '+' : ''}{trend}{trendIsCount ? '' : '%'}
          </span>
          {trendLabel && <span className="text-xs ml-1" style={{ color: 'var(--text-muted)' }}>{trendLabel}</span>}
        </div>
      )}

      {/* Gilt accent line at bottom */}
      <motion.div className="absolute bottom-0 left-0 h-0.5 rounded-b-2xl"
        style={{ background: 'linear-gradient(90deg, #C9A24B, #3C5FA0 50%, #1B8A6B)' }}
        initial={{ width: 0 }} animate={{ width: '45%' }}
        transition={{ delay: 0.4, duration: 0.9, ease: 'easeOut' }} />
    </motion.div>
  )
}
