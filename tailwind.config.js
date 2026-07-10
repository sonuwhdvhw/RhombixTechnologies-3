/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // ── Illuminated Library ink tones (replace navy) ──────────────────
        ink: {
          950: '#0B0D14',   // base background
          900: '#14171F',   // surface / card background
          800: '#1C2029',   // elevated surface / hover state
          700: '#252836',
          600: '#2E3244',
        },
        // Legacy alias so existing 'navy-*' classes still resolve
        navy: {
          950: '#0B0D14',
          900: '#14171F',
          800: '#1C2029',
          700: '#252836',
          600: '#2E3244',
          500: '#363A52',
        },
        // ── Gilt (gold leaf) — primary accent ────────────────────────────
        gilt: {
          600: '#A8832C',
          500: '#C9A24B',   // signature gilt
          400: '#D4B267',
          300: '#E0C27A',   // lighter gilt for text
          200: '#EDD9A3',
          100: '#F7EDD0',
        },
        // ── Jewel tones (genre + state accents) ──────────────────────────
        emerald: {  // success / free download / biography
          950: '#051a12', 900: '#0a2e1f', 800: '#0f4a31',
          700: '#156641', 600: '#1b7a4e', 500: '#1B8A6B',
          400: '#2aab87', 300: '#4ec9a6', 200: '#7dd9c0', 100: '#b3ecdf',
        },
        garnet: {   // overdue / destructive / horror / mystery
          900: '#2d0c18', 800: '#4a1226', 700: '#6b1a36',
          600: '#8c2240', 500: '#A6304C', 400: '#c84a68',
          300: '#e07090', 200: '#f0a8bc', 100: '#f8d4de',
        },
        sapphire: { // links / info / fiction / sci-fi
          900: '#0d1a3a', 800: '#162752', 700: '#1f3670',
          600: '#2d4a8a', 500: '#3C5FA0', 400: '#5278c0',
          300: '#7295d4', 200: '#a0b8e6', 100: '#cdd9f2',
        },
        plum: {     // biography / romance / self-help
          900: '#1e0a2e', 800: '#2e1045', 700: '#3f175e',
          600: '#522070', 500: '#6B2F8C', 400: '#8a4aab',
          300: '#aa70c6', 200: '#caa4de', 100: '#e5d2ef',
        },
        parchment: {  // light / reading mode
          100: '#F3ECDD',
          200: '#E8DFC8',
          text: '#2A2419',
        },
        // Legacy brand aliases
        brand: {
          purple: '#C9A24B',
          violet: '#E0C27A',
          cyan: '#1B8A6B',
          blue: '#3C5FA0',
        },
      },
      fontFamily: {
        display: ['"Fraunces"', 'Georgia', 'serif'],
        sans:    ['Inter', 'system-ui', 'sans-serif'],
        mono:    ['"IBM Plex Mono"', '"Fira Code"', 'monospace'],
      },
      backgroundImage: {
        'gradient-brand':  'linear-gradient(135deg, #C9A24B 0%, #1B8A6B 100%)',
        'gradient-gilt':   'linear-gradient(135deg, #A8832C 0%, #E0C27A 100%)',
        'gradient-card':   'linear-gradient(135deg, rgba(201,162,75,0.08) 0%, rgba(27,138,107,0.04) 100%)',
        'spine-texture':   'repeating-linear-gradient(90deg, transparent, transparent 2px, rgba(255,255,255,0.015) 2px, rgba(255,255,255,0.015) 4px)',
      },
      animation: {
        'float':      'float 6s ease-in-out infinite',
        'pulse-slow': 'pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'shimmer':    'shimmer 2s linear infinite',
        'spin-slow':  'spin 8s linear infinite',
        'gilt-draw':  'giltDraw 0.4s ease-out forwards',
      },
      keyframes: {
        float: { '0%, 100%': { transform: 'translateY(0px)' }, '50%': { transform: 'translateY(-20px)' } },
        shimmer: { '0%': { backgroundPosition: '-200% 0' }, '100%': { backgroundPosition: '200% 0' } },
        giltDraw: { '0%': { opacity: 0, strokeDashoffset: '100%' }, '100%': { opacity: 1, strokeDashoffset: '0%' } },
      },
      backdropBlur: { xs: '2px' },
      boxShadow: {
        // Gilt glow (replaces purple glow everywhere)
        'glow-gilt':    '0 0 20px rgba(201,162,75,0.35)',
        'glow-gilt-lg': '0 0 40px rgba(201,162,75,0.25)',
        'glow-sm':      '0 0 10px rgba(201,162,75,0.18)',
        // Legacy names remapped to gilt
        'glow-purple':  '0 0 20px rgba(201,162,75,0.35)',
        'glow-cyan':    '0 0 20px rgba(27,138,107,0.35)',
        // Card shadows
        'card':         '0 4px 24px rgba(0,0,0,0.6)',
        'card-hover':   '0 8px 40px rgba(201,162,75,0.18), 0 2px 0 rgba(201,162,75,0.3) inset',
        // Spine shelf
        'spine-active': '4px 0 24px rgba(201,162,75,0.3), inset -1px 0 0 rgba(201,162,75,0.6)',
      },
      borderColor: {
        'gilt-subtle': 'rgba(201,162,75,0.18)',
        'gilt-mid':    'rgba(201,162,75,0.35)',
        'gilt-bright': 'rgba(201,162,75,0.65)',
      },
    },
  },
  plugins: [],
}
