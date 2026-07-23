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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      achievements: {
        Row: {
          category: string
          code: string
          created_at: string
          description: string
          icon: string
          id: string
          name: string
          points: number
          rarity: string
        }
        Insert: {
          category: string
          code: string
          created_at?: string
          description: string
          icon?: string
          id?: string
          name: string
          points?: number
          rarity?: string
        }
        Update: {
          category?: string
          code?: string
          created_at?: string
          description?: string
          icon?: string
          id?: string
          name?: string
          points?: number
          rarity?: string
        }
        Relationships: []
      }
      game_sessions: {
        Row: {
          created_at: string
          duration_seconds: number
          game_code: string
          id: string
          metadata: Json | null
          score: number
          user_id: string
        }
        Insert: {
          created_at?: string
          duration_seconds?: number
          game_code: string
          id?: string
          metadata?: Json | null
          score?: number
          user_id: string
        }
        Update: {
          created_at?: string
          duration_seconds?: number
          game_code?: string
          id?: string
          metadata?: Json | null
          score?: number
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          carrera: string | null
          created_at: string
          email: string
          experience: number
          facultad: string | null
          full_name: string
          id: string
          level: number
          paralelo: string | null
          points: number
          profile_frame: string
          streak: number
          updated_at: string
          username: string
        }
        Insert: {
          avatar_url?: string | null
          carrera?: string | null
          created_at?: string
          email: string
          experience?: number
          facultad?: string | null
          full_name: string
          id: string
          level?: number
          paralelo?: string | null
          points?: number
          profile_frame?: string
          streak?: number
          updated_at?: string
          username: string
        }
        Update: {
          avatar_url?: string | null
          carrera?: string | null
          created_at?: string
          email?: string
          experience?: number
          facultad?: string | null
          full_name?: string
          id?: string
          level?: number
          paralelo?: string | null
          points?: number
          profile_frame?: string
          streak?: number
          updated_at?: string
          username?: string
        }
        Relationships: []
      }
      user_achievements: {
        Row: {
          achievement_id: string
          id: string
          unlocked_at: string
          user_id: string
        }
        Insert: {
          achievement_id: string
          id?: string
          unlocked_at?: string
          user_id: string
        }
        Update: {
          achievement_id?: string
          id?: string
          unlocked_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_achievements_achievement_id_fkey"
            columns: ["achievement_id"]
            isOneToOne: false
            referencedRelation: "achievements"
            referencedColumns: ["id"]
          },
        ]
      }
      zone_cleanups: {
        Row: {
          cleaned_on: string
          created_at: string
          duration_seconds: number
          id: string
          score: number
          user_id: string
          waste_removed: number
          zone_id: string
        }
        Insert: {
          cleaned_on?: string
          created_at?: string
          duration_seconds?: number
          id?: string
          score?: number
          user_id: string
          waste_removed?: number
          zone_id: string
        }
        Update: {
          cleaned_on?: string
          created_at?: string
          duration_seconds?: number
          id?: string
          score?: number
          user_id?: string
          waste_removed?: number
          zone_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "zone_cleanups_zone_id_fkey"
            columns: ["zone_id"]
            isOneToOne: false
            referencedRelation: "zones"
            referencedColumns: ["id"]
          },
        ]
      }
      zones: {
        Row: {
          cleanliness_pct: number
          cleanups_count: number
          code: string
          created_at: string
          id: string
          interventions_count: number
          last_cleaned_at: string | null
          name: string
          priority: string
          status: string
          updated_at: string
          waste_pct: number
        }
        Insert: {
          cleanliness_pct?: number
          cleanups_count?: number
          code: string
          created_at?: string
          id?: string
          interventions_count?: number
          last_cleaned_at?: string | null
          name: string
          priority?: string
          status?: string
          updated_at?: string
          waste_pct?: number
        }
        Update: {
          cleanliness_pct?: number
          cleanups_count?: number
          code?: string
          created_at?: string
          id?: string
          interventions_count?: number
          last_cleaned_at?: string | null
          name?: string
          priority?: string
          status?: string
          updated_at?: string
          waste_pct?: number
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      drift_zones: { Args: never; Returns: undefined }
      get_achievement_stats: {
        Args: never
        Returns: {
          category: string
          code: string
          id: string
          name: string
          points: number
          rarity: string
          unlock_pct: number
          unlocks: number
        }[]
      }
      get_global_stats: { Args: never; Returns: Json }
      get_mission_stats: {
        Args: never
        Returns: {
          avg_score: number
          avg_seconds: number
          failures: number
          game_code: string
          plays: number
          success_pct: number
          successes: number
        }[]
      }
      get_my_activity: {
        Args: { _limit?: number }
        Returns: {
          created_at: string
          kind: string
          label: string
          score: number
        }[]
      }
      get_public_profiles: {
        Args: { _limit?: number }
        Returns: {
          avatar_url: string
          carrera: string
          created_at: string
          experience: number
          full_name: string
          id: string
          level: number
          points: number
          profile_frame: string
          streak: number
          username: string
        }[]
      }
      get_user_stats_ranking: {
        Args: never
        Returns: {
          achievements_count: number
          cleanups_count: number
          experience: number
          full_name: string
          id: string
          level: number
          missions_count: number
          participation_pct: number
          points: number
          streak: number
          username: string
        }[]
      }
      get_weekly_cleanup_matrix: {
        Args: { _week_start?: string }
        Returns: {
          cleanups: number
          day_offset: number
          zone_id: string
          zone_name: string
        }[]
      }
      get_zone_stats: {
        Args: never
        Returns: {
          cleanliness_pct: number
          cleanups_count: number
          code: string
          id: string
          interventions_count: number
          last_cleaned_at: string
          name: string
          priority: string
          status: string
          waste_pct: number
        }[]
      }
      username_exists: { Args: { _username: string }; Returns: boolean }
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
    Enums: {},
  },
} as const
