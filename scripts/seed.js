/**
 * LibraVerse — Seed Script (uses SERVICE ROLE KEY to bypass RLS)
 * Run: node scripts/seed.js
 */
import { createClient } from '@supabase/supabase-js'
import { readFileSync } from 'fs'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'

const __dirname = dirname(fileURLToPath(import.meta.url))

// Parse .env manually — SERVICE_ROLE_KEY must win over ANON_KEY
const envVars = {}
try {
  const envContent = readFileSync(join(__dirname, '../.env'), 'utf-8')
  for (const line of envContent.split('\n')) {
    const eqIdx = line.indexOf('=')
    if (eqIdx === -1) continue
    const k = line.slice(0, eqIdx).trim()
    const v = line.slice(eqIdx + 1).trim()
    if (k) envVars[k] = v
  }
} catch (e) {
  console.error('Could not read .env:', e.message)
}

const SUPABASE_URL = envVars['VITE_SUPABASE_URL']
const SUPABASE_KEY = envVars['SUPABASE_SERVICE_ROLE_KEY']  // SERVICE ROLE — bypasses RLS

if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.error('❌ Missing VITE_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env')
  process.exit(1)
}

console.log('🔑 Using SERVICE ROLE key (bypasses RLS)')
console.log('🌐 URL:', SUPABASE_URL)

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false }
})

// ─── Categories ───────────────────────────────────────────────────────────────
const categories = [
  { name: 'Fiction',         slug: 'fiction',        color: '#3C5FA0', description: 'Literary fiction and novels' },
  { name: 'Science Fiction', slug: 'sci-fi',         color: '#1B8A6B', description: 'Futuristic and speculative fiction' },
  { name: 'Fantasy',         slug: 'fantasy',        color: '#C9A24B', description: 'Magic, dragons, and adventure' },
  { name: 'Mystery',         slug: 'mystery',        color: '#A6304C', description: 'Whodunit and thrillers' },
  { name: 'Biography',       slug: 'biography',      color: '#1B8A6B', description: 'Real-life stories of remarkable people' },
  { name: 'Self-Help',       slug: 'self-help',      color: '#3C5FA0', description: 'Personal development and growth' },
  { name: 'History',         slug: 'history',        color: '#C9A24B', description: 'Historical events and eras' },
  { name: 'Science',         slug: 'science',        color: '#1B8A6B', description: 'Natural sciences and discoveries' },
  { name: 'Urdu Literature', slug: 'urdu',           color: '#6B2F8C', description: 'Urdu poetry and prose' },
  { name: 'Classics',        slug: 'classics',       color: '#C9A24B', description: 'Timeless literary classics' },
]

// ─── Books ────────────────────────────────────────────────────────────────────
const books = [
  // Fiction
  { title: 'The Great Gatsby', author: 'F. Scott Fitzgerald', isbn: '978-0-7432-7356-5',
    description: 'A story of the fabulously wealthy Jay Gatsby and his love for the beautiful Daisy Buchanan.',
    cover_url: 'https://covers.openlibrary.org/b/isbn/9780743273565-L.jpg', publish_year: 1925,
    total_copies: 5, available_copies: 5, category_slug: 'fiction', source: 'local' },

  { title: '1984', author: 'George Orwell', isbn: '978-0-452-28423-4',
    description: 'A dystopian novel set in a totalitarian society where Big Brother is always watching.',
    cover_url: 'https://covers.openlibrary.org/b/isbn/9780452284234-L.jpg', publish_year: 1949,
    total_copies: 6, available_copies: 6, category_slug: 'fiction', source: 'local' },

  { title: 'To Kill a Mockingbird', author: 'Harper Lee', isbn: '978-0-06-112008-4',
    description: 'Set in the American South, this novel deals with serious issues of race and injustice.',
    cover_url: 'https://covers.openlibrary.org/b/isbn/9780061120084-L.jpg', publish_year: 1960,
    total_copies: 5, available_copies: 5, category_slug: 'fiction', source: 'local' },

  { title: 'Pride and Prejudice', author: 'Jane Austen', isbn: '978-0-14-143951-8',
    description: 'A classic romance novel exploring manners, education and marriage in 19th century England.',
    cover_url: 'https://covers.openlibrary.org/b/isbn/9780141439518-L.jpg', publish_year: 1813,
    total_copies: 4, available_copies: 4, category_slug: 'classics', source: 'local' },

  // Sci-Fi
  { title: 'Dune', author: 'Frank Herbert', isbn: '978-0-441-17271-9',
    description: 'Set in the distant future, the story of Paul Atreides on the desert planet Arrakis.',
    cover_url: 'https://covers.openlibrary.org/b/isbn/9780441172719-L.jpg', publish_year: 1965,
    total_copies: 4, available_copies: 4, category_slug: 'sci-fi', source: 'local' },

  { title: 'The Hitchhiker\'s Guide to the Galaxy', author: 'Douglas Adams', isbn: '978-0-345-39180-3',
    description: 'A comedic sci-fi following Arthur Dent after Earth is demolished.',
    cover_url: 'https://covers.openlibrary.org/b/isbn/9780345391803-L.jpg', publish_year: 1979,
    total_copies: 3, available_copies: 3, category_slug: 'sci-fi', source: 'local' },

  { title: 'Neuromancer', author: 'William Gibson', isbn: '978-0-441-56956-4',
    description: 'A pioneering cyberpunk novel that coined the term "cyberspace".',
    cover_url: 'https://covers.openlibrary.org/b/isbn/9780441569564-L.jpg', publish_year: 1984,
    total_copies: 3, available_copies: 3, category_slug: 'sci-fi', source: 'local' },

  // Fantasy
  { title: 'The Lord of the Rings', author: 'J.R.R. Tolkien', isbn: '978-0-618-34399-7',
    description: 'An epic fantasy following Frodo Baggins on a quest to destroy the One Ring.',
    cover_url: 'https://covers.openlibrary.org/b/isbn/9780618343997-L.jpg', publish_year: 1954,
    total_copies: 6, available_copies: 6, category_slug: 'fantasy', source: 'local' },

  { title: 'Harry Potter and the Philosopher\'s Stone', author: 'J.K. Rowling', isbn: '978-0-7475-3269-9',
    description: 'A young boy discovers he is a wizard and is admitted to Hogwarts.',
    cover_url: 'https://covers.openlibrary.org/b/isbn/9780747532699-L.jpg', publish_year: 1997,
    total_copies: 8, available_copies: 8, category_slug: 'fantasy', source: 'local' },

  { title: 'The Name of the Wind', author: 'Patrick Rothfuss', isbn: '978-0-7564-0407-9',
    description: 'The tale of Kvothe, a legendary wizard and musician.',
    cover_url: 'https://covers.openlibrary.org/b/isbn/9780756404079-L.jpg', publish_year: 2007,
    total_copies: 4, available_copies: 4, category_slug: 'fantasy', source: 'local' },

  // Mystery
  { title: 'Gone Girl', author: 'Gillian Flynn', isbn: '978-0-307-58836-4',
    description: 'On Amy Dunne\'s fifth wedding anniversary, she mysteriously disappears.',
    cover_url: 'https://covers.openlibrary.org/b/isbn/9780307588364-L.jpg', publish_year: 2012,
    total_copies: 4, available_copies: 4, category_slug: 'mystery', source: 'local' },

  { title: 'The Girl with the Dragon Tattoo', author: 'Stieg Larsson', isbn: '978-0-307-45454-1',
    description: 'A journalist and hacker investigate a decades-old disappearance.',
    cover_url: 'https://covers.openlibrary.org/b/isbn/9780307454546-L.jpg', publish_year: 2005,
    total_copies: 3, available_copies: 3, category_slug: 'mystery', source: 'local' },

  { title: 'In Cold Blood', author: 'Truman Capote', isbn: '978-0-679-74558-4',
    description: 'The true account of the murder of the Clutter family in Kansas in 1959.',
    cover_url: 'https://covers.openlibrary.org/b/isbn/9780679745587-L.jpg', publish_year: 1966,
    total_copies: 2, available_copies: 2, category_slug: 'mystery', source: 'local' },

  // Biography
  { title: 'Steve Jobs', author: 'Walter Isaacson', isbn: '978-1-4516-4853-9',
    description: 'The exclusive biography of Steve Jobs based on forty interviews.',
    cover_url: 'https://covers.openlibrary.org/b/isbn/9781451648539-L.jpg', publish_year: 2011,
    total_copies: 3, available_copies: 3, category_slug: 'biography', source: 'local' },

  { title: 'Becoming', author: 'Michelle Obama', isbn: '978-1-5247-6313-8',
    description: 'An inspiring memoir by the former First Lady of the United States.',
    cover_url: 'https://covers.openlibrary.org/b/isbn/9781524763138-L.jpg', publish_year: 2018,
    total_copies: 4, available_copies: 4, category_slug: 'biography', source: 'local' },

  // Self-Help
  { title: 'Atomic Habits', author: 'James Clear', isbn: '978-0-7352-1129-2',
    description: 'An easy and proven way to build good habits and break bad ones.',
    cover_url: 'https://covers.openlibrary.org/b/isbn/9780735211292-L.jpg', publish_year: 2018,
    total_copies: 5, available_copies: 5, category_slug: 'self-help', source: 'local' },

  { title: 'The Power of Now', author: 'Eckhart Tolle', isbn: '978-1-57731-480-6',
    description: 'A guide to spiritual enlightenment and living in the present moment.',
    cover_url: 'https://covers.openlibrary.org/b/isbn/9781577314806-L.jpg', publish_year: 1997,
    total_copies: 3, available_copies: 3, category_slug: 'self-help', source: 'local' },

  // History
  { title: 'Sapiens', author: 'Yuval Noah Harari', isbn: '978-0-06-231609-7',
    description: 'A narrative history of humankind from the Stone Age to the present.',
    cover_url: 'https://covers.openlibrary.org/b/isbn/9780062316097-L.jpg', publish_year: 2011,
    total_copies: 5, available_copies: 5, category_slug: 'history', source: 'local' },

  { title: 'The Guns of August', author: 'Barbara W. Tuchman', isbn: '978-0-345-47609-8',
    description: 'A detailed account of the first month of World War I.',
    cover_url: 'https://covers.openlibrary.org/b/isbn/9780345476098-L.jpg', publish_year: 1962,
    total_copies: 2, available_copies: 2, category_slug: 'history', source: 'local' },

  // Science
  { title: 'A Brief History of Time', author: 'Stephen Hawking', isbn: '978-0-553-38016-3',
    description: 'A landmark volume in science writing by one of the great minds of our time.',
    cover_url: 'https://covers.openlibrary.org/b/isbn/9780553380163-L.jpg', publish_year: 1988,
    total_copies: 4, available_copies: 4, category_slug: 'science', source: 'local' },

  { title: 'The Selfish Gene', author: 'Richard Dawkins', isbn: '978-0-19-857519-1',
    description: 'A book on evolution that popularized the gene-centred view of evolution.',
    cover_url: 'https://covers.openlibrary.org/b/isbn/9780198575191-L.jpg', publish_year: 1976,
    total_copies: 3, available_copies: 3, category_slug: 'science', source: 'local' },

  // Classics
  { title: 'The Adventures of Tom Sawyer', author: 'Mark Twain', isbn: '978-0-14-039083-0',
    description: 'A classic American novel about the mischievous boy Tom Sawyer.',
    cover_url: 'https://covers.openlibrary.org/b/isbn/9780140390830-L.jpg', publish_year: 1876,
    total_copies: 3, available_copies: 3, category_slug: 'classics', source: 'local' },

  { title: 'Moby Dick', author: 'Herman Melville', isbn: '978-0-14-243723-6',
    description: 'The epic tale of Captain Ahab\'s obsessive quest to hunt the white whale.',
    cover_url: 'https://covers.openlibrary.org/b/isbn/9780142437230-L.jpg', publish_year: 1851,
    total_copies: 3, available_copies: 3, category_slug: 'classics', source: 'local' },

  { title: 'Don Quixote', author: 'Miguel de Cervantes', isbn: '978-0-06-093434-8',
    description: 'Often called the first modern novel, about a man who goes mad from reading chivalric romances.',
    cover_url: 'https://covers.openlibrary.org/b/isbn/9780060934347-L.jpg', publish_year: 1605,
    total_copies: 2, available_copies: 2, category_slug: 'classics', source: 'local' },

  // Urdu Literature  
  { title: 'Godan', author: 'Munshi Premchand', isbn: '978-81-7055-590-4',
    description: 'A masterpiece of Hindi/Urdu literature depicting the lives of Indian peasants.',
    cover_url: 'https://covers.openlibrary.org/b/isbn/9788170555904-L.jpg', publish_year: 1936,
    total_copies: 3, available_copies: 3, category_slug: 'urdu', source: 'local' },

  { title: 'Umrao Jaan Ada', author: 'Mirza Hadi Ruswa', isbn: '978-0-19-547459-4',
    description: 'A classic Urdu novel about the life of a courtesan in 19th century Lucknow.',
    cover_url: 'https://covers.openlibrary.org/b/isbn/9780195474596-L.jpg', publish_year: 1899,
    total_copies: 3, available_copies: 3, category_slug: 'urdu', source: 'local' },
]

async function seed() {
  console.log('🌱 Starting LibraVerse seed...\n')

  // ── Step 1: Categories ──
  console.log('📁 Seeding categories...')
  const { data: insertedCats, error: catError } = await supabase
    .from('categories')
    .upsert(categories, { onConflict: 'slug' })
    .select()

  if (catError) {
    console.error('❌ Category insert error:', catError.message, catError.details || '')
    process.exit(1)
  }
  console.log(`✅ ${insertedCats.length} categories seeded`)

  const catMap = {}
  for (const c of insertedCats) catMap[c.slug] = c.id

  // ── Step 2: Books ──
  console.log('\n📚 Seeding books...')
  const booksToInsert = books.map(({ category_slug, ...book }) => ({
    ...book,
    category_id: catMap[category_slug] || null,
  }))

  let inserted = 0, skipped = 0, failed = 0

  // Insert one by one so we can log each failure clearly
  for (const book of booksToInsert) {
    const { error } = await supabase
      .from('books')
      .upsert(book, { onConflict: 'isbn' })

    if (error) {
      if (error.code === '23505') {
        process.stdout.write('·') // duplicate — skip silently
        skipped++
      } else {
        console.error(`\n❌ Failed: "${book.title}" — ${error.message} (code: ${error.code})`)
        failed++
      }
    } else {
      process.stdout.write('✓')
      inserted++
    }
  }
  console.log('\n')

  // ── Step 3: Verify actual DB count ──
  const { count, error: countErr } = await supabase
    .from('books')
    .select('*', { count: 'exact', head: true })

  if (countErr) {
    console.error('❌ Count query failed:', countErr.message)
  } else {
    console.log(`📊 Actual row count in books table: ${count}`)
  }

  console.log(`\n📋 Summary:`)
  console.log(`   ✅ Inserted/updated : ${inserted}`)
  console.log(`   ⏭  Skipped (dupes) : ${skipped}`)
  console.log(`   ❌ Failed           : ${failed}`)

  if (failed > 0) {
    console.log('\n⚠️  Some books failed. Check error messages above.')
  } else {
    console.log('\n🎉 Seed complete! Catalog should now show books.')
    console.log('\nNext:')
    console.log('  1. Run: npm run dev')
    console.log('  2. Go to /catalog — books should be visible')
    console.log('  3. Set admin role: UPDATE public.profiles SET role = \'admin\' WHERE email = \'your@email.com\'')
  }
}

seed().catch(err => {
  console.error('💥 Unexpected error:', err)
  process.exit(1)
})
