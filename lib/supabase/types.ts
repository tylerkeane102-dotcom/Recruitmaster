export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string
          email: string
          phone: string | null
          website: string | null
          role: 'ceo' | 'team'
          team_id: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          email: string
          phone?: string | null
          website?: string | null
          role: 'ceo' | 'team'
          team_id?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          email?: string
          phone?: string | null
          website?: string | null
          role?: 'ceo' | 'team'
          team_id?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      teams: {
        Row: {
          id: string
          ceo_id: string
          name: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          ceo_id: string
          name: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          ceo_id?: string
          name?: string
          created_at?: string
          updated_at?: string
        }
      }
      clients: {
        Row: {
          id: string
          team_id: string
          name: string
          website: string | null
          notes: string | null
          roles: Json
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          team_id: string
          name: string
          website?: string | null
          notes?: string | null
          roles?: Json
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          team_id?: string
          name?: string
          website?: string | null
          notes?: string | null
          roles?: Json
          created_at?: string
          updated_at?: string
        }
      }
      scrapes: {
        Row: {
          id: string
          team_id: string
          client_id: string
          role_id: string
          status: 'pending' | 'running' | 'completed' | 'failed' | 'paused'
          results_count: number
          error_message: string | null
          created_at: string
          updated_at: string
          completed_at: string | null
        }
        Insert: {
          id?: string
          team_id: string
          client_id: string
          role_id: string
          status?: 'pending' | 'running' | 'completed' | 'failed' | 'paused'
          results_count?: number
          error_message?: string | null
          created_at?: string
          updated_at?: string
          completed_at?: string | null
        }
        Update: {
          id?: string
          team_id?: string
          client_id?: string
          role_id?: string
          status?: 'pending' | 'running' | 'completed' | 'failed' | 'paused'
          results_count?: number
          error_message?: string | null
          created_at?: string
          updated_at?: string
          completed_at?: string | null
        }
      }
      candidates: {
        Row: {
          id: string
          scrape_id: string
          profile_data: Json
          score: number
          status: 'approved' | 'declined' | 'pending'
          notes: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          scrape_id: string
          profile_data: Json
          score: number
          status?: 'approved' | 'declined' | 'pending'
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          scrape_id?: string
          profile_data?: Json
          score?: number
          status?: 'approved' | 'declined' | 'pending'
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      usage: {
        Row: {
          id: string
          team_id: string
          scrapes_count: number
          month: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          team_id: string
          scrapes_count?: number
          month: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          team_id?: string
          scrapes_count?: number
          month?: string
          created_at?: string
          updated_at?: string
        }
      }
    }
  }
}

export type Role = {
  id: string
  title: string
  description: string
  pay: string
  type: 'gig' | 'parttime' | 'fulltime'
}

export type CandidateProfile = {
  name: string
  email?: string
  phone?: string
  linkedin?: string
  experience?: string
  skills?: string[]
  location?: string
  [key: string]: any
}
