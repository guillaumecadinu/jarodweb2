export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      analytics_events: {
        Row: {
          created_at: string
          device: string | null
          event_name: string
          id: string
          properties: Json | null
          session_id: string | null
          user_agent: string | null
        }
        Insert: {
          created_at?: string
          device?: string | null
          event_name: string
          id?: string
          properties?: Json | null
          session_id?: string | null
          user_agent?: string | null
        }
        Update: {
          created_at?: string
          device?: string | null
          event_name?: string
          id?: string
          properties?: Json | null
          session_id?: string | null
          user_agent?: string | null
        }
        Relationships: []
      }
      invoice_history: {
        Row: {
          created_at: string
          file_name: string
          id: string
          interventions_count: number
          invoice_number: string
          net_amount: number
          organisation_id: string | null
          pdf_url: string | null
          period_end: string | null
          period_start: string | null
          summary_data: Json | null
          technician_id: string | null
          technician_name: string
          total_deductions: number
          total_ht: number
          user_id: string
        }
        Insert: {
          created_at?: string
          file_name: string
          id?: string
          interventions_count?: number
          invoice_number: string
          net_amount?: number
          organisation_id?: string | null
          pdf_url?: string | null
          period_end?: string | null
          period_start?: string | null
          summary_data?: Json | null
          technician_id?: string | null
          technician_name: string
          total_deductions?: number
          total_ht?: number
          user_id: string
        }
        Update: {
          created_at?: string
          file_name?: string
          id?: string
          interventions_count?: number
          invoice_number?: string
          net_amount?: number
          organisation_id?: string | null
          pdf_url?: string | null
          period_end?: string | null
          period_start?: string | null
          summary_data?: Json | null
          technician_id?: string | null
          technician_name?: string
          total_deductions?: number
          total_ht?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "invoice_history_organisation_id_fkey"
            columns: ["organisation_id"]
            isOneToOne: false
            referencedRelation: "organisations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoice_history_technician_id_fkey"
            columns: ["technician_id"]
            isOneToOne: false
            referencedRelation: "technicians"
            referencedColumns: ["id"]
          },
        ]
      }
      mobile_leads: {
        Row: {
          converted_at: string | null
          created_at: string
          email: string
          id: string
          source: string | null
          user_agent: string | null
        }
        Insert: {
          converted_at?: string | null
          created_at?: string
          email: string
          id?: string
          source?: string | null
          user_agent?: string | null
        }
        Update: {
          converted_at?: string | null
          created_at?: string
          email?: string
          id?: string
          source?: string | null
          user_agent?: string | null
        }
        Relationships: []
      }
      organisation_members: {
        Row: {
          created_at: string
          id: string
          organisation_id: string
          role: Database["public"]["Enums"]["user_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          organisation_id: string
          role?: Database["public"]["Enums"]["user_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          organisation_id?: string
          role?: Database["public"]["Enums"]["user_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "organisation_members_organisation_id_fkey"
            columns: ["organisation_id"]
            isOneToOne: false
            referencedRelation: "organisations"
            referencedColumns: ["id"]
          },
        ]
      }
      organisations: {
        Row: {
          created_at: string
          id: string
          name: string
          owner_user_id: string
          plan: Database["public"]["Enums"]["organisation_plan"]
          stripe_customer_id: string | null
          stripe_subscription_id: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          owner_user_id: string
          plan?: Database["public"]["Enums"]["organisation_plan"]
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          owner_user_id?: string
          plan?: Database["public"]["Enums"]["organisation_plan"]
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      pending_invoices: {
        Row: {
          created_at: string
          file_name: string
          id: string
          interventions_count: number
          invoice_number: string | null
          net_amount: number
          notes: string | null
          organisation_id: string | null
          pdf_data: string | null
          period_end: string | null
          period_start: string | null
          status: string
          summary_data: Json | null
          technician_id: string | null
          technician_name: string
          total_deductions: number
          total_ht: number
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          file_name: string
          id?: string
          interventions_count?: number
          invoice_number?: string | null
          net_amount?: number
          notes?: string | null
          organisation_id?: string | null
          pdf_data?: string | null
          period_end?: string | null
          period_start?: string | null
          status?: string
          summary_data?: Json | null
          technician_id?: string | null
          technician_name: string
          total_deductions?: number
          total_ht?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          file_name?: string
          id?: string
          interventions_count?: number
          invoice_number?: string | null
          net_amount?: number
          notes?: string | null
          organisation_id?: string | null
          pdf_data?: string | null
          period_end?: string | null
          period_start?: string | null
          status?: string
          summary_data?: Json | null
          technician_id?: string | null
          technician_name?: string
          total_deductions?: number
          total_ht?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pending_invoices_organisation_id_fkey"
            columns: ["organisation_id"]
            isOneToOne: false
            referencedRelation: "organisations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pending_invoices_technician_id_fkey"
            columns: ["technician_id"]
            isOneToOne: false
            referencedRelation: "technicians"
            referencedColumns: ["id"]
          },
        ]
      }
      price_table: {
        Row: {
          article: string
          created_at: string
          description: string | null
          id: string
          organisation_id: string | null
          price_ht: number
          sector: string
          updated_at: string
          user_id: string | null
        }
        Insert: {
          article: string
          created_at?: string
          description?: string | null
          id?: string
          organisation_id?: string | null
          price_ht?: number
          sector: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          article?: string
          created_at?: string
          description?: string | null
          id?: string
          organisation_id?: string | null
          price_ht?: number
          sector?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "price_table_organisation_id_fkey"
            columns: ["organisation_id"]
            isOneToOne: false
            referencedRelation: "organisations"
            referencedColumns: ["id"]
          },
        ]
      }
      technician_profiles: {
        Row: {
          address: string | null
          billed_to: string | null
          city: string | null
          company_name: string
          created_at: string
          email: string
          first_name: string
          id: string
          invoice_number_offset: number | null
          last_name: string
          logo_url: string | null
          organisation_id: string | null
          phone: string | null
          postal_code: string | null
          signature_url: string | null
          siret: string
          updated_at: string
          user_id: string | null
        }
        Insert: {
          address?: string | null
          billed_to?: string | null
          city?: string | null
          company_name: string
          created_at?: string
          email: string
          first_name: string
          id?: string
          invoice_number_offset?: number | null
          last_name: string
          logo_url?: string | null
          organisation_id?: string | null
          phone?: string | null
          postal_code?: string | null
          signature_url?: string | null
          siret: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          address?: string | null
          billed_to?: string | null
          city?: string | null
          company_name?: string
          created_at?: string
          email?: string
          first_name?: string
          id?: string
          invoice_number_offset?: number | null
          last_name?: string
          logo_url?: string | null
          organisation_id?: string | null
          phone?: string | null
          postal_code?: string | null
          signature_url?: string | null
          siret?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "technician_profiles_organisation_id_fkey"
            columns: ["organisation_id"]
            isOneToOne: false
            referencedRelation: "organisations"
            referencedColumns: ["id"]
          },
        ]
      }
      technicians: {
        Row: {
          active: boolean
          created_at: string
          distribution_category_cuivre: string | null
          distribution_category_fibre: string | null
          email: string | null
          id: string
          is_default: boolean
          material_deduction: number | null
          name: string
          organisation_id: string
          phone: string | null
          praxedo_amount: number | null
          praxedo_deduction: boolean | null
          updated_at: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          distribution_category_cuivre?: string | null
          distribution_category_fibre?: string | null
          email?: string | null
          id?: string
          is_default?: boolean
          material_deduction?: number | null
          name: string
          organisation_id: string
          phone?: string | null
          praxedo_amount?: number | null
          praxedo_deduction?: boolean | null
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          distribution_category_cuivre?: string | null
          distribution_category_fibre?: string | null
          email?: string | null
          id?: string
          is_default?: boolean
          material_deduction?: number | null
          name?: string
          organisation_id?: string
          phone?: string | null
          praxedo_amount?: number | null
          praxedo_deduction?: boolean | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "technicians_organisation_id_fkey"
            columns: ["organisation_id"]
            isOneToOne: false
            referencedRelation: "organisations"
            referencedColumns: ["id"]
          },
        ]
      }
      user_usage: {
        Row: {
          created_at: string
          csv_imports_count: number
          id: string
          plan: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          csv_imports_count?: number
          id?: string
          plan?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          csv_imports_count?: number
          id?: string
          plan?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      generate_invoice_number: { Args: { p_user_id: string }; Returns: string }
      get_user_organisation_id: { Args: never; Returns: string }
      get_user_organisation_plan: { Args: never; Returns: string }
      get_user_usage: { Args: { p_user_id: string }; Returns: Json }
      increment_csv_import: { Args: { p_user_id: string }; Returns: Json }
      is_organisation_owner: { Args: { org_id: string }; Returns: boolean }
      user_belongs_to_organisation: {
        Args: { org_id: string }
        Returns: boolean
      }
    }
    Enums: {
      organisation_plan: "independent" | "evolution"
      user_role: "owner" | "member"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      organisation_plan: ["independent", "evolution"],
      user_role: ["owner", "member"],
    },
  },
} as const
