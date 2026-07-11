# LibraVerse 📚

> A production-grade, portfolio-quality Library Management System — the kind that gets a fresher hired on the spot.

![LibraVerse](https://img.shields.io/badge/LibraVerse-Premium%20LMS-7C3AED?style=for-the-badge&logo=bookstack&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=flat-square&logo=typescript)
![Supabase](https://img.shields.io/badge/Supabase-Backend-3ECF8E?style=flat-square&logo=supabase)
![Vite](https://img.shields.io/badge/Vite-5.x-646CFF?style=flat-square&logo=vite)

---

## ✨ What is LibraVerse?

LibraVerse is a full-stack library management platform with a clean **Open Stacks** light theme, instant book issuing, global real-world book search, free legal downloads, and a live admin dashboard. Every screen is animated, responsive, and connected to a real Supabase backend.

---

## 🚀 Features

### Member Side
| Feature | Description |
|---|---|
| **Instant Issuing** | Click "Borrow Now" → book issued immediately, no approval needed |
| **Due Date Tracking** | Days-left badge: green → amber (≤3 days) → red "Overdue" |
| **My Borrows Timeline** | Animated vertical timeline with return flow and condition notes |
| **Global Book Discovery** | Search millions of real books via Open Library API |
| **Free Legal Downloads** | Public-domain books download directly from Project Gutenberg |
| **Wishlist** | Heart books, get notified when they become available |
| **Fines Tracker** | View pending fines ($0.50/day overdue) |
| **Notifications** | Live bell with unread badge via Supabase Realtime |
| **Reviews & Ratings** | Animated fractional star ratings with comments |
| **Profile & Badges** | Avatar upload, reading stats, 5-tier achievement badges |

### Admin Side
| Feature | Description |
|---|---|
| **Issued Books Dashboard** | All active borrows across all users, sortable/searchable |
| **Extend Due Dates** | +7 / +14 days or custom date picker — fires realtime notification to user |
| **Mark Returned** | One-click manual return from admin view |
| **Overdue Filter** | Highlight + filter overdue records with days-overdue badge |
| **Member Management** | View all members, active borrows, ban/unban |
| **Analytics Dashboard** | Stat cards, 30-day trend line chart, genre donut chart, top books leaderboard |
| **Fine Management** | Waive or mark fines as paid |
| **Book Catalog CRUD** | Add/edit/delete books with cover URL, genre, ISBN, copies |

### Design System — Open Stacks
- Light paper backgrounds (`#FAF7F2`, `#FFFFFF`) with anchor-plum + 5-accent signature palette
- Glassmorphism cards — `backdrop-blur`, soft borders, subtle shadow on hover
- Genre-color system: every book genre has its own accent color, glow, and badge
- Framer Motion page transitions, stagger animations, AnimatePresence
- Shimmer skeleton loaders, animated empty states with floating SVG
- Mobile bottom nav + desktop spine-shelf sidebar, fully responsive
- Spine-shelf sidebar: active item filled with `--anchor-plum`, per-section accent edge highlight

---

## 🧱 Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + Vite + TypeScript |
| Styling | Tailwind CSS v3 + custom design system |
| Animations | Framer Motion |
| 3D (landing page) | @react-three/fiber + @react-three/drei + three.js |
| State | Zustand (persisted) |
| Backend | Supabase (Postgres + Auth + Realtime + Storage) |
| Charts | Recharts |
| Forms | react-hook-form + Zod validation |
| Icons | lucide-react |
| Notifications | react-hot-toast (custom themed) |
| QR Codes | qrcode.react |
| Date handling | date-fns |

---

## 📁 Project Structure

```
src/
├── animations/
│   └── variants.ts          # Framer Motion variants (fadeInUp, stagger, pageTransition…)
├── components/
│   ├── ui/
│   │   ├── Badge.tsx         # Badge + StatusBadge (issued/returned/overdue)
│   │   ├── EmptyState.tsx    # Animated floating book SVG illustration
│   │   ├── Modal.tsx         # Framer Motion modal with size variants
│   │   ├── SkeletonLoader.tsx
│   │   ├── StarRating.tsx    # Fractional + interactive star rating
│   │   └── StatCard.tsx      # Count-up animated stat card
│   ├── BookCard.tsx          # Grid & list view — genre-colored overlays
│   ├── Layout.tsx            # Shell: sidebar + navbar + animated page transitions
│   ├── MobileBottomNav.tsx
│   ├── Navbar.tsx
│   └── Sidebar.tsx           # Role-aware nav (admin vs member)
├── hooks/
│   ├── useAuth.ts            # Supabase session bootstrap + onAuthStateChange
│   ├── useBooks.ts
│   ├── useCountUp.ts         # Animated counter hook
│   └── useDebounce.ts
├── lib/
│   ├── api.ts                # All Supabase queries (booksApi, borrowApi, etc.)
│   ├── constants.ts          # DEFAULT_BORROW_DAYS, FINE_PER_DAY, GENRE_COLORS map
│   ├── overdue.ts            # processOverdueBorrows() RPC helper
│   ├── supabase.ts           # Supabase client
│   └── utils.ts              # cn() utility
├── pages/
│   ├── Landing.tsx           # 🌐 Public 3D hero landing page
│   ├── Auth.tsx              # Sign in / sign up
│   ├── Dashboard.tsx         # Stats + trend chart + recent activity
│   ├── Catalog.tsx           # Search, filter, grid/list, admin CRUD
│   ├── BookDetail.tsx        # Full detail, instant borrow, wishlist, QR, reviews
│   ├── MyBorrows.tsx         # Animated timeline with days-left badge
│   ├── Discover.tsx          # 🌍 Global Open Library search + Gutenberg downloads
│   ├── Wishlist.tsx
│   ├── Fines.tsx             # Member + admin fine views
│   ├── Notifications.tsx     # Realtime notification feed
│   ├── Profile.tsx           # Avatar, reading stats, achievement badges
│   ├── Analytics.tsx         # Admin: charts + leaderboard (Recharts)
│   ├── Members.tsx           # Admin: member table with ban/unban
│   └── IssuedBooksAdmin.tsx  # Admin: extend due dates, mark returned
├── store/
│   ├── authStore.ts          # Zustand + persist
│   ├── notificationStore.ts  # Realtime subscription
│   └── themeStore.ts
└── types/
    └── index.ts              # All TypeScript interfaces
```

---

## ⚙️ Setup

### 1. Clone & install

```bash
cd libraverse
npm install
```

### 2. Create a Supabase project

1. Go to [supabase.com](https://supabase.com) → New Project
2. Copy your **Project URL** and **anon/public key** from **Settings → API**

### 3. Configure environment

```bash
cp .env.example .env
```

Edit `.env`:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
```

### 4. Run the database schema

1. Open **Supabase → SQL Editor**
2. Paste the entire contents of `supabase/schema.sql`
3. Click **Run**

This creates all 8 tables, indexes, RLS policies, triggers (instant-issue, return, overdue, wishlist notifications), Realtime subscriptions, and the `avatars` storage bucket.

### 5. Seed sample data

```bash
npm run seed
```

Inserts 8 genre categories and 20 real books with Open Library cover images. Idempotent — safe to re-run.

### 6. Create demo users

In **Supabase → Authentication → Users**, create two accounts:

| Email | Password |
|---|---|
| admin@libraverse.com | password123 |
| member@libraverse.com | password123 |

Then in **SQL Editor**, promote the admin:

```sql
UPDATE public.profiles SET role = 'admin' WHERE email = 'admin@libraverse.com';
```

### 7. Run the app

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) — you'll land on the 3D landing page.

---

## 🔑 Routes

| Path | Access | Description |
|---|---|---|
| `/landing` | Public | 3D hero landing page |
| `/auth` | Public | Sign in / sign up |
| `/dashboard` | Member + Admin | Overview, stats, recent activity |
| `/catalog` | Member + Admin | Book catalog with search/filter/sort |
| `/books/:id` | Member + Admin | Book detail, borrow, reviews, QR code |
| `/my-borrows` | Member | Borrowing timeline |
| `/discover` | Member | Global Open Library + Gutenberg search |
| `/wishlist` | Member | Wishlisted books |
| `/fines` | Member + Admin | Fine tracker |
| `/notifications` | Member | Notification feed |
| `/profile` | Member + Admin | Profile, badges, settings |
| `/issued` | **Admin only** | All issued books, extend/return |
| `/members` | **Admin only** | Member management |
| `/analytics` | **Admin only** | Charts and insights |

---

## 📖 Borrowing Rules

- **No approval step** — borrowing is instant
- Default loan period: **14 days** (change `DEFAULT_BORROW_DAYS` in `src/lib/constants.ts`)
- Fine rate: **$0.50 per overdue day** (change `FINE_PER_DAY` in `src/lib/constants.ts`)
- `books_read` on profiles increments automatically on return (DB trigger)
- Wishlist holders are notified when a returned book becomes available (DB trigger)

## 🌍 Global Discover (Phase 4 & 5)

- Searches [Open Library](https://openlibrary.org/developers/api) (free, no key needed)
- For each result, checks [Gutendex / Project Gutenberg](https://gutendex.com) for a free legal download
- Public-domain books get a **"Free Download"** button linking directly to the PDF/EPUB file
- Copyrighted books use the standard instant-issue borrow flow; on first borrow the book is auto-inserted into the local `books` table as `source: 'external'`

## 🔄 Overdue Processing

Fines are auto-created by calling the `process_overdue_borrows()` Supabase function.

**Option A — Automatic on admin visit (free plan):**
The `/issued` admin page calls the function on every load via `supabase.rpc('process_overdue_borrows')`.

**Option B — pg_cron (paid Supabase plan):**
Uncomment the `cron.schedule` block at the bottom of `supabase/schema.sql`, then run it in SQL Editor.

---

## 🚢 Deployment

### Vercel (frontend)

```bash
npm run build
vercel deploy --prod
```

Set these environment variables in the Vercel dashboard:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

### Supabase RLS

All tables use Row Level Security. Members only see their own data. The `is_admin()` helper function gates all admin operations. No separate backend server is needed.

---

## 🎨 Genre Color System — Open Stacks Palette

Every genre has a dedicated color token in `src/lib/constants.ts`:

```ts
import { getGenreStyle } from '@/lib/constants'

const style = getGenreStyle('fantasy')
// → { primary, gradient, glow, badge, overlay }
```

Used consistently on BookCard covers, BookDetail, Discover cards, and admin tables.

| Genre | Color |
|---|---|
| Fiction | Cobalt `#2E5EFF` |
| Sci-Fi | Teal `#00B8A9` |
| Fantasy | Marigold `#FFB800` |
| Mystery | Plum `#4A2545` |
| Horror | Deep Plum `#4A2545` |
| Romance | Coral `#FF5A5F` |
| Biography | Grass `#3DAA5C` |
| History | Marigold `#FFB800` |
| Self-Help | Cobalt `#2E5EFF` |
| Science | Teal `#00B8A9` |
| Poetry | Coral `#FF5A5F` |
| Philosophy | Plum `#4A2545` |

---

## 🛠️ Scripts

```bash
npm run dev      # Start development server
npm run build    # TypeScript check + Vite production build
npm run preview  # Preview production build locally
npm run seed     # Seed 20 sample books + 8 categories into Supabase
```

---

## 📄 License

MIT
