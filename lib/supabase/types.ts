export type Json = string | number | boolean | null | { [key: string]: Json } | Json[]

export interface Database {
  public: {
    Views:          Record<string, never>
    Functions:      Record<string, never>
    Enums:          Record<string, never>
    CompositeTypes: Record<string, never>
    Tables: {
      categories: {
        Row: {
          id:       string
          name:     string
          color:    string
          icon:     string
          keywords: string[]
        }
        Insert: {
          id?:       string
          name:      string
          color?:    string
          icon?:     string
          keywords?: string[]
        }
        Update: {
          id?:       string
          name?:     string
          color?:    string
          icon?:     string
          keywords?: string[]
        }
        Relationships: []
      }
      transactions: {
        Row: {
          id:          string
          user_id:     string
          amount:      number
          description: string
          category_id: string | null
          date:        string
          source:      'whatsapp' | 'pdf_upload' | 'manual'
          bank:        string | null
          hash:        string | null
          created_at:  string
        }
        Insert: {
          id?:          string
          user_id:      string
          amount:       number
          description:  string
          category_id?: string | null
          date:         string
          source:       'whatsapp' | 'pdf_upload' | 'manual'
          bank?:        string | null
          hash?:        string | null
          created_at?:  string
        }
        Update: {
          id?:          string
          user_id?:     string
          amount?:      number
          description?: string
          category_id?: string | null
          date?:        string
          source?:      'whatsapp' | 'pdf_upload' | 'manual'
          bank?:        string | null
          hash?:        string | null
          created_at?:  string
        }
        Relationships: []
      }
      pdf_imports: {
        Row: {
          id:                 string
          user_id:            string
          filename:           string
          bank:               string
          period:             string | null
          transactions_count: number
          file_url:           string | null
          imported_at:        string
        }
        Insert: {
          id?:                  string
          user_id:              string
          filename:             string
          bank:                 string
          period?:              string | null
          transactions_count?:  number
          file_url?:            string | null
          imported_at?:         string
        }
        Update: {
          id?:                  string
          user_id?:             string
          filename?:            string
          bank?:                string
          period?:              string | null
          transactions_count?:  number
          file_url?:            string | null
          imported_at?:         string
        }
        Relationships: []
      }
    }
  }
}
