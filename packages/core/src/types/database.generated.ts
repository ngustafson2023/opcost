export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      ledger_entries: {
        Row: {
          amount: number
          created_at: string
          id: string
          reason: Database["public"]["Enums"]["ledger_reason"]
          stripe_payment_intent_id: string | null
          task_id: string
          task_name: string
          user_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          id?: string
          reason: Database["public"]["Enums"]["ledger_reason"]
          stripe_payment_intent_id?: string | null
          task_id: string
          task_name: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          reason?: Database["public"]["Enums"]["ledger_reason"]
          stripe_payment_intent_id?: string | null
          task_id?: string
          task_name?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ledger_entries_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications_sent: {
        Row: {
          id: string
          sent_at: string
          task_id: string | null
          type: Database["public"]["Enums"]["notification_type"]
          user_id: string
        }
        Insert: {
          id?: string
          sent_at?: string
          task_id?: string | null
          type: Database["public"]["Enums"]["notification_type"]
          user_id: string
        }
        Update: {
          id?: string
          sent_at?: string
          task_id?: string | null
          type?: Database["public"]["Enums"]["notification_type"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_sent_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      push_tokens: {
        Row: {
          created_at: string
          id: string
          last_seen_at: string
          platform: Database["public"]["Enums"]["push_platform"]
          token: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          last_seen_at?: string
          platform: Database["public"]["Enums"]["push_platform"]
          token: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          last_seen_at?: string
          platform?: Database["public"]["Enums"]["push_platform"]
          token?: string
          user_id?: string
        }
        Relationships: []
      }
      tasks: {
        Row: {
          charge_attempt_count: number
          completed_at: string | null
          created_at: string
          deadline_edit_count: number
          due_at: string
          id: string
          last_charge_error: string | null
          name: string
          next_charge_attempt_at: string | null
          original_due_at: string
          parent_task_id: string | null
          recurrence: Database["public"]["Enums"]["task_recurrence"]
          recurrence_anchor: string | null
          status: Database["public"]["Enums"]["task_status"]
          user_id: string
          value: number
        }
        Insert: {
          charge_attempt_count?: number
          completed_at?: string | null
          created_at?: string
          deadline_edit_count?: number
          due_at: string
          id?: string
          last_charge_error?: string | null
          name: string
          next_charge_attempt_at?: string | null
          original_due_at: string
          parent_task_id?: string | null
          recurrence?: Database["public"]["Enums"]["task_recurrence"]
          recurrence_anchor?: string | null
          status?: Database["public"]["Enums"]["task_status"]
          user_id: string
          value: number
        }
        Update: {
          charge_attempt_count?: number
          completed_at?: string | null
          created_at?: string
          deadline_edit_count?: number
          due_at?: string
          id?: string
          last_charge_error?: string | null
          name?: string
          next_charge_attempt_at?: string | null
          original_due_at?: string
          parent_task_id?: string | null
          recurrence?: Database["public"]["Enums"]["task_recurrence"]
          recurrence_anchor?: string | null
          status?: Database["public"]["Enums"]["task_status"]
          user_id?: string
          value?: number
        }
        Relationships: [
          {
            foreignKeyName: "tasks_parent_task_id_fkey"
            columns: ["parent_task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      user_profiles: {
        Row: {
          created_at: string
          default_payment_method_id: string | null
          id: string
          stripe_customer_id: string | null
          timezone: string
        }
        Insert: {
          created_at?: string
          default_payment_method_id?: string | null
          id: string
          stripe_customer_id?: string | null
          timezone?: string
        }
        Update: {
          created_at?: string
          default_payment_method_id?: string | null
          id?: string
          stripe_customer_id?: string | null
          timezone?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      begin_charge: { Args: { p_task_id: string }; Returns: undefined }
      complete_task: { Args: { p_task_id: string }; Returns: undefined }
      record_charge: {
        Args: { p_stripe_pi_id: string; p_task_id: string }
        Returns: undefined
      }
      record_charge_failure: {
        Args: {
          p_decline_code: string
          p_next_attempt_at: string
          p_task_id: string
        }
        Returns: undefined
      }
      spawn_next_recurrence: { Args: { p_task_id: string }; Returns: string }
    }
    Enums: {
      ledger_reason: "missed_deadline" | "task_completed" | "manual_adjustment"
      notification_type:
        | "reminder_24h"
        | "reminder_1h"
        | "charged"
        | "charge_failed_attempt"
        | "charge_failed_terminal"
        | "task_completed"
        | "daily_digest"
        | "weekly_summary"
      push_platform: "ios" | "android" | "web"
      task_recurrence: "one_time" | "daily" | "weekly" | "monthly"
      task_status:
        | "active"
        | "completed"
        | "charge_pending"
        | "charged"
        | "charge_failed"
        | "cancelled"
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
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      ledger_reason: ["missed_deadline", "task_completed", "manual_adjustment"],
      notification_type: [
        "reminder_24h",
        "reminder_1h",
        "charged",
        "charge_failed_attempt",
        "charge_failed_terminal",
        "task_completed",
        "daily_digest",
        "weekly_summary",
      ],
      push_platform: ["ios", "android", "web"],
      task_recurrence: ["one_time", "daily", "weekly", "monthly"],
      task_status: [
        "active",
        "completed",
        "charge_pending",
        "charged",
        "charge_failed",
        "cancelled",
      ],
    },
  },
} as const

