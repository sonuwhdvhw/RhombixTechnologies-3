import React, { useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { User, Mail, Phone, MapPin, Camera, BookOpen, Trophy, Star, Award, TrendingUp } from 'lucide-react'
import { profilesApi } from '@/lib/api'
import { useAuth } from '@/hooks/useAuth'
import { useAuthStore } from '@/store/authStore'
import { staggerContainer, staggerItem, fadeInUp } from '@/animations/variants'
import toast from 'react-hot-toast'

const profileSchema = z.object({
  full_name: z.string().min(2, 'Name must be at least 2 characters'),
  phone: z.string().optional(),
  address: z.string().optional(),
})
type ProfileForm = z.infer<typeof profileSchema>

const achievements = [
  { icon: <BookOpen size={20} />, label: 'First Borrow', condition: (r: number) => r >= 1,  color: '#C9A24B', bg: 'rgba(201,162,75,0.15)' },
  { icon: <Star size={20} />,    label: 'Bookworm',     condition: (r: number) => r >= 5,  color: '#E0C27A', bg: 'rgba(224,194,122,0.12)' },
  { icon: <Trophy size={20} />,  label: 'Avid Reader',  condition: (r: number) => r >= 10, color: '#2aab87', bg: 'rgba(27,138,107,0.15)' },
  { icon: <Award size={20} />,   label: 'Library Legend',condition: (r: number) => r >= 25, color: '#e07090', bg: 'rgba(166,48,76,0.15)' },
  { icon: <TrendingUp size={20} />, label: 'Top Reader',condition: (r: number) => r >= 50, color: '#4ec9a6', bg: 'rgba(27,138,107,0.12)' },
]

export const Profile: React.FC = () => {
  const { user } = useAuth()
  const { setUser } = useAuthStore()
  const fileRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema),
    defaultValues: { full_name: user?.full_name || '', phone: user?.phone || '', address: user?.address || '' },
  })

  const onSubmit = async (data: ProfileForm) => {
    if (!user) return
    try {
      const updated = await profilesApi.updateProfile(user.id, data)
      setUser(updated); toast.success('Profile updated!')
    } catch (err: any) { toast.error(err.message) }
  }

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !user) return
    setUploading(true)
    try {
      const url = await profilesApi.uploadAvatar(user.id, file)
      const updated = await profilesApi.updateProfile(user.id, { avatar_url: url })
      setUser(updated); toast.success('Avatar updated!')
    } catch (err: any) { toast.error(err.message) }
    finally { setUploading(false) }
  }

  if (!user) return null

  const booksRead = user.books_read || 0
  const earnedAchievements = achievements.filter((a) => a.condition(booksRead))

  return (
    <div className="max-w-2xl space-y-8">
      <motion.div variants={fadeInUp} initial="initial" animate="animate">
        <h1 className="text-2xl font-black mb-1" style={{ color: 'var(--text-primary)' }}>My Profile</h1>
        <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>Manage your account settings</p>
      </motion.div>

      {/* Avatar + stats */}
      <motion.div variants={staggerContainer} initial="initial" animate="animate" className="glass-card p-6">
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
          {/* Avatar */}
          <motion.div variants={staggerItem} className="relative flex-shrink-0">
            <div className="w-24 h-24 rounded-2xl overflow-hidden"
              style={{ background: 'linear-gradient(135deg,rgba(201,162,75,0.25),rgba(27,138,107,0.25))' }}>
              {user.avatar_url ? (
                <img src={user.avatar_url} alt={user.full_name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-4xl font-black font-display"
                  style={{ color: '#C9A24B' }}>
                  {user.full_name?.charAt(0).toUpperCase()}
                </div>
              )}
            </div>
            <motion.button whileTap={{ scale: 0.9 }} onClick={() => fileRef.current?.click()} disabled={uploading}
              className="absolute -bottom-2 -right-2 p-2 rounded-xl text-white transition-all disabled:opacity-50"
              style={{ background: 'linear-gradient(135deg,#A8832C,#C9A24B)', boxShadow: '0 0 10px rgba(201,162,75,0.35)' }}>
              <Camera size={14} />
            </motion.button>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
          </motion.div>

          {/* Info */}
          <motion.div variants={staggerItem} className="flex-1 text-center sm:text-left">
            <h2 className="text-xl font-black" style={{ color: 'var(--text-primary)' }}>{user.full_name}</h2>
            <p className="text-sm mb-2" style={{ color: 'var(--text-secondary)' }}>{user.email}</p>
            <span className="badge border text-xs font-semibold"
              style={user.role === 'admin'
                ? { background: 'rgba(201,162,75,0.15)', color: '#E0C27A', borderColor: 'rgba(201,162,75,0.3)' }
                : { background: 'rgba(27,138,107,0.15)', color: '#2aab87', borderColor: 'rgba(27,138,107,0.3)' }}>
              {user.role === 'admin' ? '⚡ Admin' : '📚 Member'}
            </span>
          </motion.div>

          {/* Reading stats */}
          <motion.div variants={staggerItem} className="flex gap-6">
            <div className="text-center">
              <p className="text-2xl font-black font-display gradient-text">{booksRead}</p>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Books Read</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-black font-display" style={{ color: '#2aab87' }}>{earnedAchievements.length}</p>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Badges</p>
            </div>
          </motion.div>
        </div>
      </motion.div>

      {/* Achievements */}
      <motion.div variants={fadeInUp} initial="initial" animate="animate" className="glass-card p-6">
        <h3 className="font-bold mb-4" style={{ color: 'var(--text-primary)' }}>Achievements</h3>
        <div className="flex flex-wrap gap-3">
          {achievements.map((a) => {
            const earned = a.condition(booksRead)
            return (
              <motion.div key={a.label} whileHover={earned ? { scale: 1.05 } : {}}
                className="flex items-center gap-2 px-3 py-2 rounded-xl border transition-all"
                style={earned
                  ? { background: a.bg, color: a.color, borderColor: `${a.color}40` }
                  : { background: 'rgba(255,255,255,0.03)', color: 'var(--text-muted)', borderColor: 'rgba(255,255,255,0.05)', opacity: 0.5, filter: 'grayscale(1)' }}>
                {a.icon}
                <span className="text-xs font-semibold">{a.label}</span>
                {earned && <span className="text-[10px]">✓</span>}
              </motion.div>
            )
          })}
        </div>
        {booksRead === 0 && (
          <p className="text-xs mt-3" style={{ color: 'var(--text-muted)' }}>Borrow your first book to start earning badges!</p>
        )}
      </motion.div>

      {/* Edit form */}
      <motion.div variants={fadeInUp} initial="initial" animate="animate" className="glass-card p-6">
        <h3 className="font-bold mb-5" style={{ color: 'var(--text-primary)' }}>Edit Profile</h3>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {[
            { label: 'Full Name', field: 'full_name', icon: <User size={16} />, placeholder: 'Your name', disabled: false, error: errors.full_name },
            { label: 'Email', field: null, icon: <Mail size={16} />, placeholder: user.email, disabled: true },
            { label: 'Phone', field: 'phone', icon: <Phone size={16} />, placeholder: '+1 234 567 8900', disabled: false },
            { label: 'Address', field: 'address', icon: <MapPin size={16} />, placeholder: 'Your address', disabled: false },
          ].map(({ label, field, icon, placeholder, disabled, error }: any) => (
            <div key={label}>
              <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>{label}</label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }}>{icon}</span>
                <input
                  {...(field ? register(field as any) : {})}
                  {...(disabled ? { value: placeholder, readOnly: true } : { placeholder })}
                  className={`input-field pl-10 ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
                />
              </div>
              {error && <p className="text-xs mt-1" style={{ color: '#e07090' }}>{error.message}</p>}
            </div>
          ))}
          <motion.button type="submit" disabled={isSubmitting} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
            className="btn-primary disabled:opacity-50">
            {isSubmitting ? 'Saving…' : 'Save Changes'}
          </motion.button>
        </form>
      </motion.div>
    </div>
  )
}
