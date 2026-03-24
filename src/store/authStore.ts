import { create } from 'zustand'
import { supabase } from '@/lib/supabase'
import type { Database } from '@/types/database'

interface User {
  id: string
  hospital_id: string
  name: string
  email: string
  role: 'nurse' | 'matron'
}

interface Hospital {
  id: string
  hospital_name: string
  hospital_code: string
  created_at?: string
}

interface AuthState {
  user: User | null
  hospital: Hospital | null
  isLoading: boolean
  setUser: (user: User | null) => void
  setHospital: (hospital: Hospital | null) => void
  signIn: (email: string, password: string, hospitalCode: string) => Promise<void>
  signUp: (email: string, password: string, name: string, hospitalCode: string, role: 'nurse' | 'matron') => Promise<void>
  registerHospital: (hospitalName: string, hospitalCode: string, adminEmail: string, adminPassword: string, adminName: string) => Promise<void>
  signOut: () => Promise<void>
  checkSession: () => Promise<void>
  createAuditLog: (action: string, affectedRecord?: string) => Promise<void>
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  hospital: null,
  isLoading: true,

  setUser: (user) => set({ user }),
  setHospital: (hospital) => set({ hospital }),

  signIn: async (email, password, hospitalCode) => {
    const { data: hospitalData, error: hospitalError } = await supabase
      .from('hospitals')
      .select('*')
      .eq('hospital_code', hospitalCode)
      .maybeSingle()

    if (hospitalError || !hospitalData) {
      throw new Error('Invalid hospital code')
    }

    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (authError) throw authError

    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('*')
      .eq('id', authData.user.id)
      .eq('hospital_id', hospitalData.id)
      .maybeSingle()

    if (userError || !userData) {
      await supabase.auth.signOut()
      throw new Error('User not found in this hospital')
    }

    set({ user: userData, hospital: hospitalData })

    await get().createAuditLog('User signed in')
  },

  signUp: async (email, password, name, hospitalCode, role) => {
    const { data: hospitalData, error: hospitalError } = await supabase
      .from('hospitals')
      .select('*')
      .eq('hospital_code', hospitalCode)
      .maybeSingle()

    if (hospitalError || !hospitalData) {
      throw new Error('Invalid hospital code')
    }

    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
    })

    if (authError) throw authError
    if (!authData.user) throw new Error('Failed to create user')

    const { error: userError } = await supabase.from('users').insert({
      id: authData.user.id,
      hospital_id: hospitalData.id,
      name,
      email,
      role,
    })

    if (userError) {
      await supabase.auth.admin.deleteUser(authData.user.id)
      throw userError
    }

    const userData: User = {
      id: authData.user.id,
      hospital_id: hospitalData.id,
      name,
      email,
      role,
    }

    set({ user: userData, hospital: hospitalData })

    await get().createAuditLog('User registered')
  },

  registerHospital: async (hospitalName, hospitalCode, adminEmail, adminPassword, adminName) => {
    const { data: existingHospital } = await supabase
      .from('hospitals')
      .select('*')
      .eq('hospital_code', hospitalCode)
      .maybeSingle()

    if (existingHospital) {
      throw new Error('Hospital code already exists')
    }

    const { data: hospitalData, error: hospitalError } = await supabase
      .from('hospitals')
      .insert({
        hospital_name: hospitalName,
        hospital_code: hospitalCode,
      })
      .select()
      .single()

    if (hospitalError) throw hospitalError

    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: adminEmail,
      password: adminPassword,
    })

    if (authError) {
      await supabase.from('hospitals').delete().eq('id', hospitalData.id)
      throw authError
    }

    if (!authData.user) throw new Error('Failed to create admin user')

    const { error: userError } = await supabase.from('users').insert({
      id: authData.user.id,
      hospital_id: hospitalData.id,
      name: adminName,
      email: adminEmail,
      role: 'matron',
    })

    if (userError) {
      await supabase.auth.admin.deleteUser(authData.user.id)
      await supabase.from('hospitals').delete().eq('id', hospitalData.id)
      throw userError
    }

    const userData: User = {
      id: authData.user.id,
      hospital_id: hospitalData.id,
      name: adminName,
      email: adminEmail,
      role: 'matron',
    }

    set({ user: userData, hospital: hospitalData })

    await get().createAuditLog('Hospital registered')
  },

  signOut: async () => {
    await get().createAuditLog('User signed out')
    await supabase.auth.signOut()
    set({ user: null, hospital: null })
  },

  checkSession: async () => {
    try {
      const { data: { user: authUser } } = await supabase.auth.getUser()

      if (!authUser) {
        set({ user: null, hospital: null, isLoading: false })
        return
      }

      const { data: userData } = await supabase
        .from('users')
        .select('*')
        .eq('id', authUser.id)
        .maybeSingle()

      if (!userData) {
        await supabase.auth.signOut()
        set({ user: null, hospital: null, isLoading: false })
        return
      }

      const { data: hospitalData } = await supabase
        .from('hospitals')
        .select('*')
        .eq('id', userData.hospital_id)
        .maybeSingle()

      set({ user: userData, hospital: hospitalData, isLoading: false })
    } catch (error) {
      set({ user: null, hospital: null, isLoading: false })
    }
  },

  createAuditLog: async (action, affectedRecord) => {
    const { user, hospital } = get()
    if (!user || !hospital) return

    try {
      await supabase.from('audit_logs').insert({
        hospital_id: hospital.id,
        user_id: user.id,
        action,
        affected_record: affectedRecord || null,
      })
    } catch (error) {
      console.error('Failed to create audit log:', error)
    }
  },
}))
