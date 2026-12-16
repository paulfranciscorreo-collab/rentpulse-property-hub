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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      landlords: {
        Row: {
          created_at: string
          email: string
          first_name: string
          landlord_id: string
          last_name: string
          phone_number: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          first_name: string
          landlord_id?: string
          last_name: string
          phone_number?: string
          user_id: string
        }
        Update: {
          created_at?: string
          email?: string
          first_name?: string
          landlord_id?: string
          last_name?: string
          phone_number?: string
          user_id?: string
        }
        Relationships: []
      }
      leases: {
        Row: {
          end_date: string
          lease_id: string
          lease_status: string
          property_id: string
          rent_amount: number
          security_deposit: number
          start_date: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          end_date: string
          lease_id?: string
          lease_status?: string
          property_id: string
          rent_amount: number
          security_deposit?: number
          start_date: string
          tenant_id: string
        }
        Update: {
          end_date?: string
          lease_id?: string
          lease_status?: string
          property_id?: string
          rent_amount?: number
          security_deposit?: number
          start_date?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "leases_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["property_id"]
          },
          {
            foreignKeyName: "leases_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["tenant_id"]
          },
        ]
      }
      payments: {
        Row: {
          amount_paid: number
          lease_id: string
          payment_date: string
          payment_id: string
          payment_method: string
          payment_status: string
          reference_number: string
        }
        ComputedFields: never
        Insert: {
          amount_paid: number
          lease_id: string
          payment_date: string
          payment_id?: string
          payment_method: string
          payment_status?: string
          reference_number?: string
        }
        Update: {
          amount_paid?: number
          lease_id?: string
          payment_date?: string
          payment_id?: string
          payment_method?: string
          payment_status?: string
          reference_number?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_lease_id_fkey"
            columns: ["lease_id"]
            isOneToOne: false
            referencedRelation: "leases"
            referencedColumns: ["lease_id"]
          },
        ]
      }
      properties: {
        Row: {
          address: string
          image_url: string | null
          landlord_id: string
          monthly_rent: number
          property_id: string
          property_name: string
          property_type: string
          status: string
        }
        ComputedFields: never
        Insert: {
          address: string
          image_url?: string | null
          landlord_id: string
          monthly_rent: number
          property_id?: string
          property_name: string
          property_type: string
          status?: string
        }
        Update: {
          address?: string
          image_url?: string | null
          landlord_id?: string
          monthly_rent?: number
          property_id?: string
          property_name?: string
          property_type?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "properties_landlord_id_fkey"
            columns: ["landlord_id"]
            isOneToOne: false
            referencedRelation: "landlords"
            referencedColumns: ["landlord_id"]
          },
        ]
      }
      tenants: {
        Row: {
          created_at: string
          email: string
          emergency_contact: string
          first_name: string
          last_name: string
          phone_number: string
          tenant_id: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          emergency_contact?: string
          first_name: string
          last_name: string
          phone_number?: string
          tenant_id?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          emergency_contact?: string
          first_name?: string
          last_name?: string
          phone_number?: string
          tenant_id?: string
          user_id?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      current_landlord_id: { Args: Record<PropertyKey, never>; Returns: string }
      current_tenant_id: { Args: Record<PropertyKey, never>; Returns: string }
      landlord_lease_ids: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
      landlord_property_ids: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
      tenant_landlord_ids: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
      tenant_lease_ids: { Args: Record<PropertyKey, never>; Returns: string[] }
      tenant_property_ids: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
    }
    Enums: {
      [_ in never]: never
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
