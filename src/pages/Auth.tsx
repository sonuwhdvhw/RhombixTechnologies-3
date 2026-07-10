import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Library, Mail, Lock, User, ArrowRight, BookOpen } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import toast from 'react-hot-toast'
import { fadeInUp, staggerContainer, staggerItem } from '@/animations/variants'

const signInSchema = z.object({
  email: z.string().email('Invalid email'),
  password: z.string().min(6, 'Min 6 characters'),
})
const signUpSchema = signInSchema.extend({ fullName: z.string().min(2, 'Min 2 characters') })
type SignUpForm = z.infer<typeof signUpSchema>

export const Auth: React.FC = () => {
  const [mode, setMode] = useState<'signin'|'signup'>('signin')
  const [loading, setLoading] = useState(false)
  const { signIn, signUp } = useAuth()
  const navigate = useNavigate()

  const { register, handleSubmit, formState: { errors } } = useForm<SignUpForm>({
    resolver: zodResolver(mode === 'signin' ? signInSchema : signUpSchema),
  })

  const onSubmit = async (data: SignUpForm) => {
    setLoading(true)
    try {
      if (mode === 'signin') {
        await signIn(data.email, data.password)
        toast.success('Welcome back to LibraVerse')
        navigate('/dashboard')
      } else {
        await signUp(data.email, data.password, data.fullName)
        toast.success('Account created! Check your email.')
        setMode('signin')
      }
    } catch (err: any) { toast.error(err.message || 'Authentication failed') }
    finally { setLoading(false) }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden"
      style={{ background: 'var(--ink-950)' }}>
      {/* Gilt orbs */}
      <div className="orb w-[480px] h-[480px] -top-24 -left-24" style={{ background: '#C9A24B' }} />
      <div className="orb w-96 h-96 bottom-0 right-0 translate-x-1/3 translate-y-1/3" style={{ background: '#1B8A6B' }} />
      <div className="orb w-64 h-64 top-1/2 right-1/4" style={{ background: '#3C5FA0' }} />

      {/* Floating icons */}
      <motion.div animate={{ y: [0,-18,0], rotate: [-4,4,-4] }}
        transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute top-16 left-8 opacity-[0.07]">
        <BookOpen size={80} style={{ color: '#C9A24B' }} />
      </motion.div>
      <motion.div animate={{ y: [0,18,0], rotate: [4,-4,4] }}
        transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute bottom-16 right-8 opacity-[0.07]">
        <Library size={96} style={{ color: '#E0C27A' }} />
      </motion.div>

      <motion.div variants={fadeInUp} initial="initial" animate="animate"
        className="relative z-10 w-full max-w-md">

        {/* Logo */}
        <motion.div variants={staggerContainer} initial="initial" animate="animate"
          className="text-center mb-8">
          <motion.div variants={staggerItem}
            className="inline-flex items-center justify-center w-16 h-16 mb-5 rounded-2xl"
            style={{ background: 'linear-gradient(135deg,#A8832C,#C9A24B)', boxShadow: '0 0 24px rgba(201,162,75,0.35)' }}
            whileHover={{ rotate: 5, scale: 1.05 }}>
            <Library size={28} style={{ color: '#0B0D14' }} />
          </motion.div>
          <motion.h1 variants={staggerItem} className="font-display text-5xl font-bold mb-2 gradient-text"
            style={{ letterSpacing: '-0.03em' }}>
            LibraVerse
          </motion.h1>
          <motion.p variants={staggerItem} className="text-sm" style={{ color: 'var(--text-muted)' }}>
            The Illuminated Library
          </motion.p>
        </motion.div>

        {/* Form card */}
        <motion.div variants={fadeInUp} className="glass-card p-8">
          {/* Tab switcher */}
          <div className="flex mb-6 p-1 rounded-xl" style={{ background: 'rgba(201,162,75,0.06)' }}>
            {(['signin','signup'] as const).map(m => (
              <button key={m} type="button" onClick={() => setMode(m)}
                className="flex-1 py-2 rounded-lg text-sm font-semibold transition-all duration-200"
                style={{
                  background: mode === m ? 'linear-gradient(135deg,#A8832C,#C9A24B)' : 'transparent',
                  color: mode === m ? '#0B0D14' : 'var(--text-muted)',
                  boxShadow: mode === m ? '0 0 12px rgba(201,162,75,0.25)' : 'none',
                }}>
                {m === 'signin' ? 'Sign In' : 'Sign Up'}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {mode === 'signup' && (
              <div>
                <label className="block text-sm font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>Full Name</label>
                <div className="relative">
                  <User size={16} className="absolute left-4 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
                  <input {...register('fullName')} className="input-field pl-10" placeholder="Your name" />
                </div>
                {errors.fullName && <p className="text-xs mt-1" style={{ color: '#e07090' }}>{errors.fullName.message}</p>}
              </div>
            )}

            <div>
              <label className="block text-sm font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>Email</label>
              <div className="relative">
                <Mail size={16} className="absolute left-4 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
                <input {...register('email')} type="email" className="input-field pl-10" placeholder="you@example.com" />
              </div>
              {errors.email && <p className="text-xs mt-1" style={{ color: '#e07090' }}>{errors.email.message}</p>}
            </div>

            <div>
              <label className="block text-sm font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>Password</label>
              <div className="relative">
                <Lock size={16} className="absolute left-4 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
                <input {...register('password')} type="password" className="input-field pl-10" placeholder="••••••••" />
              </div>
              {errors.password && <p className="text-xs mt-1" style={{ color: '#e07090' }}>{errors.password.message}</p>}
            </div>

            <motion.button type="submit" disabled={loading}
              whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
              className="w-full btn-primary py-3 text-base font-bold flex items-center justify-center gap-2 mt-2 disabled:opacity-50 disabled:cursor-not-allowed">
              {loading
                ? <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                    className="w-5 h-5 border-2 rounded-full" style={{ borderColor: 'rgba(11,13,20,0.3)', borderTopColor: '#0B0D14' }} />
                : <>{mode === 'signin' ? 'Sign In' : 'Create Account'} <ArrowRight size={17} /></>}
            </motion.button>
          </form>

          <p className="text-center text-xs mt-5" style={{ color: 'var(--text-muted)' }}>
            {mode === 'signin' ? "No account? " : "Have an account? "}
            <button type="button" onClick={() => setMode(mode === 'signin' ? 'signup' : 'signin')}
              className="font-semibold transition-colors" style={{ color: '#C9A24B' }}
              onMouseEnter={e => (e.currentTarget.style.color = '#E0C27A')}
              onMouseLeave={e => (e.currentTarget.style.color = '#C9A24B')}>
              {mode === 'signin' ? 'Sign up' : 'Sign in'}
            </button>
          </p>
        </motion.div>

        {/* Demo hint */}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }}
          className="mt-5 p-4 rounded-xl text-center text-xs"
          style={{ background: 'rgba(201,162,75,0.06)', border: '1px solid rgba(201,162,75,0.14)' }}>
          <p style={{ color: 'var(--text-muted)' }}>
            <span className="font-semibold" style={{ color: '#C9A24B' }}>Admin:</span> admin@libraverse.com / password123
            <br />
            <span className="font-semibold" style={{ color: '#1B8A6B' }}>Member:</span> member@libraverse.com / password123
          </p>
        </motion.div>
      </motion.div>
    </div>
  )
}
