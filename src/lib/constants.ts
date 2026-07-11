// ─── BORROW CONSTANTS ─────────────────────────────────────────────────────
export const DEFAULT_BORROW_DAYS = 14
export const FINE_PER_DAY = 0.50 // USD per overdue day

// ─── GENRE COLOR SYSTEM — Open Stacks palette ─────────────────────────────
// 6-color signature set:
//   cobalt   #2E5EFF  → Fiction, Self-Help
//   teal     #00B8A9  → Sci-Fi, Science, Biography
//   marigold #FFB800  → History, Children's, Classics, Fantasy
//   coral    #FF5A5F  → Romance, Poetry, Thriller
//   plum     #4A2545  → Horror, Philosophy, Mystery
//   grass    #3DAA5C  → General / Biography alt
export const GENRE_COLORS: Record<string, {
  primary: string
  gradient: string
  glow: string
  badge: string
  overlay: string
}> = {
  fiction: {
    primary: '#2E5EFF',
    gradient: 'from-cobalt-600 to-cobalt-900',
    glow: 'shadow-[0_0_24px_rgba(46,94,255,0.4)]',
    badge: 'bg-cobalt-500/15 text-cobalt-600 border-cobalt-500/30',
    overlay: 'rgba(46,94,255,0.18)',
  },
  'sci-fi': {
    primary: '#00B8A9',
    gradient: 'from-teal-600 to-teal-900',
    glow: 'shadow-[0_0_24px_rgba(0,184,169,0.4)]',
    badge: 'bg-teal-500/15 text-teal-600 border-teal-500/30',
    overlay: 'rgba(0,184,169,0.18)',
  },
  'science fiction': {
    primary: '#00B8A9',
    gradient: 'from-teal-600 to-teal-900',
    glow: 'shadow-[0_0_24px_rgba(0,184,169,0.4)]',
    badge: 'bg-teal-500/15 text-teal-600 border-teal-500/30',
    overlay: 'rgba(0,184,169,0.18)',
  },
  fantasy: {
    primary: '#FFB800',
    gradient: 'from-marigold-600 to-marigold-900',
    glow: 'shadow-[0_0_24px_rgba(255,184,0,0.4)]',
    badge: 'bg-marigold-500/15 text-marigold-600 border-marigold-500/30',
    overlay: 'rgba(255,184,0,0.18)',
  },
  mystery: {
    primary: '#4A2545',
    gradient: 'from-plum-700 to-plum-900',
    glow: 'shadow-[0_0_24px_rgba(74,37,69,0.4)]',
    badge: 'bg-plum-600/15 text-plum-600 border-plum-500/30',
    overlay: 'rgba(74,37,69,0.18)',
  },
  thriller: {
    primary: '#FF5A5F',
    gradient: 'from-coral-600 to-coral-900',
    glow: 'shadow-[0_0_24px_rgba(255,90,95,0.4)]',
    badge: 'bg-coral-500/15 text-coral-600 border-coral-500/30',
    overlay: 'rgba(255,90,95,0.18)',
  },
  horror: {
    primary: '#4A2545',
    gradient: 'from-plum-800 to-plum-900',
    glow: 'shadow-[0_0_24px_rgba(74,37,69,0.5)]',
    badge: 'bg-plum-700/15 text-plum-700 border-plum-600/30',
    overlay: 'rgba(74,37,69,0.22)',
  },
  romance: {
    primary: '#FF5A5F',
    gradient: 'from-coral-500 to-coral-700',
    glow: 'shadow-[0_0_24px_rgba(255,90,95,0.4)]',
    badge: 'bg-coral-500/15 text-coral-600 border-coral-500/30',
    overlay: 'rgba(255,90,95,0.18)',
  },
  biography: {
    primary: '#3DAA5C',
    gradient: 'from-grass-600 to-grass-900',
    glow: 'shadow-[0_0_24px_rgba(61,170,92,0.4)]',
    badge: 'bg-grass-500/15 text-grass-600 border-grass-500/30',
    overlay: 'rgba(61,170,92,0.18)',
  },
  history: {
    primary: '#FFB800',
    gradient: 'from-marigold-600 to-marigold-800',
    glow: 'shadow-[0_0_24px_rgba(255,184,0,0.4)]',
    badge: 'bg-marigold-500/15 text-marigold-600 border-marigold-500/30',
    overlay: 'rgba(255,184,0,0.18)',
  },
  'self-help': {
    primary: '#2E5EFF',
    gradient: 'from-cobalt-600 to-cobalt-900',
    glow: 'shadow-[0_0_24px_rgba(46,94,255,0.4)]',
    badge: 'bg-cobalt-500/15 text-cobalt-600 border-cobalt-500/30',
    overlay: 'rgba(46,94,255,0.18)',
  },
  science: {
    primary: '#00B8A9',
    gradient: 'from-teal-600 to-teal-900',
    glow: 'shadow-[0_0_24px_rgba(0,184,169,0.4)]',
    badge: 'bg-teal-500/15 text-teal-600 border-teal-500/30',
    overlay: 'rgba(0,184,169,0.18)',
  },
  classics: {
    primary: '#FFB800',
    gradient: 'from-marigold-500 to-marigold-800',
    glow: 'shadow-[0_0_24px_rgba(255,184,0,0.4)]',
    badge: 'bg-marigold-500/15 text-marigold-600 border-marigold-500/30',
    overlay: 'rgba(255,184,0,0.18)',
  },
  poetry: {
    primary: '#FF5A5F',
    gradient: 'from-coral-500 to-coral-700',
    glow: 'shadow-[0_0_24px_rgba(255,90,95,0.4)]',
    badge: 'bg-coral-500/15 text-coral-600 border-coral-500/30',
    overlay: 'rgba(255,90,95,0.18)',
  },
  philosophy: {
    primary: '#4A2545',
    gradient: 'from-plum-600 to-plum-900',
    glow: 'shadow-[0_0_24px_rgba(74,37,69,0.4)]',
    badge: 'bg-plum-600/15 text-plum-600 border-plum-500/30',
    overlay: 'rgba(74,37,69,0.18)',
  },
  "children's": {
    primary: '#FFB800',
    gradient: 'from-marigold-400 to-marigold-700',
    glow: 'shadow-[0_0_24px_rgba(255,184,0,0.4)]',
    badge: 'bg-marigold-500/15 text-marigold-600 border-marigold-500/30',
    overlay: 'rgba(255,184,0,0.18)',
  },
}

export const GENRE_DEFAULT = {
  primary: '#4A2545',
  gradient: 'from-plum-600 to-plum-900',
  glow: 'shadow-[0_0_24px_rgba(74,37,69,0.35)]',
  badge: 'bg-plum-600/15 text-plum-600 border-plum-500/30',
  overlay: 'rgba(74,37,69,0.15)',
}

export function getGenreStyle(slug?: string | null) {
  if (!slug) return GENRE_DEFAULT
  const key = slug.toLowerCase().trim()
  return GENRE_COLORS[key] ?? GENRE_DEFAULT
}
