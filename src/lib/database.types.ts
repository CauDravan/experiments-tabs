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
      csv_imports: {
        Row: {
          created_at: string
          error_rows: number
          file_name: string
          id: string
          imported_by: string | null
          season_id: string | null
          status: string
          storage_path: string | null
          total_rows: number
          valid_rows: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_rows?: number
          file_name: string
          id?: string
          imported_by?: string | null
          season_id?: string | null
          status?: string
          storage_path?: string | null
          total_rows?: number
          valid_rows?: number
        }
        Update: {
          created_at?: string
          error_rows?: number
          file_name?: string
          id?: string
          imported_by?: string | null
          season_id?: string | null
          status?: string
          storage_path?: string | null
          total_rows?: number
          valid_rows?: number
        }
        Relationships: [
          {
            foreignKeyName: "csv_imports_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "seasons"
            referencedColumns: ["id"]
          },
        ]
      }
      elo_history: {
        Row: {
          created_at: string
          delta: number
          draws_in_round: number
          id: string
          is_provisional: boolean
          losses_in_round: number
          model_version: string
          rated_matches_in_round: number
          rating_after: number
          rating_before: number
          round_id: string
          season_id: string
          total_rated_matches: number
          unit_id: number
          wins_in_round: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          delta: number
          draws_in_round?: number
          id?: string
          is_provisional: boolean
          losses_in_round?: number
          model_version?: string
          rated_matches_in_round: number
          rating_after: number
          rating_before: number
          round_id: string
          season_id: string
          total_rated_matches: number
          unit_id: number
          wins_in_round?: number
        }
        Update: {
          created_at?: string
          delta?: number
          draws_in_round?: number
          id?: string
          is_provisional?: boolean
          losses_in_round?: number
          model_version?: string
          rated_matches_in_round?: number
          rating_after?: number
          rating_before?: number
          round_id?: string
          season_id?: string
          total_rated_matches?: number
          unit_id?: number
          wins_in_round?: number
        }
        Relationships: [
          {
            foreignKeyName: "elo_history_round_id_fkey"
            columns: ["round_id"]
            isOneToOne: false
            referencedRelation: "rounds"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "elo_history_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "seasons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "elo_history_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["id"]
          },
        ]
      }
      elo_match_results: {
        Row: {
          actual_a: number
          counted: boolean
          created_at: string
          delta_a: number
          delta_b: number
          exclusion_reason: string | null
          expected_a: number
          k_factor: number
          match_id: string
          model_version: string
          rating_a_before: number
          rating_b_before: number
          round_id: string
          season_id: string
        }
        ComputedFields: never
        Insert: {
          actual_a: number
          counted: boolean
          created_at?: string
          delta_a: number
          delta_b: number
          exclusion_reason?: string | null
          expected_a: number
          k_factor: number
          match_id: string
          model_version?: string
          rating_a_before: number
          rating_b_before: number
          round_id: string
          season_id: string
        }
        Update: {
          actual_a?: number
          counted?: boolean
          created_at?: string
          delta_a?: number
          delta_b?: number
          exclusion_reason?: string | null
          expected_a?: number
          k_factor?: number
          match_id?: string
          model_version?: string
          rating_a_before?: number
          rating_b_before?: number
          round_id?: string
          season_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "elo_match_results_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: true
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "elo_match_results_round_id_fkey"
            columns: ["round_id"]
            isOneToOne: false
            referencedRelation: "rounds"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "elo_match_results_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "seasons"
            referencedColumns: ["id"]
          },
        ]
      }
      matches: {
        Row: {
          created_at: string
          draw: number
          id: string
          notes: string | null
          pass_id: number | null
          quantity_a: number | null
          quantity_b: number | null
          raw_data: NonNullable<Json>
          result: number | null
          round_id: string
          source_row: number | null
          status: string
          unit_a_id: number
          unit_b_id: number
          win_a: number
          win_b: number
          winner_unit_id: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          draw?: number
          id?: string
          notes?: string | null
          pass_id?: number | null
          quantity_a?: number | null
          quantity_b?: number | null
          raw_data?: NonNullable<Json>
          result?: number | null
          round_id: string
          source_row?: number | null
          status?: string
          unit_a_id: number
          unit_b_id: number
          win_a?: number
          win_b?: number
          winner_unit_id?: number | null
        }
        Update: {
          created_at?: string
          draw?: number
          id?: string
          notes?: string | null
          pass_id?: number | null
          quantity_a?: number | null
          quantity_b?: number | null
          raw_data?: NonNullable<Json>
          result?: number | null
          round_id?: string
          source_row?: number | null
          status?: string
          unit_a_id?: number
          unit_b_id?: number
          win_a?: number
          win_b?: number
          winner_unit_id?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "matches_pass_id_fkey"
            columns: ["pass_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matches_round_id_fkey"
            columns: ["round_id"]
            isOneToOne: false
            referencedRelation: "rounds"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matches_unit_a_id_fkey"
            columns: ["unit_a_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matches_unit_b_id_fkey"
            columns: ["unit_b_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matches_winner_unit_id_fkey"
            columns: ["winner_unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          id: string
          role: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id: string
          role?: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: string
        }
        Relationships: []
      }
      rounds: {
        Row: {
          created_at: string
          format: string | null
          id: string
          name: string
          round_number: number
          season_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          format?: string | null
          id?: string
          name: string
          round_number: number
          season_id: string
          status?: string
        }
        Update: {
          created_at?: string
          format?: string | null
          id?: string
          name?: string
          round_number?: number
          season_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "rounds_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "seasons"
            referencedColumns: ["id"]
          },
        ]
      }
      season_units: {
        Row: {
          season_id: string
          status: string
          unit_id: number
        }
        ComputedFields: never
        Insert: {
          season_id: string
          status?: string
          unit_id: number
        }
        Update: {
          season_id?: string
          status?: string
          unit_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "season_units_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "seasons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "season_units_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["id"]
          },
        ]
      }
      seasons: {
        Row: {
          created_at: string
          ended_at: string | null
          id: string
          name: string
          season_number: number
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          ended_at?: string | null
          id?: string
          name: string
          season_number: number
          status?: string
        }
        Update: {
          created_at?: string
          ended_at?: string | null
          id?: string
          name?: string
          season_number?: number
          status?: string
        }
        Relationships: []
      }
      unit_ratings: {
        Row: {
          draws: number
          is_provisional: boolean
          losses: number
          model_version: string
          peak_rating: number | null
          rated_matches: number
          rating: number
          unit_id: number
          updated_at: string
          wins: number
        }
        ComputedFields: never
        Insert: {
          draws?: number
          is_provisional?: boolean
          losses?: number
          model_version?: string
          peak_rating?: number | null
          rated_matches?: number
          rating?: number
          unit_id: number
          updated_at?: string
          wins?: number
        }
        Update: {
          draws?: number
          is_provisional?: boolean
          losses?: number
          model_version?: string
          peak_rating?: number | null
          rated_matches?: number
          rating?: number
          unit_id?: number
          updated_at?: string
          wins?: number
        }
        Relationships: [
          {
            foreignKeyName: "unit_ratings_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: true
            referencedRelation: "units"
            referencedColumns: ["id"]
          },
        ]
      }
      units: {
        Row: {
          created_at: string
          id: number
          metadata: NonNullable<Json>
          name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id: number
          metadata?: NonNullable<Json>
          name: string
        }
        Update: {
          created_at?: string
          id?: number
          metadata?: NonNullable<Json>
          name?: string
        }
        Relationships: []
      }
      unresolved_records: {
        Row: {
          created_at: string
          id: string
          import_id: string
          raw_data: NonNullable<Json>
          reason: string
          round_number: number
          season_id: string
          source_row: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          import_id: string
          raw_data?: NonNullable<Json>
          reason: string
          round_number: number
          season_id: string
          source_row: number
        }
        Update: {
          created_at?: string
          id?: string
          import_id?: string
          raw_data?: NonNullable<Json>
          reason?: string
          round_number?: number
          season_id?: string
          source_row?: number
        }
        Relationships: [
          {
            foreignKeyName: "unresolved_records_import_id_fkey"
            columns: ["import_id"]
            isOneToOne: false
            referencedRelation: "csv_imports"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "unresolved_records_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "seasons"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      import_tabs_season: {
        Args: { p_file_name: string; p_rows: Json }
        Returns: Json
      }
      import_tabs_season_validated: {
        Args: { p_file_name: string; p_rows: Json }
        Returns: Json
      }
      import_tabs_season_with_file: {
        Args: { p_file_name: string; p_rows: Json; p_storage_path: string }
        Returns: Json
      }
      recalculate_match_elo: { Args: Record<PropertyKey, never>; Returns: Json }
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
