import React, { Suspense, useRef } from 'react'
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

// ─── Open Stacks accent palette for 3D shapes ─────────────────────────────
const shapeMaterials = [
  { color: '#FF5A5F', emissive: '#FF5A5F', emissiveIntensity: 0.08, metalness: 0.1, roughness: 0.5 }, // coral
  { color: '#00B8A9', emissive: '#00B8A9', emissiveIntensity: 0.08, metalness: 0.1, roughness: 0.5 }, // teal
  { color: '#FFB800', emissive: '#FFB800', emissiveIntensity: 0.08, metalness: 0.1, roughness: 0.5 }, // marigold
  { color: '#2E5EFF', emissive: '#2E5EFF', emissiveIntensity: 0.08, metalness: 0.1, roughness: 0.5 }, // cobalt
  { color: '#3DAA5C', emissive: '#3DAA5C', emissiveIntensity: 0.08, metalness: 0.1, roughness: 0.5 }, // grass
]

function FloatingBook({
  position, index, scale = 1,
}: {
  position: [number, number, number]
  index: number
  scale?: number
}) {
  const mesh = useRef<THREE.Mesh>(null!)
  useFrame((state) => {
    mesh.current.rotation.y = state.clock.elapsedTime * 0.3
    mesh.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.5) * 0.1
  })
  const mat = shapeMaterials[index % 5]
  return (
    <Float speed={2} rotationIntensity={0.4} floatIntensity={1.2}>
      <mesh ref={mesh} position={position} scale={scale} castShadow>
        <boxGeometry args={[0.6, 0.85, 0.12]} />
        <meshStandardMaterial
          color={mat.color}
          emissive={mat.emissive}
          emissiveIntensity={mat.emissiveIntensity}
          metalness={mat.metalness}
          roughness={mat.roughness}
        />
        <Edges color="#00000018" lineWidth={1} />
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
      <FloatingBook position={[ 0.9, -0.6, -0.3]} index={4} scale={1.0} />
    </group>
  )
}

function Scene() {
  return (
    <>
      {/* Soft daylight lighting — sells the light/airy look */}
      <ambientLight intensity={1.2} color="#FFFFFF" />
      <directionalLight position={[5, 8, 5]} intensity={1.4} color="#FFFFFF" castShadow />
      <pointLight position={[-4, 3, 4]} intensity={0.6} color="#FFB800" />
      <pointLight position={[4, -2, -2]} intensity={0.4} color="#2E5EFF" />
      <BookStack />
    </>
  )
}

const HeroFallback = () => (
  <div className="relative w-full h-full flex items-center justify-center"
    style={{ background: 'var(--paper-50)' }}>
    <motion.div
      animate={{ rotate: 360 }}
      transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
      className="absolute w-64 h-64 rounded-full border"
      style={{ borderColor: 'rgba(74,37,69,0.12)' }}
    />
    <motion.div
      animate={{ rotate: -360 }}
      transition={{ duration: 15, repeat: Infinity, ease: 'linear' }}
      className="absolute w-48 h-48 rounded-full border"
      style={{ borderColor: 'rgba(0,184,169,0.12)' }}
    />
    <div className="w-24 h-24 rounded-2xl flex items-center justify-center"
      style={{ background: '#4A2545', boxShadow: '0 0 28px rgba(74,37,69,0.25)' }}>
      <Library size={48} style={{ color: '#FFFFFF' }} />
    </div>
  </div>
)

const StatItem: React.FC<{ value: string; label: string }> = ({ value, label }) => {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true })
  return (
    <motion.div ref={ref} initial={{ opacity: 0, y: 20 }} animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.5 }} className="text-center">
      <p className="font-display text-3xl md:text-4xl font-bold gradient-text mb-1">{value}</p>
      <p className="text-sm" style={{ color: 'var(--ink-muted)' }}>{label}</p>
    </motion.div>
  )
}

const FeatureCard: React.FC<{
  icon: React.ReactNode; title: string; desc: string; accent: string
}> = ({ icon, title, desc, accent }) => {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true, margin: '-80px' })
  return (
    <motion.div ref={ref} initial={{ opacity: 0, y: 40 }} animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.5 }}
      className="glass-card p-6 hover:-translate-y-1 transition-all duration-300">
      <div className="w-12 h-12 rounded-2xl flex items-center justify-center mb-4"
        style={{ background: accent, boxShadow: `0 4px 12px ${accent}55` }}>
        {icon}
      </div>
      <h3 className="font-display text-lg font-semibold mb-2" style={{ color: 'var(--ink-text)' }}>{title}</h3>
      <p className="text-sm leading-relaxed" style={{ color: 'var(--ink-muted)' }}>{desc}</p>
    </motion.div>
  )
}

const StepItem: React.FC<{ num: number; title: string; desc: string; last?: boolean }> = ({ num, title, desc, last }) => {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true, margin: '-60px' })
  return (
    <motion.div ref={ref} initial={{ opacity: 0, x: -30 }} animate={inView ? { opacity: 1, x: 0 } : {}}
      transition={{ duration: 0.5 }} className="relative flex gap-4">
      <div className="flex flex-col items-center">
        <div className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-black flex-shrink-0 text-white"
          style={{ background: '#4A2545', boxShadow: '0 2px 8px rgba(74,37,69,0.25)' }}>
          {num}
        </div>
        {!last && <div className="w-px flex-1 mt-2" style={{ background: 'linear-gradient(180deg,rgba(74,37,69,0.25),transparent)' }} />}
      </div>
      <div className="pb-8">
        <h4 className="font-bold mb-1" style={{ color: 'var(--ink-text)' }}>{title}</h4>
        <p className="text-sm leading-relaxed" style={{ color: 'var(--ink-muted)' }}>{desc}</p>
      </div>
    </motion.div>
  )
}

export const Landing: React.FC = () => {
  const isSmallScreen = typeof window !== 'undefined' && window.innerWidth < 768

  return (
    <div className="min-h-screen overflow-x-hidden" style={{ background: 'var(--paper-50)', color: 'var(--ink-text)' }}>
      {/* Navbar */}
      <header className="fixed top-0 left-0 right-0 z-50 px-6 py-4 flex items-center justify-between backdrop-blur-xl"
        style={{ background: 'rgba(255,255,255,0.90)', borderBottom: '1px solid rgba(74,37,69,0.08)', boxShadow: '0 1px 0 rgba(0,0,0,0.04)' }}>
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}
          className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center"
            style={{ background: '#4A2545', boxShadow: '0 2px 8px rgba(74,37,69,0.22)' }}>
            <Library size={17} style={{ color: '#FFFFFF' }} />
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
        <div className="orb w-[500px] h-[500px] -top-40 -left-40" style={{ background: '#4A2545' }} />
        <div className="orb w-[400px] h-[400px] -bottom-20 -right-20" style={{ background: '#00B8A9' }} />

        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center w-full">
          {/* Text */}
          <motion.div variants={staggerContainer} initial="initial" animate="animate" className="space-y-6">
            <motion.div variants={staggerItem}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold"
              style={{ background: 'rgba(74,37,69,0.08)', border: '1px solid rgba(74,37,69,0.15)', color: '#4A2545' }}>
              <Zap size={14} style={{ color: '#4A2545' }} /> Instant Issuing · No Approvals Needed
            </motion.div>

            <motion.h1 variants={staggerItem} className="font-display leading-tight"
              style={{ fontSize: 'clamp(2.8rem, 6vw, 4rem)', fontWeight: 700, letterSpacing: '-0.03em', color: 'var(--ink-text)' }}>
              The Library That Moves at{' '}
              <span className="gradient-text">Your Speed</span>
            </motion.h1>

            <motion.p variants={staggerItem} className="text-lg leading-relaxed max-w-lg"
              style={{ color: 'var(--ink-muted)' }}>
              LibraVerse is a premium library management platform — instant book issuing, global search across millions of titles, free legal downloads, and beautiful analytics.
            </motion.p>

            <motion.div variants={staggerItem} className="flex items-center gap-4">
              <Link to="/auth"><motion.button whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.97 }} className="btn-primary py-3.5 px-8 text-base flex items-center gap-2">Get Started Free <ArrowRight size={18} /></motion.button></Link>
              <Link to="/auth"><motion.button whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.97 }} className="btn-secondary py-3.5 px-8 text-base">View Demo</motion.button></Link>
            </motion.div>

            <motion.div variants={staggerItem} className="flex items-center gap-6 text-sm" style={{ color: 'var(--ink-muted)' }}>
              <span className="flex items-center gap-1.5"><BookOpen size={14} style={{ color: '#4A2545' }} /> 20+ Sample Books</span>
              <span className="flex items-center gap-1.5"><Globe size={14} style={{ color: '#00B8A9' }} /> Open Library Search</span>
              <span className="flex items-center gap-1.5"><Download size={14} style={{ color: '#3DAA5C' }} /> Free Downloads</span>
            </motion.div>
          </motion.div>

          {/* 3D Canvas — light background */}
          <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.8, delay: 0.3 }}
            className="h-[420px] lg:h-[520px] w-full rounded-3xl overflow-hidden relative"
            style={{ border: '1px solid rgba(74,37,69,0.10)', background: 'linear-gradient(135deg, #FAF7F2 0%, #FFFFFF 100%)' }}>
            {!isSmallScreen ? (
              <Suspense fallback={<HeroFallback />}>
                <Canvas camera={{ position: [0, 0, 5], fov: 60 }} dpr={[1, 2]}
                  gl={{ alpha: true }}
                  style={{ background: 'transparent' }}>
                  <Scene />
                </Canvas>
              </Suspense>
            ) : <HeroFallback />}
          </motion.div>
        </div>
      </section>

      {/* Stats strip */}
      <section className="py-14" style={{ background: 'var(--paper-100)', borderTop: '1px solid rgba(74,37,69,0.08)', borderBottom: '1px solid rgba(74,37,69,0.08)' }}>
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
          <h2 className="font-display text-4xl font-bold mb-4" style={{ letterSpacing: '-0.02em', color: 'var(--ink-text)' }}>Everything a Modern Library Needs</h2>
          <p className="max-w-xl mx-auto" style={{ color: 'var(--ink-muted)' }}>From catalog management to global book discovery — all in one premium platform.</p>
        </motion.div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <FeatureCard icon={<Search size={22} className="text-white" />} accent="#2E5EFF" title="Global Search" desc="Search millions of real-world books via Open Library. Discover anything, instantly." />
          <FeatureCard icon={<Zap size={22} className="text-white" />} accent="#4A2545" title="Instant Issuing" desc="Click Borrow, book is yours. No approval queue. Instant availability check and auto due-date." />
          <FeatureCard icon={<Download size={22} className="text-white" />} accent="#3DAA5C" title="Free Downloads" desc="Public-domain books download directly from Project Gutenberg. 100% legal, 100% free." />
          <FeatureCard icon={<BarChart2 size={22} className="text-white" />} accent="#00B8A9" title="Live Analytics" desc="Real-time borrowing trends, genre popularity, member stats — all live via Supabase Realtime." />
        </div>
      </section>

      {/* How it works */}
      <section className="py-24" style={{ background: 'var(--paper-100)' }}>
        <div className="max-w-3xl mx-auto px-6">
          <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }} transition={{ duration: 0.5 }} className="text-center mb-14">
            <h2 className="font-display text-4xl font-bold mb-4" style={{ letterSpacing: '-0.02em', color: 'var(--ink-text)' }}>How It Works</h2>
            <p style={{ color: 'var(--ink-muted)' }}>Three steps to your next book</p>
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
          <h2 className="font-display text-4xl font-bold mb-4" style={{ letterSpacing: '-0.02em', color: 'var(--ink-text)' }}>Loved by Readers</h2>
        </motion.div>
        <motion.div variants={staggerContainer} initial="initial" whileInView="animate"
          viewport={{ once: true }} className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { avatar:'A', name:'Aisha Malik', role:'University Student', quote:'The instant issuing is a game-changer. I borrow a book and it\'s mine immediately — no waiting for a librarian to approve.', accent: '#FF5A5F' },
            { avatar:'R', name:'Rahul Sharma', role:'Avid Reader', quote:'The Discover page found me books I never knew existed. The free Gutenberg downloads saved me hours of searching.', accent: '#00B8A9' },
            { avatar:'S', name:'Sara Ahmed', role:'Head Librarian', quote:'The admin dashboard is stunning. I can see every issued book live, extend due dates with one click, and manage fines effortlessly.', accent: '#4A2545' },
          ].map(t => (
            <motion.div key={t.name} variants={staggerItem} className="glass-card p-6 transition-all duration-300">
              <div className="flex items-center gap-1 mb-3">
                {Array.from({length:5}).map((_,i)=><Star key={i} size={12} style={{color:'#FFB800',fill:'#FFB800'}}/>)}
              </div>
              <p className="text-sm leading-relaxed mb-4" style={{color:'var(--ink-muted)'}}>"{t.quote}"</p>
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center text-sm font-bold font-display text-white"
                  style={{background: t.accent}}>
                  {t.avatar}
                </div>
                <div>
                  <p className="text-sm font-semibold" style={{color:'var(--ink-text)'}}>{t.name}</p>
                  <p className="text-xs" style={{color:'var(--ink-muted)'}}>{t.role}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </motion.div>
      </section>

      {/* CTA */}
      <section className="py-24 text-center relative overflow-hidden" style={{ background: 'var(--paper-100)' }}>
        <div className="orb w-96 h-96 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" style={{background:'#4A2545'}} />
        <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }} transition={{ duration: 0.5 }} className="relative z-10 max-w-2xl mx-auto px-6">
          <h2 className="font-display text-4xl md:text-5xl font-bold mb-4" style={{letterSpacing:'-0.02em', color:'var(--ink-text)'}}>
            Ready to Transform Your Library?
          </h2>
          <p className="mb-8 text-lg" style={{color:'var(--ink-muted)'}}>Join LibraVerse today. Set up in minutes, demo data included.</p>
          <Link to="/auth">
            <motion.button whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.97 }}
              className="btn-primary py-4 px-10 text-lg flex items-center gap-2 mx-auto">
              Get Started Free <ArrowRight size={20} />
            </motion.button>
          </Link>
        </motion.div>
      </section>

      {/* Footer */}
      <footer className="py-10 px-6" style={{borderTop:'1px solid rgba(74,37,69,0.08)', background:'var(--paper-50)'}}>
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl flex items-center justify-center"
              style={{background:'#4A2545'}}>
              <Library size={15} style={{color:'#FFFFFF'}}/>
            </div>
            <span className="font-display font-bold gradient-text">LibraVerse</span>
          </div>
          <p className="text-sm" style={{color:'var(--ink-muted)'}}>© {new Date().getFullYear()} LibraVerse. Built with ❤️ for modern libraries.</p>
          <div className="flex items-center gap-6 text-sm" style={{color:'var(--ink-muted)'}}>
            <Link to="/auth" className="transition-colors hover:text-plum-600" style={{color:'var(--ink-muted)'}}>Sign In</Link>
            <Link to="/auth" className="transition-colors hover:text-plum-600" style={{color:'var(--ink-muted)'}}>Get Started</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
