import React, { Suspense, useRef, lazy } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Float, Stars, Edges } from '@react-three/drei'
import { motion, useInView } from 'framer-motion'
import { Link } from 'react-router-dom'
import {
  Library, Search, Zap, Download, BarChart2,
  ArrowRight, BookOpen, Star, Users, Globe,
} from 'lucide-react'
import * as THREE from 'three'
import { fadeInUp, staggerContainer, staggerItem } from '@/animations/variants'

// ─── 3D Scene ────────────────────────────────────────────────────────────────
const bookMaterials = [
  { color: "#C9A24B", metalness: 0.6, roughness: 0.3, emissive: "#C9A24B", emissiveIntensity: 0.15 }, // gilt gold
  { color: "#1B8A6B", metalness: 0.3, roughness: 0.4, emissive: "#1B8A6B", emissiveIntensity: 0.1 },  // emerald
  { color: "#A6304C", metalness: 0.3, roughness: 0.4, emissive: "#A6304C", emissiveIntensity: 0.1 },  // garnet
  { color: "#3C5FA0", metalness: 0.3, roughness: 0.4, emissive: "#3C5FA0", emissiveIntensity: 0.1 },  // sapphire
]

function FloatingBook({ position, index, scale = 1 }: { position: [number, number, number]; index: number; scale?: number }) {
  const mesh = useRef<THREE.Mesh>(null!)
  useFrame((state) => {
    mesh.current.rotation.y = state.clock.elapsedTime * 0.3
    mesh.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.5) * 0.1
  })
  const mat = bookMaterials[index % 4]
  return (
    <Float speed={2} rotationIntensity={0.4} floatIntensity={1.2}>
      <mesh ref={mesh} position={position} scale={scale}>
        <boxGeometry args={[0.6, 0.85, 0.12]} />
        <meshStandardMaterial
          color={mat.color}
          metalness={mat.metalness}
          roughness={mat.roughness}
          emissive={mat.emissive}
          emissiveIntensity={mat.emissiveIntensity}
        />
        <Edges color="#E0C27A" lineWidth={1.5} />
      </mesh>
    </Float>
  )
}

function BookStack() {
  return (
    <group>
      <FloatingBook position={[-1.8,  0.4,  0.0]} index={0} scale={1.1} />
      <FloatingBook position={[ 0.0,  0.8, -0.5]} index={1} scale={1.3} />
      <FloatingBook position={[ 1.8,  0.2,  0.3]} index={2} scale={0.95} />
      <FloatingBook position={[-0.9, -0.8,  0.8]} index={3} scale={0.85} />
      <FloatingBook position={[ 0.9, -0.6, -0.3]} index={0} scale={1.0} />
    </group>
  )
}

function Scene() {
  return (
    <>
      <ambientLight intensity={0.6} color="#FFF4E0" />
      <directionalLight position={[5, 8, 5]} intensity={1.8} color="#FFE9B8" />
      <pointLight position={[-4, 2, 3]} intensity={1.2} color="#C9A24B" />
      <pointLight position={[4, -2, -3]} intensity={0.8} color="#3C5FA0" />
      <Stars radius={80} depth={50} count={3000} factor={3} fade speed={0.8} />
      <BookStack />
    </>
  )
}

// Fallback for small screens / WebGL not supported
const HeroFallback = () => (
  <div className="relative w-full h-full flex items-center justify-center">
    <motion.div
      animate={{ rotate: 360 }}
      transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
      className="absolute w-64 h-64 rounded-full border"
      style={{ borderColor: 'rgba(201,162,75,0.15)' }}
    />
    <motion.div
      animate={{ rotate: -360 }}
      transition={{ duration: 15, repeat: Infinity, ease: 'linear' }}
      className="absolute w-48 h-48 rounded-full border"
      style={{ borderColor: 'rgba(27,138,107,0.15)' }}
    />
    <div className="w-24 h-24 rounded-2xl flex items-center justify-center"
      style={{ background: 'linear-gradient(135deg,#A8832C,#C9A24B)', boxShadow: '0 0 28px rgba(201,162,75,0.4)' }}>
      <Library size={48} style={{ color: '#0B0D14' }} />
    </div>
  </div>
)

// ─── Scroll-reveal stat ───────────────────────────────────────────────────────
const StatItem: React.FC<{ value: string; label: string }> = ({ value, label }) => {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true })
  return (
    <motion.div ref={ref} initial={{ opacity: 0, y: 20 }} animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.5 }} className="text-center">
      <p className="font-display text-3xl md:text-4xl font-bold gradient-text mb-1">{value}</p>
      <p className="text-sm" style={{ color: 'var(--text-muted)' }}>{label}</p>
    </motion.div>
  )
}

// ─── Feature card ────────────────────────────────────────────────────────────
const FeatureCard: React.FC<{ icon: React.ReactNode; title: string; desc: string; gradient: string }> = ({ icon, title, desc, gradient }) => {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true, margin: '-80px' })
  return (
    <motion.div ref={ref} initial={{ opacity: 0, y: 40 }} animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.5 }}
      className="glass-card p-6 hover:shadow-card-hover hover:-translate-y-1 transition-all duration-300">
      <div className="w-12 h-12 rounded-2xl flex items-center justify-center mb-4 shadow-glow-sm"
        style={{ background: `linear-gradient(135deg, ${gradient.split(' ')[0].replace('from-','').replace('#','')}, ${gradient.split(' ')[1].replace('to-','').replace('#','')})` }}>
        {icon}
      </div>
      <h3 className="font-display text-lg font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>{title}</h3>
      <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>{desc}</p>
    </motion.div>
  )
}

// ─── How it works step ───────────────────────────────────────────────────────
const StepItem: React.FC<{ num: number; title: string; desc: string; last?: boolean }> = ({ num, title, desc, last }) => {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true, margin: '-60px' })
  return (
    <motion.div ref={ref} initial={{ opacity: 0, x: -30 }} animate={inView ? { opacity: 1, x: 0 } : {}}
      transition={{ duration: 0.5 }} className="relative flex gap-4">
      <div className="flex flex-col items-center">
        <div className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-black shadow-glow-sm flex-shrink-0"
        style={{ background: 'linear-gradient(135deg,#A8832C,#C9A24B)', color: '#0B0D14' }}>
          {num}
        </div>
        {!last && <div className="w-px flex-1 mt-2" style={{ background: 'linear-gradient(180deg,rgba(201,162,75,0.4),transparent)' }} />}
      </div>
      <div className="pb-8">
        <h4 className="font-bold mb-1" style={{ color: 'var(--text-primary)' }}>{title}</h4>
        <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>{desc}</p>
      </div>
    </motion.div>
  )
}

// ─── Testimonial ─────────────────────────────────────────────────────────────
const TestimonialCard: React.FC<{ quote: string; name: string; role: string; avatar: string }> = ({ quote, name, role, avatar }) => (
  <motion.div variants={staggerItem}
    className="glass-card p-6 transition-all duration-300">
    <div className="flex items-center gap-1 mb-3">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star key={i} size={13} className="text-amber-400 fill-amber-400" />
      ))}
    </div>
    <p className="text-sm leading-relaxed mb-4" style={{ color: 'var(--text-secondary)' }}>"{quote}"</p>
    <div className="flex items-center gap-3">
      <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-gilt-500/70 to-emerald-600/70 flex items-center justify-center text-ink-950 font-bold text-sm">
        {avatar}
      </div>
      <div>
        <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{name}</p>
        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{role}</p>
      </div>
    </div>
  </motion.div>
)

// ─── Main Landing Page ───────────────────────────────────────────────────────
export const Landing: React.FC = () => {
  const isSmallScreen = typeof window !== 'undefined' && window.innerWidth < 768

  return (
    <div className="min-h-screen overflow-x-hidden" style={{ background: 'var(--ink-950)', color: 'var(--text-primary)' }}>
      {/* Navbar */}
      <header className="fixed top-0 left-0 right-0 z-50 px-6 py-4 flex items-center justify-between backdrop-blur-xl"
        style={{ background: 'rgba(20,23,31,0.85)', borderBottom: '1px solid rgba(201,162,75,0.10)' }}>
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}
          className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center"
            style={{ background: 'linear-gradient(135deg,#A8832C,#C9A24B)', boxShadow: '0 0 12px rgba(201,162,75,0.3)' }}>
            <Library size={17} style={{ color: '#0B0D14' }} />
          </div>
          <span className="font-display text-xl font-bold gradient-text">LibraVerse</span>
        </motion.div>
        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="flex items-center gap-3">
          <Link to="/auth"><motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }} className="btn-secondary py-2 text-sm">Sign In</motion.button></Link>
          <Link to="/auth"><motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }} className="btn-primary py-2 text-sm">Get Started</motion.button></Link>
        </motion.div>
      </header>

      {/* Hero */}
      <section className="relative min-h-screen flex items-center pt-20">
        <div className="orb w-[600px] h-[600px] -top-40 -left-40" style={{ background: '#C9A24B' }} />
        <div className="orb w-[500px] h-[500px] -bottom-20 -right-20" style={{ background: '#1B8A6B' }} />

        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center w-full">
          {/* Text */}
          <motion.div variants={staggerContainer} initial="initial" animate="animate" className="space-y-6">
            <motion.div variants={staggerItem}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold"
              style={{ background: 'rgba(201,162,75,0.10)', border: '1px solid rgba(201,162,75,0.22)', color: '#E0C27A' }}>
              <Zap size={14} style={{ color: '#C9A24B' }} /> Instant Issuing · No Approvals Needed
            </motion.div>

            <motion.h1 variants={staggerItem} className="font-display leading-tight"
              style={{ fontSize: 'clamp(2.8rem, 6vw, 4rem)', fontWeight: 700, letterSpacing: '-0.03em' }}>
              The Library That Moves at{' '}
              <span className="gradient-text">Your Speed</span>
            </motion.h1>

            <motion.p variants={staggerItem} className="text-lg leading-relaxed max-w-lg"
              style={{ color: 'var(--text-secondary)' }}>
              LibraVerse is a premium library management platform — instant book issuing, global search across millions of titles, free legal downloads, and beautiful analytics.
            </motion.p>

            <motion.div variants={staggerItem} className="flex items-center gap-4">
              <Link to="/auth"><motion.button whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.97 }} className="btn-primary py-3.5 px-8 text-base flex items-center gap-2">Get Started Free <ArrowRight size={18} /></motion.button></Link>
              <Link to="/auth"><motion.button whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.97 }} className="btn-secondary py-3.5 px-8 text-base">View Demo</motion.button></Link>
            </motion.div>

            <motion.div variants={staggerItem} className="flex items-center gap-6 text-sm" style={{ color: 'var(--text-muted)' }}>
              <span className="flex items-center gap-1.5"><BookOpen size={14} style={{ color: '#C9A24B' }} /> 20+ Sample Books</span>
              <span className="flex items-center gap-1.5"><Globe size={14} style={{ color: '#1B8A6B' }} /> Open Library Search</span>
              <span className="flex items-center gap-1.5"><Download size={14} style={{ color: '#1B8A6B' }} /> Free Downloads</span>
            </motion.div>
          </motion.div>

          {/* 3D Canvas */}
          <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.8, delay: 0.3 }}
            className="h-[420px] lg:h-[520px] w-full rounded-3xl overflow-hidden relative"
            style={{ border: '1px solid rgba(201,162,75,0.10)' }}>
            {!isSmallScreen ? (
              <Suspense fallback={<HeroFallback />}>
                <Canvas camera={{ position: [0, 0, 5], fov: 60 }} dpr={[1, 2]}>
                  <Scene />
                </Canvas>
              </Suspense>
            ) : <HeroFallback />}
          </motion.div>
        </div>
      </section>

      {/* Stats strip */}
      <section className="py-14" style={{ borderTop: '1px solid rgba(201,162,75,0.10)', borderBottom: '1px solid rgba(201,162,75,0.10)' }}>
        <div className="max-w-4xl mx-auto px-6 grid grid-cols-2 md:grid-cols-4 gap-8">
          <StatItem value="20M+" label="Books in global search" />
          <StatItem value="Instant" label="Book issuing — no wait" />
          <StatItem value="Free" label="Legal public-domain downloads" />
          <StatItem value="Live" label="Real-time admin dashboard" />
        </div>
      </section>

      {/* Features */}
      <section className="py-24 max-w-7xl mx-auto px-6">
        <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }} transition={{ duration: 0.5 }} className="text-center mb-14">
          <h2 className="font-display text-4xl font-bold mb-4" style={{ letterSpacing: '-0.02em' }}>Everything a Modern Library Needs</h2>
          <p className="max-w-xl mx-auto" style={{ color: 'var(--text-secondary)' }}>From catalog management to global book discovery — all in one premium platform.</p>
        </motion.div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <FeatureCard icon={<Search size={22} className="text-white" />} title="Global Search" gradient="#3C5FA0 #162752" desc="Search millions of real-world books via Open Library. Discover anything, instantly." />
          <FeatureCard icon={<Zap size={22} className="text-white" />} title="Instant Issuing" gradient="#C9A24B #A8832C" desc="Click Borrow, book is yours. No approval queue. Instant availability check and auto due-date." />
          <FeatureCard icon={<Download size={22} className="text-white" />} title="Free Downloads" gradient="#1B8A6B #0f4a31" desc="Public-domain books download directly from Project Gutenberg. 100% legal, 100% free." />
          <FeatureCard icon={<BarChart2 size={22} className="text-white" />} title="Live Analytics" gradient="#6B2F8C #3f175e" desc="Real-time borrowing trends, genre popularity, member stats — all live via Supabase Realtime." />
        </div>
      </section>

      {/* How it works */}
      <section className="py-24" style={{ background: 'rgba(28,32,41,0.5)' }}>
        <div className="max-w-3xl mx-auto px-6">
          <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }} transition={{ duration: 0.5 }} className="text-center mb-14">
            <h2 className="font-display text-4xl font-bold mb-4" style={{ letterSpacing: '-0.02em' }}>How It Works</h2>
            <p style={{ color: 'var(--text-muted)' }}>Three steps to your next book</p>
          </motion.div>
          <div className="space-y-0">
            <StepItem num={1} title="Browse or Discover" desc="Search your local library catalog or explore millions of real-world books with the Global Discover tab. Filter by genre, rating, or availability." />
            <StepItem num={2} title="Borrow Instantly" desc="Hit 'Borrow Now' — the book is immediately issued to you with a 14-day due date. No waiting, no approval. Free public-domain books download directly." />
            <StepItem num={3} title="Track & Return" last desc="Your dashboard shows all active borrows with days remaining, overdue alerts, and fine summaries. Return in one click." />
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-24 max-w-7xl mx-auto px-6">
        <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }} transition={{ duration: 0.5 }} className="text-center mb-14">
          <h2 className="font-display text-4xl font-bold mb-4" style={{ letterSpacing: '-0.02em' }}>Loved by Readers</h2>
        </motion.div>
        <motion.div variants={staggerContainer} initial="initial" whileInView="animate"
          viewport={{ once: true }} className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { avatar:'A', name:'Aisha Malik', role:'University Student', quote:'The instant issuing is a game-changer. I borrow a book and it\'s mine immediately — no waiting for a librarian to approve.' },
            { avatar:'R', name:'Rahul Sharma', role:'Avid Reader', quote:'The Discover page found me books I never knew existed. The free Gutenberg downloads saved me hours of searching.' },
            { avatar:'S', name:'Sara Ahmed', role:'Head Librarian', quote:'The admin dashboard is stunning. I can see every issued book live, extend due dates with one click, and manage fines effortlessly.' },
          ].map(t => (
            <motion.div key={t.name} variants={staggerItem} className="glass-card p-6 transition-all duration-300">
              <div className="flex items-center gap-1 mb-3">
                {Array.from({length:5}).map((_,i)=><Star key={i} size={12} style={{color:'#C9A24B',fill:'#C9A24B'}}/>)}
              </div>
              <p className="text-sm leading-relaxed mb-4" style={{color:'var(--text-secondary)'}}>"{t.quote}"</p>
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center text-sm font-bold font-display"
                  style={{background:'linear-gradient(135deg,rgba(201,162,75,0.25),rgba(27,138,107,0.25))',color:'#C9A24B'}}>
                  {t.avatar}
                </div>
                <div>
                  <p className="text-sm font-semibold" style={{color:'var(--text-primary)'}}>{t.name}</p>
                  <p className="text-xs" style={{color:'var(--text-muted)'}}>{t.role}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </motion.div>
      </section>

      {/* CTA */}
      <section className="py-24 text-center relative overflow-hidden">
        <div className="orb w-96 h-96 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" style={{background:'#C9A24B'}} />
        <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }} transition={{ duration: 0.5 }} className="relative z-10 max-w-2xl mx-auto px-6">
          <h2 className="font-display text-4xl md:text-5xl font-bold mb-4" style={{letterSpacing:'-0.02em'}}>
            Ready to Transform Your Library?
          </h2>
          <p className="mb-8 text-lg" style={{color:'var(--text-secondary)'}}>Join LibraVerse today. Set up in minutes, demo data included.</p>
          <Link to="/auth">
            <motion.button whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.97 }}
              className="btn-primary py-4 px-10 text-lg flex items-center gap-2 mx-auto">
              Get Started Free <ArrowRight size={20} />
            </motion.button>
          </Link>
        </motion.div>
      </section>

      {/* Footer */}
      <footer className="py-10 px-6" style={{borderTop:'1px solid rgba(201,162,75,0.10)'}}>
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl flex items-center justify-center"
              style={{background:'linear-gradient(135deg,#A8832C,#C9A24B)'}}>
              <Library size={15} style={{color:'#0B0D14'}}/>
            </div>
            <span className="font-display font-bold gradient-text">LibraVerse</span>
          </div>
          <p className="text-sm" style={{color:'var(--text-muted)'}}>© {new Date().getFullYear()} LibraVerse. Built with ❤️ for modern libraries.</p>
          <div className="flex items-center gap-6 text-sm" style={{color:'var(--text-muted)'}}>
            <Link to="/auth" className="transition-colors" style={{color:'var(--text-muted)'}}
              onMouseEnter={e=>(e.currentTarget.style.color='#C9A24B')} onMouseLeave={e=>(e.currentTarget.style.color='var(--text-muted)')}>Sign In</Link>
            <Link to="/auth" className="transition-colors" style={{color:'var(--text-muted)'}}
              onMouseEnter={e=>(e.currentTarget.style.color='#C9A24B')} onMouseLeave={e=>(e.currentTarget.style.color='var(--text-muted)')}>Get Started</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
