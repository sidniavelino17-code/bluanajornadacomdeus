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
      bible_chapters: {
        Row: {
          book_id: number
          chapter: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          book_id: number
          chapter: number
          user_id?: string
        }
        Update: {
          book_id?: number
          chapter?: number
          user_id?: string
        }
        Relationships: []
      }
      bible_plans: {
        Row: {
          start_date: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          start_date: string
          user_id?: string
        }
        Update: {
          start_date?: string
          user_id?: string
        }
        Relationships: []
      }
      meeting_recordings: {
        Row: {
          audio_path: string
          created_at: string
          duration_seconds: number
          id: string
          meeting_id: string
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          audio_path: string
          created_at?: string
          duration_seconds?: number
          id?: string
          meeting_id: string
          title: string
          user_id: string
        }
        Update: {
          audio_path?: string
          created_at?: string
          duration_seconds?: number
          id?: string
          meeting_id?: string
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      play_history: {
        Row: {
          artist: string
          id: string
          meeting_id: string | null
          played_at: string
          song_id: string | null
          song_title: string
          user_id: string
          variant: string
        }
        ComputedFields: never
        Insert: {
          artist?: string
          id?: string
          meeting_id?: string | null
          played_at?: string
          song_id?: string | null
          song_title: string
          user_id?: string
          variant?: string
        }
        Update: {
          artist?: string
          id?: string
          meeting_id?: string | null
          played_at?: string
          song_id?: string | null
          song_title?: string
          user_id?: string
          variant?: string
        }
        Relationships: [
          {
            foreignKeyName: "play_history_song_id_fkey"
            columns: ["song_id"]
            isOneToOne: false
            referencedRelation: "songs"
            referencedColumns: ["id"]
          },
        ]
      }
      prayer_backgrounds: {
        Row: {
          audio_path: string
          filename: string
          kind: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          audio_path: string
          filename: string
          kind: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          audio_path?: string
          filename?: string
          kind?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      spiritual_journal_entries: {
        Row: {
          created_at: string
          id: string
          learning: string
          reflection: string
          scripture: string
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          learning?: string
          reflection?: string
          scripture?: string
          title: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          learning?: string
          reflection?: string
          scripture?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      sermons: {
        Row: {
          content: string
          created_at: string
          id: string
          scripture: string
          theme: string
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content?: string
          created_at?: string
          id?: string
          scripture?: string
          theme?: string
          title: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          scripture?: string
          theme?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      setlist_items: {
        Row: {
          created_at: string
          id: string
          meeting_id: string
          position: number
          song_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          meeting_id: string
          position?: number
          song_id: string
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          meeting_id?: string
          position?: number
          song_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "setlist_items_song_id_fkey"
            columns: ["song_id"]
            isOneToOne: false
            referencedRelation: "songs"
            referencedColumns: ["id"]
          },
        ]
      }
      slot_items: {
        Row: {
          category_id: string
          created_at: string
          id: string
          meeting_id: string
          position: number
          song_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category_id: string
          created_at?: string
          id?: string
          meeting_id: string
          position?: number
          song_id: string
          user_id?: string
        }
        Update: {
          category_id?: string
          created_at?: string
          id?: string
          meeting_id?: string
          position?: number
          song_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "slot_items_song_id_fkey"
            columns: ["song_id"]
            isOneToOne: false
            referencedRelation: "songs"
            referencedColumns: ["id"]
          },
        ]
      }
      songs: {
        Row: {
          artist: string
          audio_path: string | null
          backing_path: string | null
          category: string
          chorus_path: string | null
          created_at: string
          id: string
          lyrics: string
          meetings: string[]
          notes: string
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          artist?: string
          audio_path?: string | null
          backing_path?: string | null
          category?: string
          chorus_path?: string | null
          created_at?: string
          id?: string
          lyrics?: string
          meetings?: string[]
          notes?: string
          title: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          artist?: string
          audio_path?: string | null
          backing_path?: string | null
          category?: string
          chorus_path?: string | null
          created_at?: string
          id?: string
          lyrics?: string
          meetings?: string[]
          notes?: string
          title?: string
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
      [_ in never]: never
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
