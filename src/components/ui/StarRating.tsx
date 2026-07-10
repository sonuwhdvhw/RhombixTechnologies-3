import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { Star } from 'lucide-react'

interface StarRatingProps {
  rating: number
  maxRating?: number
  size?: number
  interactive?: boolean
  onRate?: (rating: number) => void
}

export const StarRating: React.FC<StarRatingProps> = ({
  rating, maxRating = 5, size = 16, interactive = false, onRate,
}) => {
  const [hovered, setHovered] = useState(0)
  const displayRating = interactive && hovered ? hovered : rating

  return (
    <div className="flex items-center gap-0.5">
      {Array.from({ length: maxRating }).map((_, i) => {
        const filled = i + 1 <= displayRating
        const partial = !filled && i < displayRating && i + 1 > displayRating
        const fillPercent = partial ? (displayRating - i) * 100 : 0

        return (
          <motion.button
            key={i}
            type={interactive ? 'button' : undefined}
            onClick={() => interactive && onRate?.(i + 1)}
            onMouseEnter={() => interactive && setHovered(i + 1)}
            onMouseLeave={() => interactive && setHovered(0)}
            whileHover={interactive ? { scale: 1.2 } : {}}
            whileTap={interactive ? { scale: 0.9 } : {}}
            className={interactive ? 'cursor-pointer' : 'cursor-default'}
            style={{ background: 'none', border: 'none', padding: 0 }}
          >
            <div className="relative" style={{ width: size, height: size }}>
              {/* Background star (empty) */}
              <Star
                size={size}
                className="absolute inset-0 text-slate-600"
                fill="currentColor"
              />
              {/* Filled star */}
              <div
                className="absolute inset-0 overflow-hidden"
                style={{ width: filled ? '100%' : `${fillPercent}%` }}
              >
                <Star
                  size={size}
                  className="text-amber-400"
                  fill="currentColor"
                />
              </div>
            </div>
          </motion.button>
        )
      })}
    </div>
  )
}
