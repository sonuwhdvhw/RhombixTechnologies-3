/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // ── Open Stacks paper tones ───────────────────────────────────────
        paper: {
          50:  '#FAF7F2',
          100: '#FFFFFF',
          200: '#EDE7DD',
        },
        // ── Anchor plum — signature brand ─────────────────────────────────
        plum: {
          900: '#1e0a1e',
          800: '#2d1230',
          700: '#3a1a3e',
          600: '#4A2545',  // --anchor-plum
          500: '#6B3A63',  // --anchor-plum-light
          400: '#8B5A83',
          300: '#AB80A3',
          200: '#CBAACC',
          100: '#EAD5E8',
        },
        // ── 5 accent colors ───────────────────────────────────────────────
        coral: {
          600: '#D94040',
          500: '#FF5A5F',  // --accent-coral
          400: '#FF7A7E',
          300: '#FF9EA1',
          200: '#FFCCCF',
          100: '#FFE8E9',
        },
        teal: {
          600: '#00877A',
          500: '#00B8A9',  // --accent-teal
          400: '#00D4C3',
          300: '#33DDD0',
          200: '#80ECE6',
          100: '#D0F7F5',
        },
        marigold: {
          600: '#CC9200',
          500: '#FFB800',  // --accent-marigold
          400: '#FFC933',
          300: '#FFD966',
          200: '#FFEC99',
          100: '#FFF7D6',
        },
        cobalt: {
          600: '#1A3FCC',
          500: '#2E5EFF',  // --accent-cobalt
          400: '#5578FF',
          300: '#7D99FF',
          200: '#AABCFF',
          100: '#D6E0FF',
        },
        grass: {
          600: '#2A7A42',
          500: '#3DAA5C',  // --accent-grass
          400: '#5CBD76',
          300: '#80CD94',
          200: '#AADDB8',
          100: '#D4EFDB',
        },
        // Legacy aliases so old Tailwind class references don't break
        ink: {
          950: '#FAF7F2',
          900: '#FFFFFF',
          800: '#EDE7DD',
          700: '#D6CFC4',
          600: '#C0B8B0',
        },
        navy: {
          950: '#FAF7F2',
          900: '#FFFFFF',
          800: '#EDE7DD',
        },
        gilt: {
          600: '#CC9200',
          500: '#FFB800',
          400: '#FFC933',
          300: '#6B3A63',
          200: '#EAD5E8',
          100: '#F5EDF4',
        },
        emerald: {
          500: '#3DAA5C',
          400: '#5CBD76',
          300: '#80CD94',
          200: '#AADDB8',
          100: '#D4EFDB',
        },
        garnet: {
          500: '#FF5A5F',
          400: '#FF7A7E',
          300: '#FF9EA1',
          200: '#FFCCCF',
          100: '#FFE8E9',
        },
        sapphire: {
          500: '#2E5EFF',
          400: '#5578FF',
          300: '#7D99FF',
          200: '#AABCFF',
          100: '#D6E0FF',
        },
      },
      fontFamily: {
        display: ['"Fraunces"', 'Georgia', 'serif'],
        sans:    ['Inter', 'system-ui', 'sans-serif'],
        mono:    ['"IBM Plex Mono"', '"Fira Code"', 'monospace'],
      },
      backgroundImage: {
        'gradient-brand': 'linear-gradient(135deg, #4A2545 0%, #6B3A63 100%)',
        'gradient-plum':  'linear-gradient(135deg, #4A2545 0%, #6B3A63 100%)',
        'gradient-card':  'linear-gradient(135deg, rgba(74,37,69,0.06) 0%, rgba(0,184,169,0.03) 100%)',
      },
      animation: {
        'float':      'float 6s ease-in-out infinite',
        'pulse-slow': 'pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'shimmer':    'shimmer 2s linear infinite',
        'spin-slow':  'spin 8s linear infinite',
      },
      keyframes: {
        float:   { '0%, 100%': { transform: 'translateY(0px)' }, '50%': { transform: 'translateY(-20px)' } },
        shimmer: { '0%': { backgroundPosition: '-200% 0' }, '100%': { backgroundPosition: '200% 0' } },
      },
      backdropBlur: { xs: '2px' },
      boxShadow: {
        'glow-plum':    '0 0 20px rgba(74,37,69,0.25)',
        'glow-sm':      '0 0 10px rgba(74,37,69,0.12)',
        'glow-purple':  '0 0 20px rgba(74,37,69,0.25)',
        'glow-gilt':    '0 0 20px rgba(255,184,0,0.30)',
        'glow-cyan':    '0 0 20px rgba(0,184,169,0.30)',
        'card':         '0 1px 4px rgba(0,0,0,0.06), 0 4px 16px rgba(0,0,0,0.04)',
        'card-hover':   '0 4px 24px rgba(0,0,0,0.10), 0 1px 4px rgba(0,0,0,0.06)',
        'spine-active': '4px 0 20px rgba(74,37,69,0.18)',
      },
    },
  },
  plugins: [],
}
