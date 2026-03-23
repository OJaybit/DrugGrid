import { createClient } from '@supabase/supabase-js'

// Supabase project credentials
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

// Safety check
if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables')
}

// Typed client (pro setup)
export const supabase = createClient<Database>(
  supabaseUrl,
  supabaseAnonKey
)

/* =========================
   DATABASE TYPES
========================= */
export type Database = {
  public: {
    Tables: {
      hospitals: {
        Row: {
          id: string
          hospital_name: string
          hospital_code: string
          created_at?: string
        }
        Insert: {
          id?: string
          hospital_name: string
          hospital_code: string
          created_at?: string
        }
        Update: {
          id?: string
          hospital_name?: string
          hospital_code?: string
          created_at?: string
        }
      }
      users: {
        Row: {
          id: string
          hospital_id: string
          name: string
          email: string
          role: 'nurse' | 'matron'
          created_at: string
        }
        Insert: {
          id: string
          hospital_id: string
          name: string
          email: string
          role: 'nurse' | 'matron'
          created_at?: string
        }
        Update: {
          id?: string
          hospital_id?: string
          name?: string
          email?: string
          role?: 'nurse' | 'matron'
          created_at?: string
        }
      }
      drugs: {
        Row: {
          id: string
          hospital_id: string
          drug_name: string
          category: 'tablet' | 'injection' | 'syrup'
          unit_type: 'tablet' | 'ampoule' | 'bottle'
          current_balance: number
          low_stock_threshold: number
          created_at: string
        }
        Insert: {
          id?: string
          hospital_id: string
          drug_name: string
          category: 'tablet' | 'injection' | 'syrup'
          unit_type: 'tablet' | 'ampoule' | 'bottle'
          current_balance?: number
          low_stock_threshold?: number
          created_at?: string
        }
        Update: {
          id?: string
          hospital_id?: string
          drug_name?: string
          category?: 'tablet' | 'injection' | 'syrup'
          unit_type?: 'tablet' | 'ampoule' | 'bottle'
          current_balance?: number
          low_stock_threshold?: number
          created_at?: string
        }
      }
      shift_records: {
        Row: {
          id: string
          hospital_id: string
          shift_type: 'morning' | 'afternoon' | 'night'
          nurse_id: string
          date: string
          notes: string
          status: 'balanced' | 'discrepancy'
          created_at: string
        }
        Insert: {
          id?: string
          hospital_id: string
          shift_type: 'morning' | 'afternoon' | 'night'
          nurse_id: string
          date: string
          notes?: string
          status?: 'balanced' | 'discrepancy'
          created_at?: string
        }
        Update: {
          id?: string
          hospital_id?: string
          shift_type?: 'morning' | 'afternoon' | 'night'
          nurse_id?: string
          date?: string
          notes?: string
          status?: 'balanced' | 'discrepancy'
          created_at?: string
        }
      }
      drug_entries: {
        Row: {
          id: string
          shift_id: string
          drug_id: string
          previous_balance: number
          quantity_met: number
          quantity_used: number
          quantity_added: number
          expected_balance: number
          actual_balance: number
          deficiency: number
          created_at: string
        }
        Insert: {
          id?: string
          shift_id: string
          drug_id: string
          previous_balance?: number
          quantity_met?: number
          quantity_used?: number
          quantity_added?: number
          expected_balance?: number
          actual_balance?: number
          deficiency?: number
          created_at?: string
        }
        Update: {
          id?: string
          shift_id?: string
          drug_id?: string
          previous_balance?: number
          quantity_met?: number
          quantity_used?: number
          quantity_added?: number
          expected_balance?: number
          actual_balance?: number
          deficiency?: number
          created_at?: string
        }
      }
      audit_logs: {
        Row: {
          id: string
          hospital_id: string
          user_id: string
          action: string
          affected_record: string | null
          timestamp: string
        }
        Insert: {
          id?: string
          hospital_id: string
          user_id: string
          action: string
          affected_record?: string | null
          timestamp?: string
        }
        Update: {
          id?: string
          hospital_id?: string
          user_id?: string
          action?: string
          affected_record?: string | null
          timestamp?: string
        }
      }
    }
  }
}