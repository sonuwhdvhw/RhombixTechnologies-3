import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { supabase } from '@/lib/supabase'
import { profilesApi } from '@/lib/api'
import type { UserProfile } from '@/types'

interface AuthState {
  user: UserProfile | null
  session: any | null
  loading: boolean
  setUser: (user: UserProfile | null) => void
  setSession: (session: any) => void
  setLoading: (loading: boolean) => void
  signIn: (email: string, password: string) => Promise<void>
  signUp: (email: string, password: string, fullName: string) => Promise<void>
  signOut: () => Promise<void>
  refreshProfile: () => Promise<void>
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      session: null,
      loading: true,

      setUser: (user) => set({ user }),
      setSession: (session) => set({ session }),
      setLoading: (loading) => set({ loading }),

      signIn: async (email, password) => {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw error
        if (data.user) {
          const profile = await profilesApi.getProfile(data.user.id)
          set({ user: profile, session: data.session })
        }
      },

      signUp: async (email, password, fullName) => {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: fullName } },
        })
        if (error) throw error
        if (data.user) {
          // Profile is created by DB trigger
          set({ session: data.session })
        }
      },

      signOut: async () => {
        await supabase.auth.signOut()
        set({ user: null, session: null })
      },

      refreshProfile: async () => {
        const { user } = get()
        if (!user) return
        const profile = await profilesApi.getProfile(user.id)
        set({ user: profile })
      },
    }),
    {
      name: 'libraverse-auth',
      partialize: (state) => ({ user: state.user, session: state.session }),
    }
  )
)
