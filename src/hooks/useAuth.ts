import { useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { profilesApi } from '@/lib/api'
import { useAuthStore } from '@/store/authStore'

export function useAuth() {
  const { user, session, loading, setUser, setSession, setLoading, signIn, signUp, signOut } =
    useAuthStore()

  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      setSession(session)
      if (session?.user) {
        try {
          const profile = await profilesApi.getProfile(session.user.id)
          setUser(profile)
        } catch {
          setUser(null)
        }
      } else {
        setUser(null)
      }
      setLoading(false)
    })

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      setSession(session)
      if (session?.user && event !== 'SIGNED_OUT') {
        try {
          const profile = await profilesApi.getProfile(session.user.id)
          setUser(profile)
        } catch {
          setUser(null)
        }
      } else {
        setUser(null)
      }
      setLoading(false)
    })

    return () => subscription.unsubscribe()
  }, [])

  return { user, session, loading, signIn, signUp, signOut, isAdmin: user?.role === 'admin' }
}
