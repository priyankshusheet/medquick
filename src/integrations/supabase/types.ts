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
      admin_users: {
        Row: {
          created_at: string
          email: string
          id: string
          password_hash: string
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          password_hash: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          password_hash?: string
        }
        Relationships: []
      }
      bill_items: {
        Row: {
          batch_id: string
          bill_id: string
          created_at: string | null
          discount: number | null
          gst_amount: number
          gst_rate: number
          id: string
          medicine_id: string
          quantity: number
          total: number
          unit_price: number
        }
        Insert: {
          batch_id: string
          bill_id: string
          created_at?: string | null
          discount?: number | null
          gst_amount: number
          gst_rate: number
          id?: string
          medicine_id: string
          quantity: number
          total: number
          unit_price: number
        }
        Update: {
          batch_id?: string
          bill_id?: string
          created_at?: string | null
          discount?: number | null
          gst_amount?: number
          gst_rate?: number
          id?: string
          medicine_id?: string
          quantity?: number
          total?: number
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "bill_items_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "inventory_batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bill_items_bill_id_fkey"
            columns: ["bill_id"]
            isOneToOne: false
            referencedRelation: "bills"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bill_items_medicine_id_fkey"
            columns: ["medicine_id"]
            isOneToOne: false
            referencedRelation: "medicines"
            referencedColumns: ["id"]
          },
        ]
      }
      bills: {
        Row: {
          bill_number: string
          created_at: string | null
          created_by: string | null
          discount_amount: number | null
          gst_amount: number
          hmis_prescription_id: string | null
          id: string
          notes: string | null
          patient_address: string | null
          patient_name: string | null
          patient_phone: string | null
          payment_method: Database["public"]["Enums"]["payment_method"] | null
          status: Database["public"]["Enums"]["billing_status"] | null
          subtotal: number
          total_amount: number
          updated_at: string | null
        }
        Insert: {
          bill_number: string
          created_at?: string | null
          created_by?: string | null
          discount_amount?: number | null
          gst_amount?: number
          hmis_prescription_id?: string | null
          id?: string
          notes?: string | null
          patient_address?: string | null
          patient_name?: string | null
          patient_phone?: string | null
          payment_method?: Database["public"]["Enums"]["payment_method"] | null
          status?: Database["public"]["Enums"]["billing_status"] | null
          subtotal?: number
          total_amount?: number
          updated_at?: string | null
        }
        Update: {
          bill_number?: string
          created_at?: string | null
          created_by?: string | null
          discount_amount?: number | null
          gst_amount?: number
          hmis_prescription_id?: string | null
          id?: string
          notes?: string | null
          patient_address?: string | null
          patient_name?: string | null
          patient_phone?: string | null
          payment_method?: Database["public"]["Enums"]["payment_method"] | null
          status?: Database["public"]["Enums"]["billing_status"] | null
          subtotal?: number
          total_amount?: number
          updated_at?: string | null
        }
        Relationships: []
      }
      hmis_prescription_items: {
        Row: {
          created_at: string | null
          dosage: string | null
          duration: string | null
          frequency: string | null
          id: string
          is_available: boolean | null
          medicine_id: string | null
          medicine_name: string
          notes: string | null
          prescription_id: string
          quantity: number | null
        }
        Insert: {
          created_at?: string | null
          dosage?: string | null
          duration?: string | null
          frequency?: string | null
          id?: string
          is_available?: boolean | null
          medicine_id?: string | null
          medicine_name: string
          notes?: string | null
          prescription_id: string
          quantity?: number | null
        }
        Update: {
          created_at?: string | null
          dosage?: string | null
          duration?: string | null
          frequency?: string | null
          id?: string
          is_available?: boolean | null
          medicine_id?: string | null
          medicine_name?: string
          notes?: string | null
          prescription_id?: string
          quantity?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "hmis_prescription_items_medicine_id_fkey"
            columns: ["medicine_id"]
            isOneToOne: false
            referencedRelation: "medicines"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hmis_prescription_items_prescription_id_fkey"
            columns: ["prescription_id"]
            isOneToOne: false
            referencedRelation: "hmis_prescriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      hmis_prescriptions: {
        Row: {
          bill_id: string | null
          billed_at: string | null
          created_at: string | null
          doctor_department: string | null
          doctor_name: string
          hmis_id: string
          id: string
          patient_address: string | null
          patient_id: string
          patient_name: string
          patient_phone: string | null
          prescription_date: string
          raw_data: Json | null
          status: Database["public"]["Enums"]["hmis_status"] | null
          synced_at: string | null
          updated_at: string | null
        }
        Insert: {
          bill_id?: string | null
          billed_at?: string | null
          created_at?: string | null
          doctor_department?: string | null
          doctor_name: string
          hmis_id: string
          id?: string
          patient_address?: string | null
          patient_id: string
          patient_name: string
          patient_phone?: string | null
          prescription_date: string
          raw_data?: Json | null
          status?: Database["public"]["Enums"]["hmis_status"] | null
          synced_at?: string | null
          updated_at?: string | null
        }
        Update: {
          bill_id?: string | null
          billed_at?: string | null
          created_at?: string | null
          doctor_department?: string | null
          doctor_name?: string
          hmis_id?: string
          id?: string
          patient_address?: string | null
          patient_id?: string
          patient_name?: string
          patient_phone?: string | null
          prescription_date?: string
          raw_data?: Json | null
          status?: Database["public"]["Enums"]["hmis_status"] | null
          synced_at?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "hmis_prescriptions_bill_id_fkey"
            columns: ["bill_id"]
            isOneToOne: false
            referencedRelation: "bills"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory_batches: {
        Row: {
          batch_number: string
          created_at: string | null
          expiry_date: string
          id: string
          is_active: boolean | null
          manufacture_date: string | null
          medicine_id: string
          mrp: number
          purchase_date: string | null
          purchase_price: number
          quantity: number
          selling_price: number
          supplier: string | null
          updated_at: string | null
        }
        Insert: {
          batch_number: string
          created_at?: string | null
          expiry_date: string
          id?: string
          is_active?: boolean | null
          manufacture_date?: string | null
          medicine_id: string
          mrp: number
          purchase_date?: string | null
          purchase_price: number
          quantity?: number
          selling_price: number
          supplier?: string | null
          updated_at?: string | null
        }
        Update: {
          batch_number?: string
          created_at?: string | null
          expiry_date?: string
          id?: string
          is_active?: boolean | null
          manufacture_date?: string | null
          medicine_id?: string
          mrp?: number
          purchase_date?: string | null
          purchase_price?: number
          quantity?: number
          selling_price?: number
          supplier?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "inventory_batches_medicine_id_fkey"
            columns: ["medicine_id"]
            isOneToOne: false
            referencedRelation: "medicines"
            referencedColumns: ["id"]
          },
        ]
      }
      medicines: {
        Row: {
          barcode: string | null
          category: string | null
          created_at: string | null
          generic_name: string | null
          gst_rate: number | null
          hsn_code: string | null
          id: string
          manufacturer: string | null
          name: string
          requires_prescription: boolean | null
          unit: string | null
          updated_at: string | null
        }
        Insert: {
          barcode?: string | null
          category?: string | null
          created_at?: string | null
          generic_name?: string | null
          gst_rate?: number | null
          hsn_code?: string | null
          id?: string
          manufacturer?: string | null
          name: string
          requires_prescription?: boolean | null
          unit?: string | null
          updated_at?: string | null
        }
        Update: {
          barcode?: string | null
          category?: string | null
          created_at?: string | null
          generic_name?: string | null
          gst_rate?: number | null
          hsn_code?: string | null
          id?: string
          manufacturer?: string | null
          name?: string
          requires_prescription?: boolean | null
          unit?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      purchases: {
        Row: {
          created_at: string | null
          created_by: string | null
          gst_amount: number
          id: string
          invoice_number: string
          notes: string | null
          purchase_date: string | null
          subtotal: number
          supplier_gstin: string | null
          supplier_name: string
          total_amount: number
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          gst_amount?: number
          id?: string
          invoice_number: string
          notes?: string | null
          purchase_date?: string | null
          subtotal?: number
          supplier_gstin?: string | null
          supplier_name: string
          total_amount?: number
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          gst_amount?: number
          id?: string
          invoice_number?: string
          notes?: string | null
          purchase_date?: string | null
          subtotal?: number
          supplier_gstin?: string | null
          supplier_name?: string
          total_amount?: number
        }
        Relationships: []
      }
      scanned_prescriptions: {
        Row: {
          created_at: string | null
          created_by: string | null
          doctor_name: string | null
          extracted_medicines: Json | null
          extracted_text: string | null
          id: string
          image_url: string | null
          patient_name: string | null
          prescription_date: string | null
          processed_at: string | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          doctor_name?: string | null
          extracted_medicines?: Json | null
          extracted_text?: string | null
          id?: string
          image_url?: string | null
          patient_name?: string | null
          prescription_date?: string | null
          processed_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          doctor_name?: string | null
          extracted_medicines?: Json | null
          extracted_text?: string | null
          id?: string
          image_url?: string | null
          patient_name?: string | null
          prescription_date?: string | null
          processed_at?: string | null
        }
        Relationships: []
      }
      stock_adjustments: {
        Row: {
          adjusted_by: string | null
          adjustment_type: string
          batch_id: string
          created_at: string | null
          id: string
          quantity: number
          reason: string | null
        }
        Insert: {
          adjusted_by?: string | null
          adjustment_type: string
          batch_id: string
          created_at?: string | null
          id?: string
          quantity: number
          reason?: string | null
        }
        Update: {
          adjusted_by?: string | null
          adjustment_type?: string
          batch_id?: string
          created_at?: string | null
          id?: string
          quantity?: number
          reason?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "stock_adjustments_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "inventory_batches"
            referencedColumns: ["id"]
          },
        ]
      }
      user_levels: {
        Row: {
          achievements: Json | null
          created_at: string
          id: string
          level: number
          updated_at: string
          user_id: string
          xp: number
        }
        Insert: {
          achievements?: Json | null
          created_at?: string
          id?: string
          level?: number
          updated_at?: string
          user_id: string
          xp?: number
        }
        Update: {
          achievements?: Json | null
          created_at?: string
          id?: string
          level?: number
          updated_at?: string
          user_id?: string
          xp?: number
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      verify_admin_password: {
        Args: { email_input: string; password_input: string }
        Returns: boolean
      }
    }
    Enums: {
      billing_status: "pending" | "completed" | "refunded" | "partial_refund"
      hmis_status: "synced" | "billed" | "cancelled" | "pending"
      payment_method: "cash" | "card" | "upi"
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
      billing_status: ["pending", "completed", "refunded", "partial_refund"],
      hmis_status: ["synced", "billed", "cancelled", "pending"],
      payment_method: ["cash", "card", "upi"],
    },
  },
} as const
