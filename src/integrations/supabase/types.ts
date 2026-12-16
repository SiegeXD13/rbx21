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
      card_rooms: {
        Row: {
          code: string
          created_at: string
          creator_hash: string
          expires_at: string
          guest_hash: string | null
          guest_user_id: string | null
          host_hash: string
          host_user_id: string | null
          id: string
          is_public: boolean
          state: NonNullable<Json>
          status: string
          version: number
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          creator_hash: string
          expires_at?: string
          guest_hash?: string | null
          guest_user_id?: string | null
          host_hash: string
          host_user_id?: string | null
          id?: string
          is_public?: boolean
          state: NonNullable<Json>
          status?: string
          version?: number
        }
        Update: {
          code?: string
          created_at?: string
          creator_hash?: string
          expires_at?: string
          guest_hash?: string | null
          guest_user_id?: string | null
          host_hash?: string
          host_user_id?: string | null
          id?: string
          is_public?: boolean
          state?: NonNullable<Json>
          status?: string
          version?: number
        }
        Relationships: []
      }
      feedback_reports: {
        Row: {
          created_at: string
          id: string
          message: string
          report_type: string
          status: string
          submitter_hash: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          message: string
          report_type: string
          status?: string
          submitter_hash: string
        }
        Update: {
          created_at?: string
          id?: string
          message?: string
          report_type?: string
          status?: string
          submitter_hash?: string
        }
        Relationships: []
      }
      multiplayer_match_rewards: {
        Row: {
          created_at: string
          game_version: number
          id: string
          loser_user_id: string
          room_code: string
          trophies_awarded: number
          winner_user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          game_version: number
          id?: string
          loser_user_id: string
          room_code: string
          trophies_awarded?: number
          winner_user_id: string
        }
        Update: {
          created_at?: string
          game_version?: number
          id?: string
          loser_user_id?: string
          room_code?: string
          trophies_awarded?: number
          winner_user_id?: string
        }
        Relationships: []
      }
      player_card_cosmetics: {
        Row: {
          equipped_skin: string
          owned_skins: string[]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          equipped_skin?: string
          owned_skins?: string[]
          updated_at?: string
          user_id: string
        }
        Update: {
          equipped_skin?: string
          owned_skins?: string[]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      player_card_skins: {
        Row: {
          equipped_skin: string
          owned_skins: string[]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          equipped_skin?: string
          owned_skins?: string[]
          updated_at?: string
          user_id: string
        }
        Update: {
          equipped_skin?: string
          owned_skins?: string[]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      player_progress: {
        Row: {
          chips: number
          chips_total: number
          city_index: number
          completed: string[]
          lives: number
          lives_total: number
          trophies: number
          trophies_total: number
          updated_at: string
          user_id: string
          xp: number
          xp_total: number
        }
        ComputedFields: never
        Insert: {
          chips?: number
          chips_total?: number
          city_index?: number
          completed?: string[]
          lives?: number
          lives_total?: number
          trophies?: number
          trophies_total?: number
          updated_at?: string
          user_id: string
          xp?: number
          xp_total?: number
        }
        Update: {
          chips?: number
          chips_total?: number
          city_index?: number
          completed?: string[]
          lives?: number
          lives_total?: number
          trophies?: number
          trophies_total?: number
          updated_at?: string
          user_id?: string
          xp?: number
          xp_total?: number
        }
        Relationships: []
      }
      player_recovery_codes: {
        Row: {
          code_hash: string
          created_at: string
          redeemed_at: string | null
          redeemed_by: string | null
        }
        ComputedFields: never
        Insert: {
          code_hash: string
          created_at?: string
          redeemed_at?: string | null
          redeemed_by?: string | null
        }
        Update: {
          code_hash?: string
          created_at?: string
          redeemed_at?: string | null
          redeemed_by?: string | null
        }
        Relationships: []
      }
      reward_codes: {
        Row: {
          code_hash: string
          created_at: string
          created_by: string
          credits: number
          credits_amount: number
          lives: number
          lives_amount: number
          redeemed_at: string | null
          redeemed_by: string | null
          trophies: number
          trophies_amount: number
          xp: number
          xp_amount: number
        }
        ComputedFields: never
        Insert: {
          code_hash: string
          created_at?: string
          created_by: string
          credits?: number
          credits_amount?: number
          lives?: number
          lives_amount?: number
          redeemed_at?: string | null
          redeemed_by?: string | null
          trophies?: number
          trophies_amount?: number
          xp?: number
          xp_amount?: number
        }
        Update: {
          code_hash?: string
          created_at?: string
          created_by?: string
          credits?: number
          credits_amount?: number
          lives?: number
          lives_amount?: number
          redeemed_at?: string | null
          redeemed_by?: string | null
          trophies?: number
          trophies_amount?: number
          xp?: number
          xp_amount?: number
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      buy_card_skin: {
        Args: { p_price: number; p_skin_id: string; p_user_id: string }
        Returns: Json
      }
      equip_card_skin: {
        Args: { p_skin_id: string; p_user_id: string }
        Returns: string
      }
      equip_player_card_skin: {
        Args: { p_skin_id: string; p_user_id: string }
        Returns: string
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      purchase_card_skin: {
        Args: { p_price: number; p_skin_id: string; p_user_id: string }
        Returns: Json
      }
      purchase_player_card_skin: {
        Args: { p_price: number; p_skin_id: string; p_user_id: string }
        Returns: Json
      }
      redeem_recovery_code: {
        Args: { p_code_hash: string; p_user_id: string }
        Returns: Json
      }
      redeem_reward_code: {
        Args: { p_code_hash: string; p_user_id: string }
        Returns: Json
      }
      wear_card_skin: {
        Args: { p_skin_id: string; p_user_id: string }
        Returns: string
      }
    }
    Enums: {
      app_role: "admin"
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
    Enums: {
      app_role: ["admin"],
    },
  },
} as const
