// ─── BORROW CONSTANTS ─────────────────────────────────────────────────────
export const DEFAULT_BORROW_DAYS = 14
export const FINE_PER_DAY = 0.50 // USD per overdue day

// ─── GENRE COLOR SYSTEM ───────────────────────────────────────────────────
// Single source of truth for genre → color/gradient mapping.
// Used on BookCard, BookDetail, admin tables, category cards everywhere.
export const GENRE_COLORS: Record<string, {
  primary: string
  gradient: string
  glow: string
  badge: string
  overlay: string
}> = {
  fiction: {
    primary: '#3C5FA0',
    gradient: 'from-sapphire-700 to-sapphire-900',
    glow: 'shadow-[0_0_24px_rgba(60,95,160,0.5)]',
    badge: 'bg-sapphire-500/20 text-sapphire-300 border-sapphire-500/30',
    overlay: 'rgba(60,95,160,0.22)',
  },
  'sci-fi': {
    primary: '#1B8A6B',
    gradient: 'from-emerald-700 to-ink-900',
    glow: 'shadow-[0_0_24px_rgba(27,138,107,0.5)]',
    badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
    overlay: 'rgba(27,138,107,0.22)',
  },
  'science fiction': {
    primary: '#1B8A6B',
    gradient: 'from-emerald-700 to-ink-900',
    glow: 'shadow-[0_0_24px_rgba(27,138,107,0.5)]',
    badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
    overlay: 'rgba(27,138,107,0.22)',
  },
  fantasy: {
    primary: '#C9A24B',
    gradient: 'from-gilt-600 to-ink-900',
    glow: 'shadow-[0_0_24px_rgba(201,162,75,0.5)]',
    badge: 'bg-gilt-500/20 text-gilt-300 border-gilt-500/30',
    overlay: 'rgba(201,162,75,0.22)',
  },
  mystery: {
    primary: '#A6304C',
    gradient: 'from-garnet-700 to-ink-950',
    glow: 'shadow-[0_0_24px_rgba(166,48,76,0.5)]',
    badge: 'bg-garnet-500/20 text-garnet-300 border-garnet-500/30',
    overlay: 'rgba(166,48,76,0.22)',
  },
  thriller: {
    primary: '#8C2240',
    gradient: 'from-garnet-800 to-ink-950',
    glow: 'shadow-[0_0_24px_rgba(140,34,64,0.5)]',
    badge: 'bg-garnet-600/20 text-garnet-200 border-garnet-600/30',
    overlay: 'rgba(140,34,64,0.22)',
  },
  horror: {
    primary: '#6B1A36',
    gradient: 'from-garnet-900 to-ink-950',
    glow: 'shadow-[0_0_24px_rgba(107,26,54,0.55)]',
    badge: 'bg-garnet-800/25 text-garnet-200 border-garnet-700/30',
    overlay: 'rgba(107,26,54,0.28)',
  },
  romance: {
    primary: '#6B2F8C',
    gradient: 'from-plum-700 to-ink-950',
    glow: 'shadow-[0_0_24px_rgba(107,47,140,0.5)]',
    badge: 'bg-plum-500/20 text-plum-300 border-plum-500/30',
    overlay: 'rgba(107,47,140,0.22)',
  },
  biography: {
    primary: '#1B8A6B',
    gradient: 'from-emerald-600 to-emerald-900',
    glow: 'shadow-[0_0_24px_rgba(27,138,107,0.5)]',
    badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
    overlay: 'rgba(27,138,107,0.22)',
  },
  history: {
    primary: '#C9A24B',
    gradient: 'from-gilt-600 to-ink-800',
    glow: 'shadow-[0_0_24px_rgba(201,162,75,0.5)]',
    badge: 'bg-gilt-500/20 text-gilt-300 border-gilt-500/30',
    overlay: 'rgba(201,162,75,0.22)',
  },
  'self-help': {
    primary: '#3C5FA0',
    gradient: 'from-sapphire-600 to-sapphire-900',
    glow: 'shadow-[0_0_24px_rgba(60,95,160,0.5)]',
    badge: 'bg-sapphire-500/20 text-sapphire-300 border-sapphire-500/30',
    overlay: 'rgba(60,95,160,0.22)',
  },
  science: {
    primary: '#1B8A6B',
    gradient: 'from-emerald-600 to-ink-900',
    glow: 'shadow-[0_0_24px_rgba(27,138,107,0.5)]',
    badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
    overlay: 'rgba(27,138,107,0.22)',
  },
  classics: {
    primary: '#C9A24B',
    gradient: 'from-gilt-500 to-ink-900',
    glow: 'shadow-[0_0_24px_rgba(201,162,75,0.5)]',
    badge: 'bg-gilt-500/20 text-gilt-300 border-gilt-500/30',
    overlay: 'rgba(201,162,75,0.22)',
  },
  poetry: {
    primary: '#A6304C',
    gradient: 'from-garnet-600 to-garnet-900',
    glow: 'shadow-[0_0_24px_rgba(166,48,76,0.5)]',
    badge: 'bg-garnet-500/20 text-garnet-300 border-garnet-500/30',
    overlay: 'rgba(166,48,76,0.22)',
  },
  philosophy: {
    primary: '#6B2F8C',
    gradient: 'from-plum-600 to-plum-900',
    glow: 'shadow-[0_0_24px_rgba(107,47,140,0.5)]',
    badge: 'bg-plum-500/20 text-plum-300 border-plum-500/30',
    overlay: 'rgba(107,47,140,0.22)',
  },
}

export const GENRE_DEFAULT = {
  primary: '#C9A24B',
  gradient: 'from-gilt-600 to-ink-900',
  glow: 'shadow-[0_0_24px_rgba(201,162,75,0.45)]',
  badge: 'bg-gilt-500/20 text-gilt-300 border-gilt-500/30',
  overlay: 'rgba(201,162,75,0.18)',
}

export function getGenreStyle(slug?: string | null) {
  if (!slug) return GENRE_DEFAULT
  const key = slug.toLowerCase().trim()
  return GENRE_COLORS[key] ?? GENRE_DEFAULT
}
